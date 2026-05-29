"""
training/evaluate.py
====================

Measure how good our fine-tuned mT5 model is on the BillSum test set.

What this script does:
    1. Loads the fine-tuned model from --model-path
    2. Loads BillSum test split (held-out bills the model has never seen)
    3. For each sample: generates a summary, records latency
    4. Computes ROUGE-1, ROUGE-2, ROUGE-L per sample (rouge_score lib)
    5. Computes BERTScore F1 in one batched pass at the end (bert_score lib)
    6. Writes per-sample CSV + summary JSON to --output-dir
    7. Prints a final averages table to the console

How to run (from the /training folder):
    uv run python evaluate.py --model-path ./checkpoints/best
    uv run python evaluate.py --model-path ./checkpoints/best --num-samples 100
    uv run python evaluate.py --model-path ./checkpoints/best --num-samples -1   # all
"""

import argparse
import csv
import json
import os
import time
from pathlib import Path

import torch
from datasets import load_dataset
from rouge_score import rouge_scorer
from tqdm import tqdm
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

# T5 was trained with this prefix telling it which task to perform.
# Must match what we used during fine-tuning.
TASK_PREFIX = "summarize: "
MAX_INPUT_LENGTH = 512
MAX_TARGET_LENGTH = 128


def parse_args():
    """Read the command-line flags."""
    p = argparse.ArgumentParser(description="Evaluate fine-tuned mT5 on BillSum")
    p.add_argument(
        "--model-path",
        default="./checkpoints/best",
        help="Path to the fine-tuned model directory (default: ./checkpoints/best)",
    )
    p.add_argument(
        "--split",
        default="test",
        help="Which BillSum split to evaluate on (default: test)",
    )
    p.add_argument(
        "--num-samples",
        type=int,
        default=500,
        help="How many samples to evaluate. Use -1 to evaluate all. (default: 500)",
    )
    p.add_argument(
        "--output-dir",
        default="./results",
        help="Where to save the CSV + JSON outputs (default: ./results)",
    )
    return p.parse_args()


def load_model_and_tokenizer(model_path: str):
    """Load the fine-tuned model and tokenizer. Move model to GPU if available."""
    # Check if it's a local path or a Hugging Face ID
    is_hf_id = "/" in model_path and not Path(model_path).exists()
    
    if not Path(model_path).exists() and not is_hf_id:
        raise FileNotFoundError(
            f"Model path '{model_path}' does not exist. "
            "Did you train the model first (training/train.py on Colab) "
            "and download the ./checkpoints/best/ folder?"
        )

    print(f"Loading tokenizer from: {model_path}")
    tokenizer = AutoTokenizer.from_pretrained(model_path)

    print(f"Loading model from:     {model_path}")
    model = AutoModelForSeq2SeqLM.from_pretrained(model_path)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Using device:           {device}")
    model.to(device)
    model.eval()  # Inference mode — no dropout, no gradient tracking
    return model, tokenizer, device

def smart_truncate(text: str, max_words: int = 350) -> str:
    """Intelligently truncates a long document by taking the beginning and end."""
    words = text.split()
    if len(words) <= max_words:
        return text
    head_budget = max_words // 2
    tail_budget = max_words - head_budget
    head = words[:head_budget]
    tail = words[-tail_budget:]
    return " ".join(head) + "\n\n... [MIDDLE SECTION OMITTED] ...\n\n" + " ".join(tail)


def summarize_one(text: str, model, tokenizer, device) -> tuple[str, int]:
    """Generate a summary for one bill. Returns (summary, latency_ms)."""
    start = time.time()
    processed_text = smart_truncate(text, max_words=350)

    inputs = tokenizer(
        TASK_PREFIX + processed_text,
        return_tensors="pt",
        max_length=MAX_INPUT_LENGTH,
        truncation=True,
    ).to(device)

    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_length=192,
            min_length=30,
            num_beams=4,           # Same beam-width as the production backend
            length_penalty=1.5,
            no_repeat_ngram_size=3,
            early_stopping=True,
        )

    summary = tokenizer.decode(outputs[0], skip_special_tokens=True)
    latency_ms = int((time.time() - start) * 1000)
    return summary, latency_ms


