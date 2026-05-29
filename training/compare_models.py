"""
training/compare_models.py
==========================

Compares two mT5 models on the same 100 BillSum test samples and produces
the comparison table that goes into the README.

Why do we compare two models?
-------------------------------
Fine-tuning a model is only impressive if you can SHOW it's better than the
baseline. This script gives you hard numbers:
  - Fine-tuned mT5 (ours) — the model we trained specifically on bills
  - Base mT5 (no fine-tuning) — same model architecture, but untrained
    → shows how much fine-tuning actually helped

How to run (from the /training folder):
    uv run python compare_models.py
    uv run python compare_models.py --num-samples 50
    uv run python compare_models.py --finetuned-path ./checkpoints/best

Outputs:
    ./results/comparison_table.md    — Markdown table ready to paste into README
    ./results/comparison_results.csv — Raw numbers per sample per model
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

# T5-family models need a task prefix so they know what to do
TASK_PREFIX = "summarize: "
MAX_INPUT_LENGTH = 512
MAX_TARGET_LENGTH = 128


# =============================================================================
# Argument parsing
# =============================================================================

def parse_args():
    """Read command-line options so you can customise the run."""
    p = argparse.ArgumentParser(
        description="Compare fine-tuned mT5 vs base mT5 on BillSum"
    )
    p.add_argument(
        "--finetuned-path",
        default="RamshaAnwar/mt5-billsum-summarizer",
        help="Local path OR HuggingFace Hub ID of the fine-tuned model (default: RamshaAnwar/mt5-billsum-summarizer)",
    )
    p.add_argument(
        "--num-samples",
        type=int,
        default=100,
        help="How many BillSum test samples to compare on (default: 100)",
    )
    p.add_argument(
        "--output-dir",
        default="./results",
        help="Where to save the comparison outputs (default: ./results)",
    )
    return p.parse_args()


# =============================================================================
# Model 1: Fine-tuned mT5
# =============================================================================

def load_finetuned_mt5(model_path: str):
    """Load our fine-tuned mT5 model from a local checkpoint OR HuggingFace Hub.

    Supports two modes:
      - Local path: if model_path is a folder on disk (e.g. ./checkpoints/best)
      - Hub ID: if model_path looks like 'username/repo-name', download from HF Hub

    The fine-tuned model was trained on BillSum by training/train.py and pushed
    to HuggingFace Hub for easy access.
    """
    is_local = Path(model_path).exists()
    is_hub_id = "/" in model_path and not is_local

    if not is_local and not is_hub_id:
        raise FileNotFoundError(
            f"\n[ERROR] Fine-tuned model not found at: '{model_path}'\n"
            "   Either provide a local path or a HuggingFace Hub ID like 'username/model-name'.\n"
            "   Or run with --skip-finetuned to skip the fine-tuned model comparison."
        )

    source_label = "HuggingFace Hub" if is_hub_id else "local path"
    print(f"\n[Model 1] Loading fine-tuned mT5 from {source_label}: {model_path}")
    tokenizer = AutoTokenizer.from_pretrained(model_path)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_path)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device)
    model.eval()
    print(f"[Model 1] Fine-tuned mT5 loaded on {device} [OK]")
    return model, tokenizer, device


# =============================================================================
# Model 2: Base mT5 (no fine-tuning)
# =============================================================================

def load_base_mt5():
    """Load the base google/mt5-small model with NO fine-tuning.

    This is the same architecture as our model but with the original weights.
    Comparing against this shows how much our fine-tuning actually helped.
    Without fine-tuning, mT5 will produce garbled or off-topic summaries
    because it has never been taught to summarize bills.
    """
    hub_id = "google/mt5-small"
    print(f"\n[Model 2] Loading base mT5 from HuggingFace Hub: {hub_id}")
    tokenizer = AutoTokenizer.from_pretrained(hub_id)
    model = AutoModelForSeq2SeqLM.from_pretrained(hub_id)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model.to(device)
    model.eval()
    print(f"[Model 2] Base mT5 loaded on {device} [OK]")
    return model, tokenizer, device


# =============================================================================
# mT5 inference helper (used by both Model 1 and Model 2)
# =============================================================================

def mt5_summarize(text: str, model, tokenizer, device) -> tuple[str, int]:
    """Run one bill text through an mT5 model and return (summary, latency_ms).

    The 'summarize: ' prefix tells mT5 which task to perform — without it,
    the model doesn't know if we want a translation, a question answer, etc.
    """
    start = time.time()

    # Add the task prefix, then tokenize (convert text → token IDs)
    inputs = tokenizer(
        TASK_PREFIX + text,
        return_tensors="pt",
        max_length=MAX_INPUT_LENGTH,
        truncation=True,         # Cut off bills that are too long
    ).to(device)

    # torch.no_grad(): we're predicting, not training — don't track gradients
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_length=MAX_TARGET_LENGTH,
            min_length=30,
            num_beams=4,          # Beam search: explore 4 candidate summaries
            length_penalty=2.0,   # Reward longer summaries
            early_stopping=True,  # Stop when all beams hit the end token
        )

    # Convert token IDs back to human-readable text
    summary = tokenizer.decode(outputs[0], skip_special_tokens=True)
    latency_ms = int((time.time() - start) * 1000)
    return summary, latency_ms





# =============================================================================
# ROUGE scoring
# =============================================================================

def compute_rouge(prediction: str, reference: str, scorer) -> dict[str, float]:
    """Compute ROUGE-1, ROUGE-2, and ROUGE-L for a single prediction.

    ROUGE (Recall-Oriented Understudy for Gisting Evaluation) measures how much
    of the reference summary appears in the predicted summary:
      ROUGE-1 = overlap of single words
      ROUGE-2 = overlap of word pairs ("the bill" → matches "the bill")
      ROUGE-L = longest common subsequence (rewards getting the order right)

    All scores are F-measures (harmonic mean of precision and recall).
    Higher is better. Scores are in [0, 1].
    """
    scores = scorer.score(reference, prediction)
    return {
        "rouge1": round(scores["rouge1"].fmeasure, 4),
        "rouge2": round(scores["rouge2"].fmeasure, 4),
        "rougeL": round(scores["rougeL"].fmeasure, 4),
    }


# =============================================================================
# BERTScore (batched)
# =============================================================================

def compute_bertscore_batch(predictions: list[str], references: list[str]) -> list[float]:
    """Compute BERTScore F1 for a list of predictions vs references.

    BERTScore is smarter than ROUGE — it uses BERT embeddings to measure
    SEMANTIC similarity. "The legislation bans the practice" and
    "The bill prohibits the activity" share few words but mean the same thing.
    BERTScore would give them a high score; ROUGE would not.

    We do this in ONE batch call because loading BERT 100 times would be slow.
    bert_score handles chunking internally.
    """
    print("\n  Computing BERTScore (loads a BERT model — first call is slow)...")
    from bert_score import score as bert_score_fn
    _P, _R, F1 = bert_score_fn(
        predictions,
        references,
        model_type="distilbert-base-uncased",
        verbose=False,
    )
    return [round(x.item(), 4) for x in F1]


# =============================================================================
# Output formatting
# =============================================================================

def format_comparison_table(results: dict) -> str:
    """Format the comparison results as a Markdown table.

    This table is ready to paste directly into the README.
    """
    lines = [
        "## Model Comparison",
        "",
        "Evaluated on 100 samples from the BillSum test set.",
        "",
        "| Model | ROUGE-1 | ROUGE-2 | ROUGE-L | BERTScore | Avg Latency | Cost/1K |",
        "|-------|---------|---------|---------|-----------|-------------|---------|",
    ]

    model_labels = {
        "finetuned": "Fine-tuned mT5 (ours)",
        "base":      "Base mT5 (no fine-tune)",
    }

    for key, label in model_labels.items():
        if key not in results:
            lines.append(f"| {label} | — | — | — | — | — | — |")
            continue
        r = results[key]
        latency_str = f"{r['avg_latency_ms']} ms"
        lines.append(
            f"| {label} "
            f"| {r['avg_rouge1']:.4f} "
            f"| {r['avg_rouge2']:.4f} "
            f"| {r['avg_rougeL']:.4f} "
            f"| {r['avg_bertscore']:.4f} "
            f"| {latency_str} "
            f"| ~$0 |"
        )

    lines += [
        "",
        "> **Note:** Lower latency and higher ROUGE/BERTScore is better.",
        "> Fine-tuned mT5 is served for free after the one-time training cost.",
    ]
    return "\n".join(lines)


def print_console_table(results: dict):
    """Print a clean comparison table to the console."""
    print("\n" + "=" * 75)
    print("MODEL COMPARISON RESULTS")
    print("=" * 75)
    header = f"{'Model':<30} {'R-1':>7} {'R-2':>7} {'R-L':>7} {'BERT':>7} {'ms':>7}"
    print(header)
    print("-" * 75)

    model_labels = {
        "finetuned": "Fine-tuned mT5 (ours)",
        "base":      "Base mT5 (no fine-tune)",
    }

    for key, label in model_labels.items():
        if key not in results:
            print(f"  {label:<28} {'(skipped)':>7}")
            continue
        r = results[key]
        print(
            f"  {label:<28} "
            f"{r['avg_rouge1']:>7.4f} "
            f"{r['avg_rouge2']:>7.4f} "
            f"{r['avg_rougeL']:>7.4f} "
            f"{r['avg_bertscore']:>7.4f} "
            f"{r['avg_latency_ms']:>7}"
        )
    print("=" * 75)


# =============================================================================
# Main
# =============================================================================

def main():
    args = parse_args()

    # Make sure output directory exists
    out_dir = Path(args.output_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    print("=" * 60)
    print("Bill Summarizer — Model Comparison")
    print("=" * 60)
    print(f"Samples to compare: {args.num_samples}")
    print(f"Fine-tuned path:    {args.finetuned_path}")
    print(f"Output directory:   {out_dir}")
    print("=" * 60)

    # -------------------------------------------------------------------------
    # Load dataset
    # -------------------------------------------------------------------------
    print("\nLoading BillSum test split from HuggingFace Hub...")
    dataset = load_dataset("billsum", split="test")
    n = min(args.num_samples, len(dataset))
    dataset = dataset.select(range(n))
    print(f"Will compare on {n} samples.\n")

    # -------------------------------------------------------------------------
    # Load models
    # -------------------------------------------------------------------------
    # Fine-tuned mT5
    # Check if the fine-tuned model is available (local path or Hub ID)
    is_local = Path(args.finetuned_path).exists()
    is_hub_id = "/" in args.finetuned_path and not is_local
    finetuned_available = is_local or is_hub_id

    if finetuned_available:
        ft_model, ft_tokenizer, ft_device = load_finetuned_mt5(args.finetuned_path)
    else:
        print(
            f"\n[WARN] Fine-tuned model not found at '{args.finetuned_path}'. "
            "Skipping fine-tuned model."
        )

    # Base mT5 (always available — downloaded from HF Hub)
    base_model, base_tokenizer, base_device = load_base_mt5()

    # -------------------------------------------------------------------------
    # ROUGE scorer — cheap to create, reuse across all models
    # -------------------------------------------------------------------------
    rouge = rouge_scorer.RougeScorer(["rouge1", "rouge2", "rougeL"], use_stemmer=True)

    # -------------------------------------------------------------------------
    # Inference loop
    # -------------------------------------------------------------------------
    # We store predictions and references per model so BERTScore can be
    # computed in one efficient batch call per model at the end.
    model_data = {
        "finetuned": {"preds": [], "refs": [], "rouge_rows": [], "latencies": []},
        "base":      {"preds": [], "refs": [], "rouge_rows": [], "latencies": []},
    }

    print("\nRunning inference on all models...")
    for i, sample in enumerate(tqdm(dataset, desc="Comparing models")):
        text = sample["text"]
        reference = sample["summary"]

        # --- Fine-tuned mT5 ---
        if finetuned_available:
            try:
                pred, lat = mt5_summarize(text, ft_model, ft_tokenizer, ft_device)
                rouge_scores = compute_rouge(pred, reference, rouge)
                model_data["finetuned"]["preds"].append(pred)
                model_data["finetuned"]["refs"].append(reference)
                model_data["finetuned"]["rouge_rows"].append(rouge_scores)
                model_data["finetuned"]["latencies"].append(lat)
            except Exception as e:
                tqdm.write(f"  [finetuned] sample {i} failed: {e}")

        # --- Base mT5 ---
        try:
            pred, lat = mt5_summarize(text, base_model, base_tokenizer, base_device)
            rouge_scores = compute_rouge(pred, reference, rouge)
            model_data["base"]["preds"].append(pred)
            model_data["base"]["refs"].append(reference)
            model_data["base"]["rouge_rows"].append(rouge_scores)
            model_data["base"]["latencies"].append(lat)
        except Exception as e:
            tqdm.write(f"  [base] sample {i} failed: {e}")



    # -------------------------------------------------------------------------
    # BERTScore — one batched call per model
    # -------------------------------------------------------------------------
    print("\nComputing BERTScore for each model (batched)...")
    for model_key, data in model_data.items():
        if not data["preds"]:
            continue
        data["bertscores"] = compute_bertscore_batch(data["preds"], data["refs"])
        print(f"  {model_key}: BERTScore done [OK]")

    # -------------------------------------------------------------------------
    # Compute averages
    # -------------------------------------------------------------------------
    def avg(lst):
        return round(sum(lst) / len(lst), 4) if lst else 0.0

    summary_results = {}
    for model_key, data in model_data.items():
        if not data["preds"]:
            continue
        rows = data["rouge_rows"]
        summary_results[model_key] = {
            "num_samples":     len(data["preds"]),
            "avg_rouge1":      avg([r["rouge1"] for r in rows]),
            "avg_rouge2":      avg([r["rouge2"] for r in rows]),
            "avg_rougeL":      avg([r["rougeL"] for r in rows]),
            "avg_bertscore":   avg(data.get("bertscores", [])),
            "avg_latency_ms":  int(avg(data["latencies"])),
        }

    # -------------------------------------------------------------------------
    # Save CSV — raw per-sample results for all models
    # -------------------------------------------------------------------------
    csv_path = out_dir / "comparison_results.csv"
    csv_columns = ["sample_idx", "model", "rouge1", "rouge2", "rougeL", "bertscore", "latency_ms", "prediction", "reference"]

    with open(csv_path, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=csv_columns)
        writer.writeheader()
        for model_key, data in model_data.items():
            if not data["preds"]:
                continue
            for i, (pred, ref) in enumerate(zip(data["preds"], data["refs"])):
                writer.writerow({
                    "sample_idx":  i,
                    "model":       model_key,
                    "rouge1":      data["rouge_rows"][i]["rouge1"],
                    "rouge2":      data["rouge_rows"][i]["rouge2"],
                    "rougeL":      data["rouge_rows"][i]["rougeL"],
                    "bertscore":   data.get("bertscores", [None]*len(data["preds"]))[i],
                    "latency_ms":  data["latencies"][i],
                    "prediction":  pred,
                    "reference":   ref,
                })

    print(f"\n[OK] Raw CSV saved to: {csv_path}")

    # -------------------------------------------------------------------------
    # Save Markdown comparison table
    # -------------------------------------------------------------------------
    md_path = out_dir / "comparison_table.md"
    md_content = format_comparison_table(summary_results)
    md_path.write_text(md_content, encoding="utf-8")
    print(f"[OK] Markdown table saved to: {md_path}")

    # -------------------------------------------------------------------------
    # Save JSON summary
    # -------------------------------------------------------------------------
    json_path = out_dir / "comparison_summary.json"
    with open(json_path, "w", encoding="utf-8") as f:
        json.dump(summary_results, f, indent=2)
    print(f"[OK] JSON summary saved to: {json_path}")

    # -------------------------------------------------------------------------
    # Print results table to console
    # -------------------------------------------------------------------------
    print_console_table(summary_results)

    print("\n>> Next step: copy comparison_table.md content into your README.md")
    print("   under a '## Model Comparison' section.\n")


if __name__ == "__main__":
    main()
