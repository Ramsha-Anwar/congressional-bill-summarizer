"""
API Routes — the endpoints the frontend calls.

Two endpoints:
- POST /summarize — accepts bill text, returns a summary with metrics
- GET /health — tells the frontend if the server and model are ready
"""

import logging
import re
from datetime import UTC, datetime

from fastapi import APIRouter, HTTPException

from app.schemas import HealthResponse, SummarizeRequest, SummarizeResponse
from app.services.model import model_service

# Create a router — this groups related endpoints together
# The main app will include this router with a prefix like "/api/v1"
router = APIRouter()

# Set up logging so we can track requests in the console
logger = logging.getLogger(__name__)


def _extract_pseudo_reference(text: str, num_sentences: int = 2) -> str:
    """Extract the first N sentences from the bill text to use as a pseudo-reference.

    Why do we need this?
    --------------------
    ROUGE and BERTScore both need a *reference* summary to compare against.
    In the real evaluation pipeline (training/evaluate.py), we use the
    gold-standard human summaries from the BillSum dataset.

    But in a live API request, we have no gold summary — the user just sent
    bill text. So we use the first 2 sentences of the bill as a rough proxy.
    This is a common trick called a 'lead baseline': the opening sentences of
    a legislative bill usually contain the most important information
    (the title, the purpose, and the main provision being enacted).

    The resulting score is an approximation — treat it as a signal, not ground truth.
    """
    # Split on sentence-ending punctuation followed by whitespace or end-of-string
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    # Take the first num_sentences non-empty sentences
    selected = [s for s in sentences if s.strip()][:num_sentences]
    return " ".join(selected) if selected else text[:200]


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize(request: SummarizeRequest):
    """Summarize a Congressional bill and return quality metrics.

    This endpoint:
    1. Checks the model is loaded (503 if not)
    2. Generates a 2-3 sentence summary using mT5
    3. Extracts a pseudo-reference (first 2 sentences of input) for metric computation
    4. Computes ROUGE-L against that pseudo-reference (fast, string-based)
    5. Computes BERTScore against that pseudo-reference (semantic similarity)
    6. Returns all results with latency

    Why pseudo-reference?
    Real ROUGE/BERTScore requires a gold-standard human summary to compare against.
    Those exist in the BillSum dataset (used in training/evaluate.py).
    For live requests with no gold summary, we use the bill's own opening sentences
    as a proxy — the 'lead baseline'. Scores are indicative, not ground-truth.
    """
    # Step 1: Make sure the model is loaded and ready
    if not model_service.model_loaded:
        raise HTTPException(
            status_code=503,
            detail=(
                "Model is not loaded yet. The server is still starting up; "
                "please try again in a moment."
            ),
        )

    try:
        # Step 2: Generate the summary
        summary, latency_ms = model_service.summarize(
            text=request.text,
            max_length=request.max_length,
            min_length=request.min_length,
        )

        # Step 3: Build pseudo-reference from the opening sentences of the bill
        # This is a common NLP trick — bill introductions state the key provision
        pseudo_reference = _extract_pseudo_reference(request.text, num_sentences=2)

        # Step 4: Compute ROUGE-L — fast, pure string matching, no extra model
        rouge_l = model_service.compute_rouge(
            prediction=summary,
            reference=pseudo_reference,
        )

        # Step 5: Compute BERTScore — semantic similarity using distilbert
        # Slower than ROUGE but measures meaning not just word overlap
        bertscore = model_service.compute_bertscore(
            prediction=summary,
            reference=pseudo_reference,
        )

        # Step 6: Log the request details for monitoring
        logger.info(
            "Summarization request | time=%s | input_length=%d | "
            "latency_ms=%d | rouge_l=%.4f | bertscore=%.4f",
            datetime.now(UTC).isoformat(),
            len(request.text),
            latency_ms,
            rouge_l,
            bertscore,
        )

        # Step 7: Return the full response
        return SummarizeResponse(
            summary=summary,
            rouge_l=rouge_l,
            bertscore=bertscore,
            latency_ms=latency_ms,
            model_version=model_service.source or "unknown",
        )

    except Exception as e:
        logger.error("Summarization failed: %s", str(e))
        raise HTTPException(
            status_code=500,
            detail=f"Summarization failed: {str(e)}",
        )


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """Check if the server and model are ready.

    Always returns 200 (even if model isn't loaded) so that load balancers
    and health checks can see the server is running. The model_loaded field
    tells you whether the model is actually ready for inference.
    """
    return HealthResponse(
        status="ok",
        model_loaded=model_service.model_loaded,
    )
