# Congressional Bill Summarizer

An end-to-end machine learning product that summarizes long U.S. Congressional bills using a fine-tuned mT5 transformer model. The system pairs a production-style FastAPI inference backend with a 3D Next.js dashboard, a lightweight Gradio demo, and Supabase-backed account history — covering the full stack from model training through a locally runnable application.

**Repository:** `Ramsha-Anwar/text-summarization-transformer`

---

## Table of Contents

- [Overview](#overview)
- [Current Status](#current-status)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Local Development](#local-development)
- [Quality Gates](#quality-gates)
- [Model Evaluation](#model-evaluation)
- [Notes on Metrics](#notes-on-metrics)
- [License](#license)

---

## Overview

The project transforms a Colab notebook prototype into a production-grade ML product demonstrating combined full-stack and ML engineering skills. A `google/mt5-small` model is fine-tuned on the full BillSum dataset (22K U.S. Congressional bills) to generate concise 2–3 sentence summaries of long, legally dense government documents. The project currently runs locally and is not yet deployed.

## Current Status

This repository is wired for production-style verification:

| Area | Status |
|---|---|
| Backend lint | Passing — `ruff check .` |
| Backend formatting | Passing — `ruff format --check .` |
| Backend tests | Passing — `9 passed` |
| Frontend lint | Passing — `npm run lint` |
| Frontend type check | Passing — `npm run type-check` |
| Frontend production build | Passing — `npm run build` |
| CI | GitHub Actions workflow added |
| Supabase schema | Migration and local config added |

> **Note:** Local Docker build could not be verified in this workspace because the Docker daemon is not running. The CI workflow includes a backend Docker build job that verifies this in CI.

## Features

- Fine-tuned `google/mt5-small` summarization model for BillSum-style legal text
- FastAPI backend with typed Pydantic v2 request/response models
- `POST /api/v1/summarize` — returns summary, lead-baseline metrics, latency, and model version
- `GET /api/v1/health` — exposes model readiness
- Next.js 16 dashboard with React Three Fiber visuals, authentication screens, and a summary history sidebar
- Supabase Auth with a `summaries` table migration and row-level security
- Gradio app for a Hugging Face Spaces demo that calls the backend API
- GitHub Actions CI for backend lint/tests, frontend lint/type/build, and Docker

## Architecture

```text
User
  → Next.js frontend
  → FastAPI backend
  → mT5 summarization model (local checkpoint or Hugging Face Hub)

User
  → Gradio app
  → FastAPI backend
  → mT5 summarization model

Next.js dashboard
  → Supabase Auth
  → Supabase Postgres (summaries table)
```

## Tech Stack

| Layer | Tooling |
|---|---|
| Backend | Python 3.11, FastAPI, Pydantic v2, Transformers, PyTorch |
| ML | mT5-small, BillSum, ROUGE, BERTScore, Weights & Biases |
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS |
| 3D / Animation | React Three Fiber, Drei, Three.js, GSAP, Framer Motion |
| Auth / Database | Supabase Auth, Postgres, Row-Level Security |
| Demo UI | Gradio |
| Containers | Docker |
| CI/CD | GitHub Actions |
| Package management | `uv` (Python), `npm` (Node) |

## Project Structure

```text
text-summarization-transformer/
├── backend/                  FastAPI API, model service, tests, Dockerfile
│   ├── app/
│   │   ├── main.py           FastAPI app entry point
│   │   ├── routes/
│   │   │   └── summarize.py  /summarize endpoint
│   │   ├── services/
│   │   │   └── model.py      mT5 model loading + inference
│   │   └── schemas.py        Pydantic v2 request/response models
│   └── Dockerfile
├── frontend/                 Next.js app, dashboard, auth, Supabase client/actions
│   ├── app/                  Next.js App Router
│   ├── components/
│   │   ├── Scene.tsx         React Three Fiber 3D scene
│   │   ├── SummaryPanel.tsx  Glassmorphism UI panel
│   │   └── MetricsChart.tsx  Animated metrics display
│   └── lib/api.ts            API calls to FastAPI backend
├── gradio_app/                Hugging Face Spaces Gradio interface
├── training/                  Training, evaluation, comparison, error analysis scripts
├── supabase/                  Local Supabase config and database migrations
├── .github/workflows/ci.yml   Continuous integration
└── PROJECT_AUDIT_REPORT.md    Senior developer audit and resolution log
```

## Local Development

**Backend:**

```bash
cd backend
uv sync
uv run fastapi dev app/main.py
```

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

**Environment setup:**

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

Key environment variables:

```text
MODEL_PATH=RamshaAnwar/mt5-billsum-summarizer
FRONTEND_ORIGINS=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

> Never commit `.env` files — use `.env.example` with empty values as the template.

## Quality Gates

**Backend:**

```bash
cd backend
uv run ruff check .
uv run ruff format --check .
uv run pytest tests -q
```

**Frontend:**

```bash
cd frontend
npm run lint
npm run type-check
npm run build
```

**Docker:**

```bash
docker build -t bill-summarizer-backend ./backend
```

## Model Evaluation

Canonical comparison artifacts live in `training/results/`.

| Model | ROUGE-1 | ROUGE-2 | ROUGE-L | BERTScore | Avg Latency |
|---|---:|---:|---:|---:|---:|
| Fine-tuned mT5 | 0.4348 | 0.2650 | 0.3433 | 0.8263 | 18,857 ms |
| Base mT5 | 0.0845 | 0.0246 | 0.0697 | 0.6703 | 6,060 ms |
| Groq Llama zero-shot | 0.4080 | 0.1781 | 0.2717 | 0.8005 | 1,988 ms |

To regenerate the evaluation:

```bash
cd training
uv run python evaluate.py --model-path RamshaAnwar/mt5-billsum-summarizer
uv run python compare_models.py
uv run python error_analysis.py
```

## Notes on Metrics

The API uses a lead-baseline pseudo-reference when returning ROUGE-L and BERTScore for arbitrary user input. These are quick, real-time signals — not gold-standard quality scores. The authoritative model quality numbers are the offline BillSum test-set metrics generated by the training scripts in [Model Evaluation](#model-evaluation).

## License

MIT
