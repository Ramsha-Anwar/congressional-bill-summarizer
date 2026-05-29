"""
Pydantic v2 schemas — defines the exact shape of data going into and out of the API.

Think of these like forms:
- SummarizeRequest = the form a user fills out (what they send us)
- SummarizeResponse = the receipt they get back (what we return)
- HealthResponse = a quick status check (is the server alive?)
"""

from pydantic import BaseModel, Field


class SummarizeRequest(BaseModel):
    """The data a user sends when they want a bill summarized.

    - text: the full bill text they want summarized (must be at least 50 characters)
    - max_length: how long the summary can be (in tokens), default 128
    - min_length: how short the summary can be (in tokens), default 30
    """

    text: str = Field(
        ...,
        min_length=50,
        description="The Congressional bill text to summarize",
    )
    max_length: int = Field(
        default=256,
        ge=50,
        le=512,
        description="Maximum length of the generated summary in tokens",
    )
    min_length: int = Field(
        default=30,
        ge=10,
        le=100,
        description="Minimum length of the generated summary in tokens",
    )

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "text": "A bill to amend title 18, United States Code...",
                    "max_length": 256,
                    "min_length": 30,
                }
            ]
        }
    }


class SummarizeResponse(BaseModel):
    """The data we send back after summarizing a bill.

    - summary: the generated 2-3 sentence summary
    - rouge_l: ROUGE-L score comparing the summary against a pseudo-reference
      (first 2 sentences of the input bill). Range 0-1, higher is better.
      Note: for real evaluation scores, run training/evaluate.py against the
      held-out BillSum test set which has gold-standard reference summaries.
    - bertscore: BERTScore F1 comparing summary against the pseudo-reference.
      Uses distilbert-base-uncased. Range 0-1, higher is better.
    - latency_ms: how many milliseconds the full request took (generation + metrics)
    - model_version: which model produced this summary
    """

    summary: str = Field(
        ...,
        description="The generated summary of the bill",
    )
    rouge_l: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description="ROUGE-L F1 score vs pseudo-reference (first 2 sentences of input)",
    )
    bertscore: float = Field(
        ...,
        ge=0.0,
        le=1.0,
        description=(
            "BERTScore F1 score vs pseudo-reference (first 2 sentences of input)"
        ),
    )
    latency_ms: int = Field(
        ...,
        description=(
            "Total time to generate summary and compute metrics, in milliseconds"
        ),
    )
    model_version: str = Field(
        ...,
        description="Identifier of the model that produced this summary",
    )

    model_config = {
        "json_schema_extra": {
            "examples": [
                {
                    "summary": "This bill amends title 18 to establish penalties...",
                    "rouge_l": 0.3842,
                    "bertscore": 0.8761,
                    "latency_ms": 342,
                    "model_version": "google/mt5-small",
                }
            ]
        }
    }


class HealthResponse(BaseModel):
    """A quick status check — tells the frontend if the server and model are ready.

    - status: "ok" if the server is running
    - model_loaded: True if the mT5 model is loaded and ready for inference
    - version: the API version string
    """

    status: str = Field(
        ...,
        description="Server status — 'ok' if running",
    )
    model_loaded: bool = Field(
        ...,
        description="Whether the mT5 model is loaded and ready",
    )
    version: str = Field(
        default="1.0.0",
        description="API version",
    )
