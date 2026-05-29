# CLAUDE.md — text-summarization-transformer

This file tells Claude (and any AI coding assistant) everything it needs to know about this project — architecture, conventions, commands, and decisions already made. Read this before touching any file.

---

## Project Overview

**Repo:** `Ramsha-Anwar/text-summarization-transformer`
**What it does:** Fine-tunes an mT5 transformer model on the BillSum dataset (22K U.S. Congressional bills) to auto-generate 2–3 sentence summaries of long government documents.
**Goal:** Transform a Colab notebook prototype into a production-grade, deployed ML product that demonstrates full-stack + ML engineering skills to hiring managers.

---

## Repository Structure

```
text-summarization-transformer/
│
├── backend/                        # FastAPI backend
│   ├── app/
│   │   ├── main.py                 # FastAPI app entry point
│   │   ├── routes/
│   │   │   └── summarize.py        # /summarize endpoint
│   │   ├── services/
│   │   │   └── model.py            # mT5 model loading + inference
│   │   └── schemas.py              # Pydantic v2 request/response models
│   ├── Dockerfile                  # Backend Docker image
│   └── pyproject.toml              # uv-managed dependencies
│
├── frontend/                       # Next.js 3D frontend
│   ├── app/                        # Next.js App Router
│   ├── components/
│   │   ├── Scene.tsx               # React Three Fiber 3D scene
│   │   ├── SummaryPanel.tsx        # Glassmorphism UI panel
│   │   └── MetricsChart.tsx        # Animated metrics display
│   ├── lib/
│   │   └── api.ts                  # API calls to FastAPI backend
│   └── package.json
│
├── gradio_app/                     # HuggingFace Spaces UI
│   ├── app.py                      # Gradio interface
│   └── requirements.txt
│
├── training/                       # Model training pipeline
│   ├── train.py                    # Full training script
│   ├── evaluate.py                 # ROUGE + BERTScore evaluation
│   ├── compare_models.py           # Comparison: mT5 vs base vs Groq
│   └── error_analysis.py           # Failure case analysis
│
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI pipeline
│
├── supabase/                       # Database & Auth (Phase 8)
│   ├── migrations/                 # SQL schema for history
│   └── config.toml
│
├── pyproject.toml                  # Root uv config (dev tools)
├── .python-version                 # Python version pin
├── CLAUDE.md                       # This file
└── README.md                       # Public-facing project docs
```

---

## Tech Stack

### Backend
- **Runtime:** Python 3.11
- **Framework:** FastAPI + Pydantic v2
- **Model:** `google/mt5-small` fine-tuned on BillSum
- **Inference:** HuggingFace `transformers` pipeline
- **Package manager:** `uv` — always use `uv add`, never `pip install`
- **Linter/formatter:** `ruff` — replaces flake8, black, and isort

### Frontend (3D UI)
- **Framework:** Next.js 14 (App Router)
- **3D:** Three.js via React Three Fiber (`@react-three/fiber`)
- **Animations:** GSAP + `@react-three/drei`
- **Styling:** Tailwind CSS
- **Page transitions:** Framer Motion
- **Language:** TypeScript — no plain JS files in `/frontend`

### ML & Evaluation
- **Dataset:** BillSum (full 22K bills, via HuggingFace Datasets)
- **Training:** Kaggle Notebooks (P100 GPU, free)
- **Experiment tracking:** Weights & Biases (W&B)
- **Metrics:** ROUGE-1, ROUGE-2, ROUGE-L, BERTScore
- **Comparison models:** Fine-tuned mT5, base mT5 (no fine-tune), Groq Llama zero-shot

### Persistence & History (SaaS Layer - Phase 8)
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth (Email, Google, GitHub)
- **Backend Storage**: `summaries` table for user history
- **Frontend Integration**: Supabase client for session management

### Deployment
- **Backend:** Microsoft Azure Container Apps (Azure for Students — $100 credit)
- **3D Frontend:** Vercel (free tier)
- **Gradio UI:** HuggingFace Spaces (free, CPU tier)
- **Model weights:** HuggingFace Hub (free, under 50GB)
- **Database & Auth:** Supabase (free tier)
- **CI/CD:** GitHub Actions
- **Containers:** Docker

---

## Commands

### Backend (run from `/backend`)
```bash
# Install dependencies
uv sync

# Run dev server
uv run fastapi dev app/main.py

# Run linter
uv run ruff check .
uv run ruff format .

# Run with Docker
docker build -t bill-summarizer-backend .
docker run -p 8000:8000 bill-summarizer-backend
```

### Frontend (run from `/frontend`)
```bash
# Install dependencies
npm install

# Dev server
npm run dev

# Build
npm run build

# Type check
npm run type-check
```

### Training (run from `/training`)
```bash
# Full training run (run on Kaggle, not locally)
uv run python train.py

# Evaluate fine-tuned model
uv run python evaluate.py --model-path ./checkpoints/best

# Run model comparison table
uv run python compare_models.py

# Generate error analysis report
uv run python error_analysis.py
```

---

## Key Decisions & Conventions

### Package Management
Always use `uv`, never `pip` directly. Add new packages with:
```bash
uv add <package-name>
```
For dev-only tools:
```bash
uv add --dev <package-name>
```

