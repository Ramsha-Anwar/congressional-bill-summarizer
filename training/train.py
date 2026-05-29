"""
training/train.py
=================

Fine-tune mT5-small on the BillSum dataset (~22K U.S. Congressional bills).

DESIGNED FOR KAGGLE (P100 GPU). Do not run locally on CPU — it will take days.

How to use this on Kaggle:
    1. Create a new Kaggle notebook, attach a GPU (P100 or T4 — both work).
    2. In the first cell, install the latest training deps:
           !pip install -qU transformers datasets evaluate accelerate \
                          rouge_score wandb sentencepiece
    3. Add your W&B API key as a Kaggle secret named WANDB_API_KEY.
    4. Paste this file into a cell and run it. Total wall-clock: ~2-3 hours.
    5. After training, download the ./checkpoints/best directory and either:
         - point the backend at it via MODEL_PATH=./checkpoints/best, or
         - push it to HuggingFace Hub and reference the hub ID instead.
"""

import os
import time

import evaluate
import numpy as np
import torch
import wandb
from datasets import load_dataset
from transformers import (
    AutoModelForSeq2SeqLM,
    AutoTokenizer,
    DataCollatorForSeq2Seq,
    Seq2SeqTrainer,
    Seq2SeqTrainingArguments,
)

# -----------------------------------------------------------------------------
# Hyperparameters — central knobs for the run.
# Change these here, not scattered through the script.
# -----------------------------------------------------------------------------
MODEL_NAME = "google/mt5-small"  # Base model to fine-tune (300M params)
LEARNING_RATE = 5e-4             # Standard for T5-family fine-tuning
BATCH_SIZE = 8                   # Fits comfortably on a P100 (16GB)
NUM_EPOCHS = 3                   # 3 passes through 22K bills is usually enough
MAX_INPUT_LENGTH = 512           # Bills longer than this get truncated
MAX_TARGET_LENGTH = 128          # Cap on summary length during training

# T5-family models work better when you tell them what task they're doing
# via a text prefix. "summarize: " is the canonical prefix for summarization.
TASK_PREFIX = "summarize: "

# Where to save checkpoints. If we're on Colab AND Google Drive is mounted,
# save to Drive so checkpoints survive a Colab disconnect. Otherwise save
# locally. Mount Drive in your Colab notebook BEFORE running this script:
#     from google.colab import drive
#     drive.mount('/content/drive')
_DRIVE_DIR = "/content/drive/MyDrive/billsum_checkpoints"
if os.path.isdir("/content/drive/MyDrive"):
    OUTPUT_DIR = _DRIVE_DIR
    BEST_DIR = f"{_DRIVE_DIR}/best"
    print(f"Google Drive detected — checkpoints will be saved to {OUTPUT_DIR}")
else:
    OUTPUT_DIR = "./checkpoints"
    BEST_DIR = "./checkpoints/best"
    print(f"Drive not mounted — checkpoints will be saved locally to {OUTPUT_DIR}")

# -----------------------------------------------------------------------------
# Sanity check — print device info so we know what we're running on
# -----------------------------------------------------------------------------
print("=" * 60)
print(f"PyTorch version: {torch.__version__}")
print(f"CUDA available:  {torch.cuda.is_available()}")
if torch.cuda.is_available():
    print(f"GPU:             {torch.cuda.get_device_name(0)}")
    print(f"bf16 supported:  {torch.cuda.is_bf16_supported()}")
print("=" * 60)

# Mixed-precision choice. mT5 has a well-known numerical instability with
# fp16 — the loss goes NaN on the first batch and the model never learns.
# Use bf16 if the hardware supports it (Ampere+ GPUs: A100, A10, RTX 30xx+).
# Otherwise fall back to fp32. fp32 is ~2x slower than fp16/bf16 but it works.
USE_BF16 = torch.cuda.is_available() and torch.cuda.is_bf16_supported()
print(f"Precision: {'bf16' if USE_BF16 else 'fp32 (fp16 disabled — unsafe for mT5)'}")

# -----------------------------------------------------------------------------
# 1. Load the BillSum dataset from HuggingFace
# -----------------------------------------------------------------------------
# BillSum has three splits: 'train' (~18.9K), 'test' (~3.3K), 'ca_test' (CA bills).
# The 'test' split is meant for FINAL evaluation — we should never look at it
# during training. So we hold a chunk of 'train' aside for per-epoch validation.
# -----------------------------------------------------------------------------
print("\nLoading BillSum dataset from HuggingFace Hub...")
billsum = load_dataset("billsum")
print(f"Available splits: {list(billsum.keys())}")
print(f"Train (raw) size: {len(billsum['train'])}")
print(f"Test  (raw) size: {len(billsum['test'])}")

