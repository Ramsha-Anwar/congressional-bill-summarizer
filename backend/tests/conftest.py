"""
Pytest configuration and shared fixtures.

A fixture is a reusable setup step. Instead of creating a test client
in every single test, we create it once here and pytest automatically
passes it to any test that asks for it.
"""

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture
def client():
    """Create a test client for our FastAPI app.

    This simulates HTTP requests without starting a real server.
    Every test that has 'client' as a parameter gets this automatically.
    """
    return TestClient(app)