### Code Style
- `ruff` handles all formatting and linting — don't configure separate black or isort
- Line length: 88 (ruff default)
- All backend code is typed — use Pydantic v2 models for all request/response schemas
- All frontend code is TypeScript — no `any` types without a comment explaining why

### API Design
- Single main endpoint: `POST /summarize`
- Request: `{ "text": str, "max_length": int = 128 }`
- Response: `{ "summary": str, "rouge_l": float, "bertscore": float, "latency_ms": int }`
- Always return latency in the response — it's used by the frontend metrics panel

### Model Loading
- Model loads once at startup in `services/model.py` — never reload per request
- Use `torch.no_grad()` for all inference
- If model path env var is not set, fall back to HuggingFace Hub model ID

### Environment Variables
```bash
# Backend
MODEL_PATH=./checkpoints/best       # Local path or HF Hub ID
HF_TOKEN=                           # HuggingFace token (for private models)
GROQ_API_KEY=                       # For comparison endpoint
WANDB_API_KEY=                      # For experiment tracking

# Frontend
NEXT_PUBLIC_API_URL=                # Azure backend URL
```
Never commit `.env` files. Always use `.env.example` with empty values.

---

## Evaluation Strategy

The comparison table (lives in `README.md` and generated by `compare_models.py`) must include:

| Model | ROUGE-1 | ROUGE-2 | ROUGE-L | BERTScore | Latency | Cost/1K |
|---|---|---|---|---|---|---|
| Fine-tuned mT5 (ours) | — | — | — | — | — | ~$0 |
| Base mT5 (no fine-tune) | — | — | — | — | — | ~$0 |
| Groq Llama zero-shot | — | — | — | — | — | ~$0 |

Fill in real numbers after training. Do not put placeholder values in the README.

### Error Analysis
`error_analysis.py` should output a markdown report of 10 failure cases showing:
- Input bill (truncated)
- Model output
- Reference summary
- Why it likely failed (too long, legal jargon, no clear structure, etc.)

This file gets linked from the README under an "Error Analysis" section.

---

## Deployment Notes

### Azure Container Apps (Backend)
- Use the `Dockerfile` in `/backend`
- Container listens on port `8000`
- Set all env vars in Azure Container Apps environment variables panel
- Do not hardcode any secrets anywhere

### HuggingFace Spaces (Gradio)
- Lives in `/gradio_app/app.py`
- Uses its own `requirements.txt` (not uv — HF Spaces doesn't support uv yet)
- Calls the Azure backend API — does not load the model itself
- Keep it simple: textarea in, summary out, metrics shown below

### Vercel (3D Frontend)
- Auto-deploys from `main` branch via GitHub integration
- Set `NEXT_PUBLIC_API_URL` in Vercel environment variables
- Build command: `npm run build`
- Output directory: `.next`

---

## GitHub Actions CI (`ci.yml`)

The CI pipeline runs on every push to `main` and every PR:

1. **Lint** — `ruff check .` on backend
2. **Type check** — `npm run type-check` on frontend
3. **Backend tests** — `uv run pytest` (add tests as you go)
4. **Docker build** — confirms the backend image builds successfully

Do not merge PRs that fail CI.

---

## W&B Experiment Tracking

All training runs must log to W&B:
- Training loss per step
- Validation ROUGE-L per epoch
- Hyperparameters (learning rate, batch size, epochs, max input/output length)
- Final BERTScore on test set

The W&B project name is `text-summarization-transformer`. Make the final run's dashboard public and link it in the README.

---

## What NOT to Do

- Do not use `pip install` — always `uv add`
- Do not write plain JavaScript in `/frontend` — TypeScript only
- Do not load the model inside a request handler — load once at startup
- Do not commit `.env` files
- Do not put placeholder metrics in the README — run the real evaluation first
- Do not use `any` types in TypeScript without a comment
- Do not deploy to Vercel manually — let GitHub Actions + Vercel integration handle it
- Do not use Gradio for the main 3D frontend — Gradio lives only in `/gradio_app`

---

## Current Status

- [ ] Project restructured into proper folder layout
- [ ] Backend FastAPI app written
- [ ] Training script updated for full BillSum dataset
- [ ] Retrained on full 22K bills (Kaggle)
- [ ] W&B experiment tracking integrated
- [ ] Evaluation script with ROUGE + BERTScore
- [ ] Model comparison table generated with real numbers
- [ ] Error analysis report written
- [ ] 3D Next.js frontend built
- [ ] Gradio app built and deployed to HF Spaces
- [ ] Backend deployed to Azure Container Apps
- [ ] Frontend deployed to Vercel
- [ ] GitHub Actions CI passing
- [ ] Docker image builds and runs cleanly
- [ ] README complete with screenshots, metrics, and live links

---

## PHASE 8 — Persistence & History (SaaS Roadmap)

- [ ] Supabase project initialized
- [ ] PostgreSQL schema created (`summaries` table)
- [ ] Auth integration (Google/Email login)
- [ ] Sidebar history UI component in Next.js
- [ ] Backend logic to save/fetch history per user
- [ ] Caching logic (don't re-summarize if already in history)