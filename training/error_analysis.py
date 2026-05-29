"""
training/error_analysis.py
===========================

Finds where our fine-tuned mT5 model FAILS and explains WHY in plain English.

Why do senior ML engineers always do error analysis?
-----------------------------------------------------
Any model will have a score like "ROUGE-L = 0.42". But that number alone
doesn't tell you WHAT is going wrong or HOW to fix it. Error analysis lets
you look at the actual bad predictions and spot patterns:
  - Does the model fail on very long bills? → increase MAX_INPUT_LENGTH
  - Does it repeat itself? → adjust length_penalty or no_repeat_ngram_size
  - Does it produce garbled output on legal jargon? → need more data variety

This kind of analysis is what separates a junior who just runs the code
from a real ML engineer who understands the model's weaknesses.

Prerequisites:
    You must run training/evaluate.py FIRST to generate ./results/eval_results.csv

How to run (from the /training folder):
    uv run python error_analysis.py
    uv run python error_analysis.py --results-dir ./results --top-n 10

Output:
    ./results/error_analysis.md   — Markdown report (link this from your README)
    Console summary of failure type counts
"""

import argparse
import csv
import re
from collections import Counter
from pathlib import Path

# =============================================================================
# Argument parsing
# =============================================================================

def parse_args():
    p = argparse.ArgumentParser(
        description="Analyse the worst predictions from evaluate.py and explain why they failed."
    )
    p.add_argument(
        "--results-dir",
        default="./results",
        help="Directory containing eval_results.csv (default: ./results)",
    )
    p.add_argument(
        "--top-n",
        type=int,
        default=10,
        help="How many failure cases to include in the report (default: 10)",
    )
    p.add_argument(
        "--percentile",
        type=float,
        default=0.10,
        help="Bottom X%% of ROUGE-L scores are treated as failures (default: 0.10 = bottom 10%%)",
    )
    return p.parse_args()


# =============================================================================
# Legal jargon keyword list
# =============================================================================

# These are words that appear very frequently in complex legal bills but are
# rare in everyday English. A high density of these words often causes the
# model to struggle because it was not exposed to enough examples of such bills
# during fine-tuning.
LEGAL_KEYWORDS = [
    "notwithstanding", "pursuant", "thereof", "hereinafter", "thereto",
    "heretofore", "whereas", "aforementioned", "inasmuch", "wheresoever",
    "stipulation", "subparagraph", "subclause", "promulgated", "enumerated",
    "adjudication", "indemnification", "appropriations", "apportionment",
    "delineated", "subrogation", "tortfeasor", "jurisprudence",
]


# =============================================================================
# Failure classification
# =============================================================================

