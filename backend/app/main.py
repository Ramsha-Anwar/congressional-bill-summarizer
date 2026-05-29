"""
FastAPI Main App — the entry point that wires everything together.

This file:
1. Creates the FastAPI application
2. Sets up CORS so the frontend can talk to us
3. Loads the mT5 model when the server starts (lifespan)
4. Connects all the API routes
5. Provides a welcome page at the root URL
"""

import os
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.summarize import router as summarize_router
from app.services.model import model_service

# Load environment variables from .env file
# This reads the .env file and makes all variables available via os.getenv()
load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager — runs code at startup and shutdown.

    Startup (before 'yield'):
    - Load the mT5 model into memory so it's ready for requests

    Shutdown (after 'yield'):
    - Any cleanup would go here (we don't need any for now)

    This replaces the old @app.on_event("startup") which is deprecated.
    """
    # --- STARTUP ---
    print("=" * 50)
    print("Starting Bill Summarizer API...")
    print("=" * 50)

    # Load the model — this happens once and stays in memory
    model_service.load()

    print("=" * 50)
    print("API is ready!")
    print("API URL:  http://localhost:8000")
    print("API Docs: http://localhost:8000/docs")
    print("=" * 50)

    # yield = server is running and handling requests
    yield

    # --- SHUTDOWN ---
    print("Shutting down Bill Summarizer API...")


# Create the FastAPI app with metadata
# This metadata shows up in the auto-generated docs at /docs
app = FastAPI(
    title="Bill Summarizer API",
    description="Fine-tuned mT5 model for summarizing US Congressional Bills",
    version="1.0.0",
    lifespan=lifespan,
)

# Set up CORS — allows the frontend to talk to this backend
# Without this, the browser would block requests from localhost:3000 to localhost:8000
allowed_origins = [
    "http://localhost:3000",  # Next.js frontend (development)
    "http://localhost:7860",  # Gradio app (development)
]

# Comma-separated production frontend origins, for example:
# FRONTEND_ORIGINS=https://your-app.vercel.app,https://www.example.com
frontend_origins = os.getenv("FRONTEND_ORIGINS")
if frontend_origins:
    allowed_origins.extend(
        origin.strip() for origin in frontend_origins.split(",") if origin.strip()
    )

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,  # Which domains can call our API
    allow_credentials=True,  # Allow cookies/auth headers
    allow_methods=["*"],  # Allow all HTTP methods (GET, POST, etc.)
    allow_headers=["*"],  # Allow all headers
)

# Include the summarize router — all endpoints in summarize.py
# The prefix means all routes become /api/v1/summarize, /api/v1/health, etc.
app.include_router(summarize_router, prefix="/api/v1")


@app.get("/")
async def root():
    """Welcome page — just a friendly message pointing to the docs."""
    return {
        "message": "Welcome to the Bill Summarizer API",
        "docs": "/docs",
        "health": "/api/v1/health",
        "summarize": "POST /api/v1/summarize",
    }