# 90/10 split of the train set: 90% for training, 10% for validation.
# seed=42 makes this reproducible across runs.
train_val = billsum["train"].train_test_split(test_size=0.1, seed=42)
train_ds = train_val["train"]
val_ds = train_val["test"]
print(f"After split — train: {len(train_ds)}  |  val: {len(val_ds)}")

# -----------------------------------------------------------------------------
# 2. Initialize Weights & Biases
# -----------------------------------------------------------------------------
# Logs every metric, hyperparameter, and system stat to a public dashboard.
# The dashboard URL gets printed at the end — paste it into the README.
# -----------------------------------------------------------------------------
wandb.init(
    project="text-summarization-transformer",
    config={
        "model_name": MODEL_NAME,
        "learning_rate": LEARNING_RATE,
        "batch_size": BATCH_SIZE,
        "num_epochs": NUM_EPOCHS,
        "max_input_length": MAX_INPUT_LENGTH,
        "max_target_length": MAX_TARGET_LENGTH,
        "train_size": len(train_ds),
        "val_size": len(val_ds),
    },
)

# -----------------------------------------------------------------------------
# 3. Tokenize the dataset
# -----------------------------------------------------------------------------
# The model can't read text — only integer token IDs. The tokenizer converts
# "summarize: A bill to..." into something like [259, 32, 3245, 17, ...].
# -----------------------------------------------------------------------------
print(f"\nLoading tokenizer: {MODEL_NAME}")
tokenizer = AutoTokenizer.from_pretrained(MODEL_NAME)


def preprocess(batch):
    """Tokenize a batch of (text, summary) pairs into model inputs + labels.

    - Inputs get the "summarize: " prefix and are truncated to 512 tokens.
    - Labels (the target summaries) are truncated to 128 tokens.
    - We don't pad here — the data collator pads dynamically per batch,
      which is more memory-efficient than padding to a global max length.
    """
    inputs = [TASK_PREFIX + text for text in batch["text"]]
    model_inputs = tokenizer(
        inputs,
        max_length=MAX_INPUT_LENGTH,
        truncation=True,
    )
    # text_target= is the modern API for tokenizing labels; it sets the
    # tokenizer's "decoder side" mode so special tokens are handled correctly.
    labels = tokenizer(
        text_target=batch["summary"],
        max_length=MAX_TARGET_LENGTH,
        truncation=True,
    )
    model_inputs["labels"] = labels["input_ids"]
    return model_inputs


print("Tokenizing train + val (this can take a few minutes on first run)...")
tokenized_train = train_ds.map(
    preprocess,
    batched=True,
    remove_columns=train_ds.column_names,  # drop raw text/summary/title
    desc="Tokenizing train",
)
tokenized_val = val_ds.map(
    preprocess,
    batched=True,
    remove_columns=val_ds.column_names,
    desc="Tokenizing val",
)

# -----------------------------------------------------------------------------
# 4. Load the model + set up the data collator
# -----------------------------------------------------------------------------
print(f"\nLoading model weights: {MODEL_NAME}")
model = AutoModelForSeq2SeqLM.from_pretrained(MODEL_NAME)

# DataCollatorForSeq2Seq:
#   - Pads each batch to the longest sequence in that batch (dynamic padding).
#   - Replaces label padding tokens with -100 so they're ignored by the loss.
#   - pad_to_multiple_of=8 helps fp16 tensor cores run efficiently.
data_collator = DataCollatorForSeq2Seq(
    tokenizer=tokenizer,
    model=model,
    padding="longest",
    pad_to_multiple_of=8,
)

# -----------------------------------------------------------------------------
# 5. Define compute_metrics for per-epoch ROUGE on validation set
# -----------------------------------------------------------------------------
# ROUGE measures n-gram overlap between the model's summary and the reference:
#   ROUGE-1 = unigram overlap (single words)
#   ROUGE-2 = bigram overlap (word pairs)
#   ROUGE-L = longest common subsequence (rewards getting the order right)
# -----------------------------------------------------------------------------
rouge = evaluate.load("rouge")


def compute_metrics(eval_pred):
    """Decode predictions + references, compute ROUGE, return as a dict.

    HF Trainer prefixes whatever we return with 'eval_' in the logs — so a
    key 'rouge_l' here becomes 'eval_rouge_l' in the W&B dashboard. That
    matches what we set in metric_for_best_model below.
    """
    preds, labels = eval_pred
    # In some configs preds comes back as a tuple (logits, ...); take logits.
    if isinstance(preds, tuple):
        preds = preds[0]

    # Decode model outputs back to text.
    decoded_preds = tokenizer.batch_decode(preds, skip_special_tokens=True)

    # Labels have -100 in padding positions (ignore-index); swap those back
    # to the real pad token id before decoding, otherwise decode crashes.
    labels = np.where(labels != -100, labels, tokenizer.pad_token_id)
    decoded_labels = tokenizer.batch_decode(labels, skip_special_tokens=True)

    result = rouge.compute(
        predictions=decoded_preds,
        references=decoded_labels,
        use_stemmer=True,
    )
    # ROUGE returns floats in [0, 1] — multiply by 100 to read as percentages.
    return {
        "rouge1":  round(result["rouge1"]  * 100, 4),
        "rouge2":  round(result["rouge2"]  * 100, 4),
        "rouge_l": round(result["rougeL"]  * 100, 4),
    }