def classify_failure(row: dict) -> tuple[str, str]:
    """Determine the most likely reason this prediction failed.

    Returns a tuple of (failure_type_label, plain_english_explanation).

    The logic here is heuristic — we are making educated guesses based on
    observable properties of the input and output. Real production error
    analysis would also involve human annotators.

    Failure types (in priority order):
    1. repetitive_output   — model repeated the same phrase more than once
    2. truncated_output    — output ends mid-sentence (no period at end)
    3. input_too_long      — input was very long, model likely lost context
    4. legal_jargon        — dense legal language the model rarely saw
    5. no_clear_structure  — bill has no obvious beginning/middle/end to summarize
    """
    prediction  = row["prediction"]
    reference   = row["reference"]
    input_text  = row.get("input_text", "")
    input_len   = int(row.get("input_length", 0))

    # --- 1. Repetitive output ---
    # Split into sentences and check if any sentence appears more than once.
    # A model that is confused often gets "stuck" and repeats itself.
    sentences = [s.strip() for s in re.split(r"[.!?]+", prediction) if s.strip()]
    if len(sentences) != len(set(sentences)):
        return (
            "repetitive_output",
            "The model repeated the same sentence or phrase more than once. "
            "This typically happens when the model loses track of what it has "
            "already generated, often on inputs that are very uniform or repetitive "
            "themselves. You can fix this by adding 'no_repeat_ngram_size=3' to "
            "the generate() call."
        )

    # --- 2. Truncated output ---
    # A well-formed summary should end with a period. If it doesn't, the model
    # likely hit the max_length limit mid-sentence.
    stripped = prediction.strip()
    if stripped and stripped[-1] not in ".!?":
        return (
            "truncated_output",
            "The model's output ends abruptly without completing a sentence. "
            "This means the generated text hit the maximum output length "
            f"(MAX_TARGET_LENGTH={128}) before finishing its thought. "
            "Increasing max_length or reducing the summary target length could help."
        )

    # --- 3. Input too long ---
    # mT5-small can only process 512 tokens at once. Bills longer than that
    # get CUT OFF — the model never sees the end of the document. Bills are
    # often structured with key points near the end, so cutting off is bad.
    if input_len > 400:
        return (
            "input_too_long",
            f"The input bill was {input_len} tokens — very close to or over the "
            "model's 512-token limit. When the text is truncated, the model only "
            "sees the beginning of the bill and misses key clauses, amendments, "
            "and conclusions that appear later. Using a longer-context model or "
            "hierarchical summarization would help here."
        )

    # --- 4. Legal jargon ---
    # Count how many legal keywords appear in the input.
    # High legal keyword density → the bill is unusually technical.
    input_lower = input_text.lower() if input_text else ""
    jargon_count = sum(1 for kw in LEGAL_KEYWORDS if kw in input_lower)
    if jargon_count >= 3:
        return (
            "legal_jargon",
            f"The input contains {jargon_count} dense legal terms "
            f"(e.g. {', '.join(kw for kw in LEGAL_KEYWORDS if kw in input_lower)[:60]}...). "
            "Bills with heavy procedural or archaic legal language are harder for the "
            "model because these patterns appear less frequently in the training data. "
            "Training on a broader corpus of legal text or augmenting with legal NLP "
            "preprocessing could improve performance here."
        )

    # --- 5. Default: no clear structure ---
    # If none of the above triggered, the bill likely has no obvious
    # sentence-level structure the model could latch onto.
    return (
        "no_clear_structure",
        "The bill does not have a clear narrative structure "
        "(e.g., it may be a list of definitions, a table of appropriations, or a "
        "collection of unrelated amendments). Summarization models work best on "
        "prose with a beginning, middle, and end. Highly structured or tabular "
        "bills confuse the model because they do not resemble the training examples."
    )


# =============================================================================
# Report generation
# =============================================================================