def main():
    args = parse_args()

    # Make sure output dir exists.
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    csv_path = out_dir / "eval_results.csv"
    json_path = out_dir / "metrics_summary.json"

    # 1. Model
    model, tokenizer, device = load_model_and_tokenizer(args.model_path)

    # 2. Dataset
    print(f"\nLoading BillSum '{args.split}' split...")
    dataset = load_dataset("billsum", split=args.split)
    print(f"Total samples in split: {len(dataset)}")

    # Subset selection — first N samples. Using a fixed slice (not random)
    # so re-runs are reproducible and the CSV always lines up.
    if args.num_samples > 0:
        n = min(args.num_samples, len(dataset))
        dataset = dataset.select(range(n))
    print(f"Will evaluate on:       {len(dataset)} samples\n")

    # ROUGE scorer is cheap to call per-sample.
    rouge = rouge_scorer.RougeScorer(
        ["rouge1", "rouge2", "rougeL"], use_stemmer=True
    )

    # 3. Inference loop — write CSV row-by-row so a crash mid-way doesn't
    # lose all the progress we've made.
    predictions: list[str] = []
    references: list[str] = []
    rows: list[dict] = []

    csv_columns = [
        "input_length", "prediction", "reference",
        "rouge1", "rouge2", "rougeL", "bertscore", "latency_ms",
    ]
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=csv_columns)
        writer.writeheader()

        for sample in tqdm(dataset, desc="Generating summaries"):
            text = sample["text"]
            reference = sample["summary"]

            try:
                pred, latency_ms = summarize_one(text, model, tokenizer, device)
            except Exception as e:
                # One bad sample shouldn't kill the whole run — log + skip.
                print(f"\n  [skip] error on sample: {e}")
                continue

            scores = rouge.score(reference, pred)
            row = {
                "input_length": len(text),
                "prediction": pred,
                "reference": reference,
                "rouge1": round(scores["rouge1"].fmeasure, 4),
                "rouge2": round(scores["rouge2"].fmeasure, 4),
                "rougeL": round(scores["rougeL"].fmeasure, 4),
                "bertscore": None,   # filled in below in one batched pass
                "latency_ms": latency_ms,
            }
            rows.append(row)
            predictions.append(pred)
            references.append(reference)
            writer.writerow(row)
            f.flush()  # ensure data hits disk after every row

    if not rows:
        raise RuntimeError("No samples were successfully evaluated.")

    # 4. BERTScore — done in ONE batched call. Loading BERT 500 times would be
    # ridiculous; one call processes everything in chunks internally.
    print("\nComputing BERTScore (this loads a BERT model — first call is slow)...")
    from bert_score import score as bert_score_fn
    _P, _R, F1 = bert_score_fn(
        predictions,
        references,
        model_type="distilbert-base-uncased",
        verbose=False,
    )
    bertscores = [round(x.item(), 4) for x in F1]

    # Patch the per-row BERTScore values + rewrite the CSV with them.
    for row, bs in zip(rows, bertscores):
        row["bertscore"] = bs
    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=csv_columns)
        writer.writeheader()
        writer.writerows(rows)

    # 5. Averages
    def avg(key: str) -> float:
        return round(sum(r[key] for r in rows) / len(rows), 4)

    summary = {
        "model_path": args.model_path,
        "split": args.split,
        "num_samples_evaluated": len(rows),
        "avg_rouge1": avg("rouge1"),
        "avg_rouge2": avg("rouge2"),
        "avg_rougeL": avg("rougeL"),
        "avg_bertscore": avg("bertscore"),
        "avg_latency_ms": int(avg("latency_ms")),
    }

    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    # 6. Pretty print
    print("\n" + "=" * 60)
    print("EVALUATION COMPLETE")
    print("=" * 60)
    print(f"Model:                  {args.model_path}")
    print(f"Split:                  {args.split}")
    print(f"Samples evaluated:      {len(rows)}")
    print("-" * 60)
    print(f"  ROUGE-1   (avg):      {summary['avg_rouge1']:.4f}")
    print(f"  ROUGE-2   (avg):      {summary['avg_rouge2']:.4f}")
    print(f"  ROUGE-L   (avg):      {summary['avg_rougeL']:.4f}")
    print(f"  BERTScore (avg F1):   {summary['avg_bertscore']:.4f}")
    print(f"  Latency   (avg ms):   {summary['avg_latency_ms']}")
    print("-" * 60)
    print(f"Per-sample CSV:         {csv_path}")
    print(f"Summary JSON:           {json_path}")
    print("=" * 60)


if __name__ == "__main__":
    main()
