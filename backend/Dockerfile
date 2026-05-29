# ============================================
# Stage 1: BUILDER
# ============================================
# This stage installs all dependencies. We do this in a separate stage
# so the final image only contains what's needed to run — not build tools.

FROM python:3.11-slim AS builder

# Install uv — our fast Python package manager
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

# Set the working directory inside the container
WORKDIR /app

# Copy only the dependency files first
# Docker caches layers — if these files haven't changed, it skips reinstalling
COPY pyproject.toml uv.lock ./

# Install production dependencies only (no dev tools like ruff/pytest)
# --frozen means "use the exact versions from uv.lock, don't resolve again"
# --no-dev means "skip dev dependencies"
ENV UV_HTTP_TIMEOUT=120
ENV UV_EXTRA_INDEX_URL=https://download.pytorch.org/whl/cpu
RUN uv sync --frozen --no-dev --extra-index-url https://download.pytorch.org/whl/cpu


# ============================================
# Stage 2: RUNTIME
# ============================================
# This is the final, slim image that actually runs in production.
# It only contains Python, our installed packages, and our app code.

FROM python:3.11-slim AS runtime

# Set environment variables
# PYTHONUNBUFFERED=1: print output immediately (don't buffer — important for logs)
# PYTHONDONTWRITEBYTECODE=1: don't create .pyc files (saves disk space in container)
ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1

# Set the working directory
WORKDIR /app

# Copy the installed packages from the builder stage
# This is the key trick — we only copy the finished .venv, not the build tools
COPY --from=builder /app/.venv /app/.venv

# Make sure the virtual environment's Python and packages are used
ENV PATH="/app/.venv/bin:$PATH"

# Copy our actual application code
COPY app/ ./app/

# Create a non-root user for security
# Running as root inside a container is risky — if someone exploits a bug,
# they'd have root access. A non-root user limits the damage.
RUN useradd --create-home appuser
USER appuser

# Tell Docker this container listens on port 8000
# This is documentation — it doesn't actually open the port, but tells
# people running the container which port to map
EXPOSE 8000

# The command that runs when the container starts
# --host 0.0.0.0 means "listen on all network interfaces" (needed inside Docker)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