def generate_report(failure_cases: list[dict], all_failures: list[dict], top_n: int) -> str:
    """Generate the full markdown error analysis report.

    This is the document you will link from the README under:
      '## Error Analysis'
    """
    type_counts = Counter(row["failure_type"] for row in all_failures)
    total = len(all_failures)

    lines = [
        "# Error Analysis Report",
        "",
        "## What Is Error Analysis?",
        "",
        "Error analysis means looking at the cases where our model performed *worst* "
        "and asking: **why did it get these wrong?** This is a standard practice in "
        "machine learning engineering. A ROUGE score tells you *how much* the model "
        "fails; error analysis tells you *why* — which is what you need in order to "
        "improve it.",
        "",
        "## How Failure Cases Were Selected",
        "",
        f"- We evaluated the fine-tuned mT5 model on the BillSum test set.",
        f"- We sorted all predictions by ROUGE-L score (ascending = worst first).",
        f"- **{total}** samples fell in the bottom 10% — these are our 'failure cases'.",
        f"- We selected the {top_n} most interesting cases, choosing varied failure types.",
        "",
        "## Failure Type Summary",
        "",
        "| Failure Type | Count | % of Failures |",
        "|-------------|-------|---------------|",
    ]

    for ftype, count in type_counts.most_common():
        pct = round(count / total * 100, 1)
        lines.append(f"| `{ftype}` | {count} | {pct}% |")

    lines += [
        "",
        "---",
        "",
        f"## The {top_n} Failure Cases",
        "",
    ]

    for i, case in enumerate(failure_cases, start=1):
        input_preview = case.get("input_text", "")[:300]
        if len(case.get("input_text", "")) > 300:
            input_preview += "..."

        rouge_l = float(case.get("rougeL", 0))

        lines += [
            f"### Case {i} — `{case['failure_type']}`",
            "",
            f"**ROUGE-L Score:** `{rouge_l:.4f}` (lower = worse)",
            "",
            "**Input Bill (first 300 chars):**",
            "",
            f"> {input_preview}",
            "",
            "**Model Output:**",
            "",
            f"> {case['prediction']}",
            "",
            "**Reference Summary:**",
            "",
            f"> {case['reference']}",
            "",
            "**Why It Likely Failed:**",
            "",
            f"{case['explanation']}",
            "",
            "---",
            "",
        ]

    # ---- Conclusion ----
    dominant_type = type_counts.most_common(1)[0][0] if type_counts else "unknown"
    lines += [
        "## Patterns and Conclusions",
        "",
        f"The most common failure type in this analysis is **`{dominant_type}`**. "
        "This suggests the following areas for improvement:",
        "",
    ]

    recommendations = {
        "input_too_long": (
            "- **Use a longer-context model** such as `google/long-t5-tglobal-base` "
            "which can handle up to 16,384 tokens.\n"
            "- **Hierarchical summarization:** split the bill into sections, "
            "summarize each section, then summarize the summaries.\n"
            "- **Smart truncation:** instead of cutting from the end, extract "
            "the most important sections (title, purpose, key provisions) first."
        ),
        "repetitive_output": (
            "- Add `no_repeat_ngram_size=3` to the `generate()` call in `services/model.py`.\n"
            "- Lower the `length_penalty` value (e.g. from 2.0 to 1.5).\n"
            "- Try sampling strategies (`do_sample=True, top_p=0.9`) instead of beam search."
        ),
        "truncated_output": (
            "- Increase `max_length` in the `generate()` call (e.g. from 128 to 192).\n"
            "- Reduce `min_length` to give the model more flexibility.\n"
            "- Check that `early_stopping=True` is set correctly."
        ),
        "legal_jargon": (
            "- Fine-tune on a broader legal corpus (e.g. court opinions, contracts).\n"
            "- Add legal text pre-processing: replace archaic terms with modern equivalents.\n"
            "- Use a model pre-trained on legal text such as `legal-pegasus` or `LegalBERT`."
        ),
        "no_clear_structure": (
            "- Filter out non-prose bills (lists, tables) during training data cleaning.\n"
            "- Add a classification step before summarization to detect bill type.\n"
            "- Use prompt engineering to guide the model: 'Identify the key provision and summarize it.'"
        ),
    }

    rec = recommendations.get(
        dominant_type,
        "- Review the patterns above and consider data augmentation or model architecture changes."
    )
    lines.append(rec)
    lines += [
        "",
        "---",
        "",
        "*Generated automatically by `training/error_analysis.py`.*",
    ]

    return "\n".join(lines)


# =============================================================================
# Main
# =============================================================================

