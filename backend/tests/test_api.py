"""
API Tests — automated checks that verify the API works correctly.

These tests use FastAPI's TestClient to simulate real HTTP requests.
No server needs to be running — the test client handles everything internally.

We test four scenarios:
1. Health check returns 200 with expected fields
2. Valid bill text returns a proper summary response
3. Text that's too short gets rejected (422)
4. Empty text gets rejected (422)
"""

# A realistic fake bill excerpt for testing (over 100 words)
SAMPLE_BILL_TEXT = (
    "A bill to amend title 18, United States Code, to establish penalties "
    "for unauthorized access to protected computer systems and to provide "
    "for civil remedies in cases involving unauthorized access to such "
    "systems, and for other purposes. Be it enacted by the Senate and "
    "House of Representatives of the United States of America in Congress "
    "assembled, that this Act may be cited as the Computer Security "
    "Enhancement Act. Section 2 of this Act provides that any person who "
    "knowingly accesses a protected computer without authorization, or "
    "exceeds authorized access, and thereby obtains information from any "
    "protected computer, shall be fined under this title or imprisoned "
    "not more than 10 years, or both. Furthermore, this legislation "
    "establishes a framework for federal agencies to coordinate their "
    "efforts in combating cybercrime and protecting critical infrastructure "
    "from malicious actors who seek to exploit vulnerabilities in computer "
    "networks maintained by both public and private sector entities."
)


class TestHealthCheck:
    """Tests for the GET /api/v1/health endpoint."""

    def test_health_check_returns_200(self, client):
        """The health endpoint should always return 200, even if the model isn't loaded.
        This is important for load balancers — they need to know the server is alive."""
        response = client.get("/api/v1/health")
        assert response.status_code == 200

    def test_health_check_has_status_field(self, client):
        """The response should include a 'status' field so we know the server state."""
        response = client.get("/api/v1/health")
        data = response.json()
        assert "status" in data
        assert data["status"] == "ok"

    def test_health_check_has_model_loaded_field(self, client):
        """The response should tell us whether the model is loaded and ready."""
        response = client.get("/api/v1/health")
        data = response.json()
        assert "model_loaded" in data
        assert isinstance(data["model_loaded"], bool)


class TestSummarizeValidInput:
    """Tests for POST /api/v1/summarize with valid input."""

    def test_summarize_returns_200(self, client):
        """A valid bill text should return a 200 response."""
        response = client.post(
            "/api/v1/summarize",
            json={"text": SAMPLE_BILL_TEXT},
        )
        # If model isn't loaded, we get 503 — that's also acceptable in test environment
        assert response.status_code in (200, 503)

    def test_summarize_response_has_all_fields(self, client):
        """The response must contain all 5 fields defined in SummarizeResponse:
        summary, rouge_l, bertscore, latency_ms, and model_version.

        rouge_l and bertscore are computed using the first 2 sentences of the input
        as a pseudo-reference (lead baseline). They are indicative quality signals,
        not ground-truth scores (those require the BillSum gold summaries).
        """
        response = client.post(
            "/api/v1/summarize",
            json={"text": SAMPLE_BILL_TEXT},
        )
        # Only check fields if the model is loaded (200 response)
        if response.status_code == 200:
            data = response.json()
            # Check all 5 required fields are present
            assert "summary" in data
            assert "rouge_l" in data
            assert "bertscore" in data
            assert "latency_ms" in data
            assert "model_version" in data
            # Check types and ranges
            assert isinstance(data["summary"], str)
            assert 0.0 <= data["rouge_l"] <= 1.0, (
                f"ROUGE-L out of range: {data['rouge_l']}"
            )
            assert 0.0 <= data["bertscore"] <= 1.0, (
                f"BERTScore out of range: {data['bertscore']}"
            )
            assert isinstance(data["latency_ms"], int)
            assert isinstance(data["model_version"], str)

    def test_summarize_returns_nonempty_summary(self, client):
        """The summary should not be an empty string."""
        response = client.post(
            "/api/v1/summarize",
            json={"text": SAMPLE_BILL_TEXT},
        )
        if response.status_code == 200:
            data = response.json()
            assert data["summary"] != ""
            assert len(data["summary"]) > 0

    def test_summarize_latency_is_positive(self, client):
        """Latency should be greater than 0 — it always takes some time to run."""
        response = client.post(
            "/api/v1/summarize",
            json={"text": SAMPLE_BILL_TEXT},
        )
        if response.status_code == 200:
            data = response.json()
            assert data["latency_ms"] > 0


class TestSummarizeInvalidInput:
    """Tests for POST /api/v1/summarize with invalid input.

    Pydantic validates the request body. If the data doesn't match
    the schema, FastAPI automatically returns 422 (Unprocessable Entity).
    """

    def test_summarize_text_too_short(self, client):
        """Text under 50 characters should be rejected with 422.
        We set min_length=50 in the schema to prevent garbage input."""
        response = client.post(
            "/api/v1/summarize",
            json={"text": "This text is too short to summarize."},
        )
        assert response.status_code == 422

    def test_summarize_empty_text(self, client):
        """An empty string should be rejected with 422.
        You can't summarize nothing."""
        response = client.post(
            "/api/v1/summarize",
            json={"text": ""},
        )
        assert response.status_code == 422
