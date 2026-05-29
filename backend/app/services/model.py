"""
Model Service — loads the mT5 model once at startup and handles all inference.

This is the brain of the application. It:
1. Loads the model into memory when the server starts
2. Keeps it there (never reloads per request)
3. Uses it to generate summaries whenever a request comes in
4. Computes evaluation metrics (ROUGE-L, BERTScore)
"""

import os
import time
from pathlib import Path

import torch
from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

from .text_processor import smart_truncate


class ModelService:
    """Handles everything related to the mT5 model — loading, inference, and metrics.

    Usage:
        model_service = ModelService()
        model_service.load()  # Call once at startup
        summary, latency = model_service.summarize("Some bill text...")
    """

    def __init__(self):
        # Model and tokenizer start as None — they get set when load() is called
        self.model = None
        self.tokenizer = None
        self.model_loaded = False
        # Records what was actually loaded (local path or HF Hub ID).
        # Used as the truthful model_version in API responses.
        self.source: str | None = None

    def load(self):
        """Load the mT5 model and tokenizer into memory.

        Checks MODEL_PATH environment variable first:
        - If it's a local folder that exists → load from disk (our fine-tuned model)
        - If not → fall back to "google/mt5-small" from HuggingFace Hub (base model)

        This runs once at server startup, not per request.
        """
        try:
            # Check if there's a local model path set in environment variables
            model_path = os.getenv("MODEL_PATH", "./checkpoints/best")

            # If it's a valid local path, use it
            if Path(model_path).exists():
                print(f"Loading fine-tuned model from local path: {model_path}")
                source = model_path
            elif "/" in model_path and model_path != "./checkpoints/best":
                # If it looks like a HuggingFace Hub ID (username/repo), use it
                print(f"Loading model from HuggingFace Hub: {model_path}")
                source = model_path
            else:
                # Fall back to the base mT5-small model from HuggingFace Hub
                print(
                    f"Model not found locally at '{model_path}' and does not "
                    "look like a valid Hub ID. "
                    "Falling back to google/mt5-small from HuggingFace Hub..."
                )
                source = "google/mt5-small"

            # Load the tokenizer — this converts text into numbers the model understands
            # Think of it like a translator between human language and model language
            print(f"Loading tokenizer from: {source}")
            self.tokenizer = AutoTokenizer.from_pretrained(source)

            # Load the model — this is the actual neural network with all its weights
            # AutoModelForSeq2SeqLM selects the right seq2seq architecture.
            print(f"Loading model from: {source}")
            self.model = AutoModelForSeq2SeqLM.from_pretrained(source)

            # Evaluation mode disables dropout and other training-only behavior.
            # This makes predictions more consistent and slightly faster
            self.model.eval()

            self.source = source
            self.model_loaded = True
            print(f"Model loaded successfully from: {source}")

        except Exception as e:
            print(f"ERROR: Failed to load model — {e}")
            self.model_loaded = False

    def summarize(
        self, text: str, max_length: int = 192, min_length: int = 30
    ) -> tuple[str, int]:
        """Generate a summary for the given text.

        Args:
            text: The bill text to summarize
            max_length: Maximum number of tokens in the summary (default 192)
            min_length: Minimum number of tokens in the summary (default 30)

        Returns:
            A tuple of (summary_string, latency_in_milliseconds)
        """
        # Record start time so we can measure how long inference takes
        start_time = time.time()

        # Step 0: Smart Truncation
        # Since mT5 has a 512 token limit, we intelligently extract the beginning
        # and end of the document, skipping the middle if it's too long.
        # We use max_words=350 because 350 words = ~500 tokens.
        processed_text = smart_truncate(text, max_words=350)

        # Step 1: Tokenize the input text
        # This converts the text into numbers (token IDs) the model can process
        # truncation=True: if the text is longer than 512 tokens, cut it off
        # max_length=512: the model can only handle 512 input tokens at once
        # return_tensors="pt": return PyTorch tensors (the format the model expects)
        inputs = self.tokenizer(
            "summarize: " + processed_text,
            return_tensors="pt",
            max_length=512,
            truncation=True,
        )

        # Step 2: Run inference (generate the summary)
        # torch.no_grad() tells PyTorch: "don't track gradients"
        # Inference does not need gradients, which saves memory and time.
        with torch.no_grad():
            outputs = self.model.generate(
                **inputs,
                max_length=max_length,
                min_length=min_length,
                num_beams=4,
                length_penalty=1.5,
                no_repeat_ngram_size=3,
                early_stopping=True,
            )

        # Step 3: Decode the output tokens back into human-readable text
        # skip_special_tokens removes tokens like <pad> and </s>.
        summary = self.tokenizer.decode(outputs[0], skip_special_tokens=True)

        # Step 4: Calculate how long the whole process took
        end_time = time.time()
        latency_ms = int((end_time - start_time) * 1000)

        return summary, latency_ms

    def compute_rouge(self, prediction: str, reference: str) -> float:
        """Compute ROUGE-L score between the predicted summary and the reference.

        ROUGE-L measures the longest common subsequence between two texts.
        Think of it like: "how many words appear in the same order in both summaries?"

        Args:
            prediction: The summary our model generated
            reference: The correct/reference summary from the dataset

        Returns:
            ROUGE-L F-measure as a float between 0 and 1
        """
        from rouge_score import rouge_scorer

        # Create a scorer that computes ROUGE-L
        scorer = rouge_scorer.RougeScorer(["rougeL"], use_stemmer=True)

        # Score the prediction against the reference
        scores = scorer.score(reference, prediction)

        # Return the F-measure (harmonic mean of precision and recall)
        # fmeasure balances "did we include the important parts?" (recall)
        # with "did we avoid including junk?" (precision)
        return round(scores["rougeL"].fmeasure, 4)

    def compute_bertscore(self, prediction: str, reference: str) -> float:
        """Compute BERTScore between the predicted summary and the reference.

        BERTScore is smarter than ROUGE — it uses BERT embeddings to measure
        semantic similarity, so paraphrases can score well even when they
        share few exact words.

        Args:
            prediction: The summary our model generated
            reference: The correct/reference summary from the dataset

        Returns:
            BERTScore F1 as a float between 0 and 1
        """
        from bert_score import score

        # Compute BERTScore using distilbert (smaller, faster version of BERT)
        # P = precision, R = recall, F1 = harmonic mean of both
        _P, _R, F1 = score(
            [prediction],
            [reference],
            model_type="distilbert-base-uncased",
            verbose=False,
        )

        # F1 is a tensor, so we convert it to a regular Python float
        return round(F1.item(), 4)


# Create a single global instance — this is what the rest of the app imports
# There should only ever be ONE model loaded in memory at a time
model_service = ModelService()