# -----------------------------------------------------------------------------
# 6. Training arguments + Trainer
# -----------------------------------------------------------------------------
# Note: `eval_strategy` is the modern name (transformers >= 4.46). The old
# `evaluation_strategy` still works but is deprecated.
# -----------------------------------------------------------------------------
training_args = Seq2SeqTrainingArguments(
    output_dir=OUTPUT_DIR,
    num_train_epochs=NUM_EPOCHS,
    learning_rate=LEARNING_RATE,
    per_device_train_batch_size=BATCH_SIZE,
    per_device_eval_batch_size=BATCH_SIZE,
    warmup_steps=500,             # Slowly ramp LR over first 500 steps
    weight_decay=0.01,            # Mild L2 regularization
    logging_steps=100,            # Log training loss every 100 steps
    eval_strategy="epoch",        # Run validation at the end of each epoch
    save_strategy="epoch",        # Save a checkpoint at the end of each epoch
    save_total_limit=2,           # Only keep the 2 most recent checkpoints (disk)
    load_best_model_at_end=True,  # Restore best epoch's weights after training
    metric_for_best_model="rouge_l",
    greater_is_better=True,       # Higher ROUGE-L = better
    predict_with_generate=True,   # Use .generate() during eval (needed for ROUGE)
    generation_max_length=MAX_TARGET_LENGTH,
    bf16=USE_BF16,                # bf16 on Ampere+ GPUs (A100, A10, RTX 30xx+)
    fp16=False,                   # NEVER True for mT5 — loss goes NaN immediately
    report_to="wandb",
    run_name=f"mt5-billsum-{int(time.time())}",
    # gradient_accumulation_steps=1 is fine here; bump it if you want a larger
    # effective batch size without using more memory.
)

trainer = Seq2SeqTrainer(
    model=model,
    args=training_args,
    train_dataset=tokenized_train,
    eval_dataset=tokenized_val,
    processing_class=tokenizer,   # In transformers 5.x the old `tokenizer=`
                                  # arg was removed; use processing_class instead.
    data_collator=data_collator,
    compute_metrics=compute_metrics,
)

# -----------------------------------------------------------------------------
# 7. Train, save best model, print final summary
# -----------------------------------------------------------------------------
print("\n" + "=" * 60)
print("Starting training...")
print("=" * 60)
start_time = time.time()
trainer.train()
elapsed_min = (time.time() - start_time) / 60

# Save the best model (already restored by load_best_model_at_end=True)
# plus the tokenizer — both are needed to use the model later.
print(f"\nSaving best model + tokenizer to {BEST_DIR}")
os.makedirs(BEST_DIR, exist_ok=True)
trainer.save_model(BEST_DIR)
tokenizer.save_pretrained(BEST_DIR)

# --- AUTO-ZIP for Kaggle ---
# Kaggle sessions expire after ~12 hours and DELETE all files.
# This creates a zip right away so you can download it before that happens.
# On non-Kaggle machines this is harmless — it just creates a zip backup.
import shutil
zip_path = os.path.join(os.path.dirname(BEST_DIR), "best_model")
shutil.make_archive(zip_path, "zip", BEST_DIR)
print(f"\n>>> AUTO-ZIPPED checkpoint to: {zip_path}.zip")
print(">>> On Kaggle: click Output tab (right sidebar) to download it NOW!")
print(">>> Or run: from IPython.display import FileLink; display(FileLink(f'{zip_path}.zip'))")

# Final eval pass on the validation set to log the chosen-best metrics.
final_metrics = trainer.evaluate()
best_rouge_l = final_metrics.get("eval_rouge_l", float("nan"))

print("\n" + "=" * 60)
print("TRAINING COMPLETE")
print("=" * 60)
print(f"Total training time:   {elapsed_min:.1f} min")
print(f"Best ROUGE-L (val):    {best_rouge_l:.4f}")
print(f"Best model saved to:   {BEST_DIR}")
print(f"Zip download:          {zip_path}.zip")
print(f"W&B run URL:           {wandb.run.url if wandb.run else 'n/a'}")
print("=" * 60)

wandb.finish()