def main():
    args = parse_args()

    results_dir = Path(args.results_dir)
    csv_path = results_dir / "eval_results.csv"
    report_path = results_dir / "error_analysis.md"

    # -------------------------------------------------------------------------
    # Check the input CSV exists
    # -------------------------------------------------------------------------
    if not csv_path.exists():
        raise FileNotFoundError(
            f"\n❌ Could not find: {csv_path}\n"
            "   You must run training/evaluate.py first to generate this file.\n"
            "   Command: uv run python evaluate.py --model-path ./checkpoints/best\n"
        )

    # -------------------------------------------------------------------------
    # Load results CSV
    # -------------------------------------------------------------------------
    print(f"Loading evaluation results from: {csv_path}")
    rows = []
    with open(csv_path, newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            # Convert numeric fields from strings to floats/ints
            try:
                row["rouge1"]      = float(row.get("rouge1", 0))
                row["rouge2"]      = float(row.get("rouge2", 0))
                row["rougeL"]      = float(row.get("rougeL", 0))
                row["bertscore"]   = float(row.get("bertscore", 0) or 0)
                row["latency_ms"]  = int(row.get("latency_ms", 0))
                row["input_length"] = int(row.get("input_length", 0))
                # 'prediction' and 'reference' are strings, already correct
                # 'input_text' may or may not be in the CSV depending on
                # evaluate.py version — default to empty string if missing
                row["input_text"] = row.get("input_text", "")
            except (ValueError, KeyError):
                continue
            rows.append(row)

    if not rows:
        raise RuntimeError(
            "eval_results.csv is empty or could not be parsed. "
            "Re-run evaluate.py to regenerate it."
        )

    print(f"Loaded {len(rows)} evaluated samples.")

    # -------------------------------------------------------------------------
    # Find failure cases — bottom X% by ROUGE-L
    # -------------------------------------------------------------------------
    sorted_rows = sorted(rows, key=lambda r: r["rougeL"])
    cutoff_idx = max(1, int(len(sorted_rows) * args.percentile))
    failure_candidates = sorted_rows[:cutoff_idx]

    print(
        f"\nBottom {args.percentile*100:.0f}% cutoff: "
        f"{cutoff_idx} failure cases found "
        f"(ROUGE-L ≤ {failure_candidates[-1]['rougeL']:.4f})"
    )

    # -------------------------------------------------------------------------
    # Classify each failure
    # -------------------------------------------------------------------------
    print("Classifying failure types...")
    for row in failure_candidates:
        ftype, explanation = classify_failure(row)
        row["failure_type"] = ftype
        row["explanation"] = explanation

    # -------------------------------------------------------------------------
    # Select top_n cases with varied failure types
    # -------------------------------------------------------------------------
    # Strategy: pick at most ceil(top_n / num_types) cases per type,
    # then fill remaining slots with worst ROUGE-L cases.
    type_buckets: dict[str, list[dict]] = {}
    for row in failure_candidates:
        type_buckets.setdefault(row["failure_type"], []).append(row)

    selected: list[dict] = []
    num_types = len(type_buckets)
    per_type = max(1, args.top_n // max(num_types, 1))

    for bucket in type_buckets.values():
        selected.extend(bucket[:per_type])

    # If we still have room, add the worst remaining ones
    already_selected_ids = {id(r) for r in selected}
    remaining = [r for r in failure_candidates if id(r) not in already_selected_ids]
    selected.extend(remaining[: args.top_n - len(selected)])

    # Sort selected cases by ROUGE-L ascending (worst first)
    selected = sorted(selected, key=lambda r: r["rougeL"])[: args.top_n]

    print(f"Selected {len(selected)} failure cases for the report.")

    # -------------------------------------------------------------------------
    # Print failure type summary to console
    # -------------------------------------------------------------------------
    type_counts = Counter(r["failure_type"] for r in failure_candidates)
    print("\n" + "=" * 50)
    print("FAILURE TYPE BREAKDOWN")
    print("=" * 50)
    for ftype, count in type_counts.most_common():
        pct = round(count / len(failure_candidates) * 100, 1)
        print(f"  {ftype:<25} {count:>5}   ({pct}%)")
    print("=" * 50)

    # -------------------------------------------------------------------------
    # Generate and save the markdown report
    # -------------------------------------------------------------------------
    print(f"\nGenerating markdown report...")
    report_md = generate_report(selected, failure_candidates, args.top_n)
    report_path.write_text(report_md, encoding="utf-8")

    print(f"\n✅ Error analysis report saved to: {report_path}")
    print("   Link this file from your README under '## Error Analysis'.")
    print(
        "   Example README line:\n"
        "   > See [Error Analysis](training/results/error_analysis.md) "
        "for a detailed breakdown of 10 failure cases.\n"
    )


if __name__ == "__main__":
    main()
