# Project Audit Report - text-summarization-transformer

Audit date: 2026-05-28  
Resolution update: 2026-05-29  
Auditor role: Senior developer / ML product engineer  
Workspace reviewed: `C:\Users\RAMSHA ANWAR\Desktop\text-summarization`

## 2026-05-29 Resolution Update

The highest-risk audit findings have been addressed in the workspace.

Resolved:

- Replaced placeholder GitHub Actions file with a real CI workflow.
- Added missing frontend `type-check` script.
- Fixed frontend lint errors; `npm run lint` now passes.
- Fixed TypeScript issues; `npm run type-check` now passes.
- Removed Google Fonts runtime build dependency; `npm run build` now passes.
- Fixed backend Ruff lint and format issues.
- Verified backend tests: 9 passed.
- Added `supabase/config.toml`.
- Added `supabase/migrations/202605290001_create_summaries.sql` with RLS.
- Added `frontend/.env.example`.
- Added Supabase env vars and `FRONTEND_ORIGINS` to `.env.example`.
- Updated frontend health check to require `model_loaded`.
- Updated backend CORS config to use `FRONTEND_ORIGINS`.
- Added backend `.dockerignore`.
- Added Azure, Vercel, and Hugging Face Spaces deployment docs.
- Rewrote README to reflect verified project status.

Current verified local checks:

```text
backend: ruff check .                         PASS
backend: ruff format --check .                PASS
backend: pytest tests -q                      PASS, 9 tests
frontend: npm run lint                        PASS
frontend: npm run type-check                  PASS
frontend: npm run build                       PASS
```

Not locally verified:

- Docker image build. Docker CLI is installed, but the Docker daemon is not
  running in this environment:
  `failed to connect to the docker API at npipe:////./pipe/docker_engine`.
  The GitHub Actions workflow now includes Docker build verification.

Remaining recommendations:

- Run CI on GitHub after pushing.
- Start Docker Desktop locally and run
  `docker build -t bill-summarizer-backend ./backend`.
- Decide whether live BERTScore should remain in the request path or move fully
  to offline evaluation.
- Regenerate canonical evaluation/error-analysis artifacts after the next model
  training run.

## Executive Summary

This project has a strong product idea and a meaningful amount of implementation already in place: a FastAPI backend, model inference service, training/evaluation scripts, a Next.js 3D frontend, Supabase auth/history code, Gradio UI, Dockerfile, and generated evaluation artifacts.

The repository is not yet production-grade. The current state is best described as a polished prototype with several production claims ahead of the verified engineering reality. The most important blockers are:

- CI is effectively missing: `.github/workflows/ci.yml` only contains a comment.
- Frontend lint currently fails with 27 errors.
- `npm run type-check` is documented but not defined.
- Frontend production build failed in this environment because `next/font` attempts to fetch Google fonts.
- Supabase persistence code exists, but the `supabase/` migrations/config directory described in `AGENTS.md` is missing.
- Deployment docs referenced by the prompt history/roadmap are missing.
- README contains inflated or inconsistent claims relative to the verified code.
- Backend live metrics are expensive and semantically misleading because BERTScore is computed per request against a pseudo-reference.

Overall readiness estimate:

| Area | Status | Readiness |
|---|---|---:|
| Backend API | Implemented but needs production hardening | 65% |
| ML training/evaluation | Useful scripts and artifacts, some inconsistency | 70% |
| Frontend app | Feature-rich but currently fails lint/type workflow | 50% |
| Auth/history | Partially implemented, schema missing | 45% |
| CI/CD | Not implemented | 10% |
| Deployment readiness | Dockerfile exists, guides/migrations missing | 35% |
| Documentation | Visually strong but overclaims | 55% |

Recommended next milestone: stabilize the project into a truthful, buildable MVP before adding new features.

## Scope and Methodology

I reviewed:

- Repository structure and expected architecture from `AGENTS.md`
- Backend FastAPI app, schemas, routes, services, Dockerfile, tests, `pyproject.toml`
- Training scripts and generated result artifacts
- Gradio app
- Frontend Next.js app, Supabase utilities, auth actions, dashboard, API client, package scripts
- CI workflow
- README and environment examples

I also ran lightweight verification commands where possible:

- `uv run ruff check .` from `backend/`
- `uv run pytest tests -q` from `backend/`
- `python -m pytest tests -q` from `backend/`
- `npm.cmd run lint` from `frontend/`
- `npm.cmd run type-check` from `frontend/`
- `npm.cmd run build` from `frontend/`

## Verification Results

### Backend verification

`uv` is not available on PATH in the current environment:

```text
uv : The term 'uv' is not recognized as the name of a cmdlet, function, script file, or operable program.
```

Fallback Python is version 3.14.3, while the project specifies Python 3.11. Running pytest directly failed because pytest is not installed in that Python environment:

```text
Python 3.14.3
C:\Python314\python.exe: No module named pytest
```

Conclusion: backend tests were not verified in this environment. The repo contains `backend/.venv`, but the active shell did not expose `uv`.

### Frontend lint

Command:

```bash
npm.cmd run lint
```

Result: failed with 35 total problems, including 27 errors and 8 warnings.

Representative errors:

- `react/no-unescaped-entities` in auth and landing pages
- `react-hooks/set-state-in-effect` in `frontend/app/dashboard/page.tsx`
- `react-hooks/immutability` because `loadHistory` is used before declaration
- `react-hooks/purity` from `Math.random()` during render in 3D components
- `prefer-const` in multiple landing sections
- unused imports in multiple files

### Frontend type check

Command:

```bash
npm.cmd run type-check
```

Result: failed because the script is missing.

```text
npm error Missing script: "type-check"
```

This conflicts with `AGENTS.md`, README expectations, and the intended CI workflow.

### Frontend build

Command:

```bash
npm.cmd run build
```

Result: failed because `next/font/google` attempted to fetch Google Fonts and the environment could not establish a network connection.

```text
next/font: error:
Failed to fetch `Geist` from Google Fonts.
Failed to fetch `Geist Mono` from Google Fonts.
```

This is an environment-sensitive failure, but it is still important for reproducible builds. CI/Vercel with network access may pass this specific step, but offline/local builds will remain fragile.

## Architecture Snapshot

Current architecture:

```text
Next.js frontend
  - Landing page
  - Auth pages
  - Dashboard summarization UI
  - Supabase client/server utilities
  - Calls FastAPI backend directly from browser

FastAPI backend
  - /api/v1/summarize
  - /api/v1/health
  - Loads mT5 once during lifespan startup
  - Generates summary
  - Computes ROUGE-L and BERTScore against pseudo-reference

Training pipeline
  - train.py: fine-tunes google/mt5-small on BillSum
  - evaluate.py: evaluates fine-tuned model
  - compare_models.py: compares fine-tuned mT5 and base mT5
  - error_analysis.py: creates failure report from eval CSV

Gradio app
  - Calls FastAPI backend
  - Does not load model itself

Persistence
  - Frontend server actions call Supabase summaries table
  - No local migrations/config found
  - Backend does not participate in persistence
```

## Critical Findings

### P0 - CI is not implemented

Evidence:

- `.github/workflows/ci.yml` contains only:

```text
# GitHub Actions CI pipeline - runs linting, tests, type checks, and Docker build on every push.
```

Impact:

- No automated linting, tests, type checks, or Docker build verification.
- README/project claims about CI are not supported.
- Hiring managers or collaborators checking GitHub Actions will see no meaningful pipeline.

Recommendation:

- Replace the file with a real GitHub Actions workflow.
- Include backend lint/test, frontend lint/type/build, and Docker build jobs.
- Make CI status part of the definition of done before deployment.

### P0 - Frontend is not lint-clean

Evidence:

- `npm.cmd run lint` failed with 27 errors.
- Key files affected:
  - `frontend/app/dashboard/page.tsx`
  - `frontend/components/Scene.tsx`
  - `frontend/components/landing/Scene3D.tsx`
  - `frontend/components/landing/MetricsSection.tsx`
  - `frontend/components/landing/ProblemSection.tsx`
  - `frontend/components/landing/SolutionSection.tsx`
  - auth pages

Impact:

- Current frontend would fail a properly configured CI pipeline.
- React Compiler/Next lint rules identify render-purity and hook-order problems.
- Some issues are not cosmetic: random values during render can create unstable visuals and hydration/runtime inconsistencies.

Recommendation:

- Move random 3D seed generation into `useMemo`, `useRef`, or deterministic seeded helpers.
- Declare callbacks before effects that use them and include correct dependencies.
- Escape user-facing apostrophes/quotes or use string constants.
- Remove unused imports and convert `let` to `const` where required.

### P0 - Type-check command is documented but missing

Evidence:

- `AGENTS.md` requires `npm run type-check`.
- `frontend/package.json` does not define `type-check`.
- Command fails with:

```text
npm error Missing script: "type-check"
```

Impact:

- TypeScript correctness is not enforced.
- CI instructions cannot work as written.
- Existing type issues are likely hidden. One visible example: `frontend/app/dashboard/page.tsx` creates a `SummarizeResponse` from history without the required `model_version` field.

Recommendation:

- Add:

```json
"type-check": "tsc --noEmit"
```

- Run it and fix all resulting TypeScript errors.

### P0 - Supabase schema/migrations are missing

Evidence:

- `AGENTS.md` describes:

```text
supabase/
  migrations/
  config.toml
```

- `Test-Path supabase` returned `False`.
- Frontend code expects a `summaries` table with columns:
  - `id`
  - `title`
  - `original_text`
  - `summary_text`
  - `processing_time_ms`
  - `confidence_score`
  - `created_at`
  - `user_id`

Impact:

- Auth/history is not reproducible from source.
- A fresh developer or deployment cannot create the required database safely.
- RLS policies are claimed but not encoded in the repository.

Recommendation:

- Add Supabase migrations for `summaries`.
- Add RLS policies for select/insert/update/delete scoped to `auth.uid() = user_id`.
- Add indexes on `user_id`, `created_at`, and optionally a hash of `original_text` for caching.
- Update `.env.example` with required Supabase public variables.

### P0 - README overclaims production readiness

Evidence:

- README says "production-ready AI application".
- README marks auth/history as complete.
- README says "high-performance FastAPI backend" and "zero-latency inference".
- Current verification shows frontend lint/type/build pipeline is not passing.
- `supabase/` migrations are missing.
- CI is missing.

Impact:

- The documentation creates trust risk. A reviewer will notice gaps quickly.
- Strong portfolio projects benefit from truthful, precise claims more than inflated phrasing.

Recommendation:

- Reframe as "end-to-end ML product prototype" until CI, deployment, and persistence are reproducible.
- Mark Auth/History as "frontend integration implemented; migrations pending" unless Supabase state is fully captured.
- Replace "zero-latency" with actual benchmark numbers.

## High Priority Findings

### P1 - Live API computes expensive BERTScore per request

Evidence:

- `backend/app/routes/summarize.py` computes BERTScore for every live request.
- `backend/app/services/model.py` imports and runs `bert_score.score()` inside `compute_bertscore`.
- BERTScore loads/uses `distilbert-base-uncased`.

Impact:

- This can dominate latency and memory usage.
- It makes the API harder to run on free/low-resource hosting.
- It contradicts the Gradio app note that metrics are evaluated offline.
- It presents a pseudo-reference score as a quality metric, which can mislead users.

Recommendation:

- Remove live BERTScore from production `/summarize`, or make it optional behind `include_metrics=false`.
- Return generation latency separately from metric latency if metrics remain.
- Use offline evaluation metrics in README and dashboard.
- For live confidence, consider a cheaper heuristic or omit "quality" language.

### P1 - Live ROUGE/BERTScore are semantically weak because reference is not a gold summary

Evidence:

- The API extracts the first two input sentences as a pseudo-reference.
- Response fields are named `rouge_l` and `bertscore` without making this limitation visible to API consumers.

Impact:

- A summary can be good while scoring poorly if the bill's key information appears later.
- A weak lead-copying summary can score high.
- The dashboard labels these as quality metrics, which overstates their meaning.

Recommendation:

- Rename live fields to `lead_rouge_l` / `lead_bertscore` if retained.
- Or return only offline benchmark metrics as static model metadata.
- Update UI copy to avoid implying ground-truth quality on arbitrary user input.

### P1 - Backend health check ignores model readiness in frontend

Evidence:

- Backend `/api/v1/health` returns `model_loaded`.
- Frontend `checkHealth()` returns `data.status === "ok"` and ignores `model_loaded`.

Impact:

- Dashboard can show "Online" even when model loading failed.
- Users may hit `/summarize` and get 503 despite green status.

Recommendation:

- Change frontend health logic to require both `status === "ok"` and `model_loaded === true`.
- Optionally show separate states: API reachable, model loading, model ready.

### P1 - Model loading swallows startup failure

Evidence:

- `ModelService.load()` catches all exceptions, prints an error, sets `model_loaded = False`, and does not re-raise.
- FastAPI still starts.

Impact:

- Containers can appear healthy while the core service is unavailable.
- Azure/production readiness checks may pass unless they inspect `model_loaded`.

Recommendation:

- In production, fail startup if the model cannot load.
- Use a config flag like `ALLOW_MODEL_LOAD_FAILURE=true` only for development/test mode.
- Log structured exceptions instead of only `print`.

### P1 - Backend CORS uses the wrong environment variable

Evidence:

- `backend/app/main.py` appends `NEXT_PUBLIC_API_URL` to `allowed_origins`.
- `NEXT_PUBLIC_API_URL` is the backend URL used by the frontend, not the frontend origin.

Impact:

- Production Vercel frontend origin may not be allowed.
- CORS config is semantically confusing.

Recommendation:

- Add backend env var `FRONTEND_ORIGINS`, comma-separated.
- Keep `NEXT_PUBLIC_API_URL` only in frontend.

### P1 - Deployment documentation is missing

Evidence:

- `docs/` does not exist.
- Prompt history references deployment guides, but no `docs/deploy-azure.md`, `docs/deploy-vercel.md`, or `docs/deploy-hf-spaces.md` are present.

Impact:

- Deployment is not reproducible.
- README roadmap/claims are weaker without operational docs.

Recommendation:

- Add the three deployment guides.
- Include exact env vars and CORS settings.
- Include a production readiness checklist.

### P1 - `.env.local` exists in the frontend workspace

Evidence:

- `frontend/.env.local` exists and contains Supabase public configuration.
- `.gitignore` does ignore `.env.local`, but this folder is not currently a Git repo, so tracked status cannot be verified.

Impact:

- The anon key is intended to be public in browser apps, but environment files should still not be distributed casually.
- A service role key would be severe if added later.

Recommendation:

- Keep `.env.local` untracked.
- Add `frontend/.env.example` with empty values.
- Never place Supabase service-role keys in frontend env.

## Medium Priority Findings

### P2 - Repository is not currently a Git repository

Evidence:

```text
fatal: not a git repository (or any of the parent directories): .git
```

Impact:

- Cannot verify tracked/untracked files.
- Cannot confirm `.env`, `.venv`, `__pycache__`, or generated artifacts are excluded from version control.
- Cannot produce a review diff or clean commit history.

Recommendation:

- Initialize Git or clone the actual GitHub repo.
- Run `git status --ignored`.
- Ensure generated artifacts and env files are not tracked.

### P2 - Generated artifacts are present in source tree

Evidence:

- `backend/__pycache__` files exist.
- `backend/text_summarization_transformer_backend.egg-info` exists.
- `backend/.venv` exists.
- `training/results/` and root `results/` contain generated CSV/JSON files.

Impact:

- If this directory is committed as-is, the repo will be noisy and heavy.
- Generated files make code review harder.
- `.venv` should never be part of source control.

Recommendation:

- Keep `.venv`, `__pycache__`, `.pytest_cache`, and egg-info out of Git.
- Decide whether `training/results/` is a documented artifact worth keeping. If yes, keep curated summaries only, not large raw CSVs.

### P2 - Frontend `allowJs` is enabled despite TypeScript-only convention

Evidence:

- `frontend/tsconfig.json` has `"allowJs": true`.
- `AGENTS.md` says no plain JS files in `/frontend`.

Impact:

- Allows JavaScript files to enter the frontend accidentally.
- Weakens the TypeScript-only standard.

Recommendation:

- Set `"allowJs": false` unless Next.js tooling requires otherwise.

### P2 - Dashboard constructs incomplete API response shape from history

Evidence:

- `SummarizeResponse` requires `model_version`.
- `handleSelectHistory()` sets result from a `SummaryRecord` without `model_version`.

Impact:

- Type checking should fail once `tsc --noEmit` is enabled.
- UI may behave inconsistently if components later rely on `model_version`.

Recommendation:

- Add `model_version` to the Supabase schema and `SummaryRecord`.
- Or split API result type from UI result type.

### P2 - Backend dependencies are too broad for the backend package

Evidence:

- `backend/pyproject.toml` includes training/demo dependencies such as `datasets`, `gradio`, `wandb`, and `groq`.

Impact:

- Larger Docker image.
- Slower install/build.
- Bigger attack surface.
- Backend runtime includes tools it does not need.

Recommendation:

- Move training dependencies to root/training config or optional dependency groups.
- Keep backend production dependencies minimal:
  - `fastapi`
  - `uvicorn`
  - `pydantic`
  - `transformers`
  - `torch`
  - `sentencepiece`
  - `rouge-score` if live ROUGE remains
  - `python-dotenv`

### P2 - Gradio app claims offline metrics while backend returns live pseudo-metrics

Evidence:

- Gradio response ignores `rouge_l` and `bertscore`, showing "See README (Evaluated Offline)".
- Backend still computes and returns these values per request.

Impact:

- Wasted backend compute.
- Inconsistent product behavior across interfaces.

Recommendation:

- Align the contract: either expose live pseudo-metrics everywhere with disclaimers, or remove live metric computation from backend.

### P2 - Compare script and README are not aligned with Groq comparison requirement

Evidence:

- `AGENTS.md` requires comparison table with Fine-tuned mT5, Base mT5, and Groq Llama zero-shot.
- `training/compare_models.py` code primarily loads fine-tuned mT5 and base mT5.
- `training/results/comparison_summary.json` contains a `groq` result, but the current script reviewed does not implement Groq inference.
- README table omits Groq.

Impact:

- Evaluation story is inconsistent.
- Generated artifacts may be stale or produced by a previous script version.

Recommendation:

- Either implement Groq in `compare_models.py` or remove Groq from the required evaluation story.
- Regenerate comparison artifacts from the current script.
- Update README from generated output.

### P2 - Evaluation results conflict across folders

Evidence:

- `training/results/metrics_summary.json` reports 50 samples with ROUGE-L 0.3416 and latency 50264 ms.
- `results/metrics_summary.json` reports 50 samples with ROUGE-L 0.3263 and latency 21465 ms.
- README reports 100-sample comparison values.

Impact:

- Reviewers cannot tell which numbers are canonical.
- Latency claims are hard to trust.

Recommendation:

- Pick one canonical results directory.
- Include run metadata: date, hardware, model path, sample count, script commit/hash.
- Link README to that artifact.

### P2 - Error analysis cannot show input previews with current evaluation CSV

Evidence:

- `evaluate.py` writes `input_length`, `prediction`, `reference`, metrics, and latency.
- `error_analysis.py` tries to read `input_text` but defaults to empty string if missing.

Impact:

- Error analysis report cannot satisfy the stated requirement to show input bill excerpts unless CSV includes input text.

Recommendation:

- Add `input_text` or a truncated `input_preview` column to evaluation output.
- Regenerate error analysis.

## Low Priority Findings

### P3 - Encoding corruption appears in many files

Evidence:

- Many comments/user-facing strings show mojibake such as `â€”`, `ðŸ`, `âœ`.

Impact:

- README and UI text look unprofessional in some environments.
- It suggests inconsistent file encoding or terminal encoding during generation.

Recommendation:

- Normalize files to UTF-8.
- Replace corrupted glyphs with clean ASCII or valid Unicode.
- Keep source files consistently encoded.

### P3 - Excessive comments reduce code signal

Evidence:

- Backend files contain very long explanatory comments.

Impact:

- Useful for learning, but production code becomes noisy.
- Important logic is harder to scan.

Recommendation:

- Keep high-value comments.
- Move educational explanations into docs.

### P3 - README technology versions conflict with AGENTS.md

Evidence:

- `AGENTS.md` says Next.js 14.
- `frontend/package.json` uses Next.js 16.2.6.
- README says Next.js 16.

Impact:

- Small but visible documentation inconsistency.

Recommendation:

- Update `AGENTS.md` and docs to match actual dependency versions, or pin frontend back to the intended version.

### P3 - Root README lacks complete local development/deployment detail

Evidence:

- README is visually appealing but relatively short.
- It does not include full architecture diagram, deployment guide links, W&B dashboard link, error analysis link, or exact troubleshooting notes.

Impact:

- Less useful to reviewers who want to reproduce the project.

Recommendation:

- Expand README with reproducible setup, truthful project status, canonical metrics, and links to generated reports.

## Backend Review

Strengths:

- Clean FastAPI structure with app, routes, services, schemas.
- Uses Pydantic v2.
- Model service is a singleton and loaded during lifespan startup.
- Uses `torch.no_grad()` for inference.
- Request validation has sensible min/max fields.
- Tests exist for health and basic summarize validation.
- Dockerfile uses multi-stage build and non-root user.

Concerns:

- Model load failure is swallowed.
- Live BERTScore is too expensive for production.
- Per-request metrics are pseudo-reference metrics, not true quality.
- CORS variable naming is wrong for production frontend origins.
- Test suite allows summarize to return either 200 or 503, which weakens confidence.
- No mocked model service test for deterministic summarize success.
- No tests for min/max length boundaries.
- No request timeout/concurrency protection.
- No rate limiting.
- No structured logging.
- No production config split.

Recommended backend fixes:

1. Add mocked unit tests for `/api/v1/summarize` that assert response shape and no model reload.
2. Change health semantics so readiness includes model state.
3. Remove live BERTScore or make it optional.
4. Add `FRONTEND_ORIGINS`.
5. Fail startup on model load failure in production.
6. Add `MODEL_PATH` default to the fine-tuned HF model, not base `google/mt5-small`, if the portfolio claim is fine-tuned inference.
7. Slim backend dependencies.

## Frontend Review

Strengths:

- Ambitious and polished product direction.
- Uses App Router.
- Dashboard has a real text input/output workflow.
- API client is separated into `lib/api.ts`.
- Supabase auth flows are implemented.
- History sidebar exists and fits the product roadmap.
- 3D/animation layer is differentiated for a portfolio project.

Concerns:

- Lint currently fails.
- Type checking script missing.
- Build is network-fragile due to Google font fetching.
- `checkHealth()` ignores `model_loaded`.
- Dashboard result type is incomplete when loading from history.
- Supabase schema is not in repo.
- `deleteAccount()` only signs out and redirects with "scheduled for deletion".
- UI copy has product claims ("Enterprise-grade", "compliance alerts", pricing references) beyond actual functionality.
- Landing page dominates first screen, while the core usable summarizer is behind dashboard/auth.

Recommended frontend fixes:

1. Add and enforce `type-check`.
2. Fix all ESLint errors.
3. Replace `next/font/google` with local fonts or a fallback strategy for reproducible builds.
4. Make health status reflect model readiness.
5. Add `model_version` to history records or use a separate UI type.
6. Add loading/error states for history actions.
7. Make marketing copy match the real feature set.

## ML and Evaluation Review

Strengths:

- Training script uses BillSum full train split with train/validation split.
- Uses W&B tracking.
- Uses ROUGE during validation.
- Evaluation script writes CSV and JSON.
- BERTScore is batched in evaluation, which is correct.
- Error analysis script is a good portfolio differentiator.

Concerns:

- Training script comments mention Colab while AGENTS.md says Kaggle.
- Training script instructions use `pip install` in Kaggle comments, while AGENTS says always use `uv`; this is acceptable for Kaggle/HF exceptions only if documented clearly.
- `compare_models.py` does not match Groq requirement despite artifacts having Groq results.
- Generated results conflict across directories.
- Evaluation CSV does not include input text, weakening error analysis.
- Latency numbers are very high for "real-time" claims.

Recommended ML fixes:

1. Make canonical evaluation artifacts explicit.
2. Include hardware/runtime metadata.
3. Add Groq comparison or remove Groq from project requirements.
4. Add input preview to evaluation CSV.
5. Add a model card or README section describing limitations.
6. Consider hierarchical summarization for long bills rather than 512-token truncation.

## Security and Privacy Review

Strengths:

- `.gitignore` includes `.env`, `.env.local`, `.venv`, `node_modules`, `.next`, checkpoints, and generated root `results/`.
- Backend does not hardcode secrets.
- Frontend uses Supabase anon key pattern, which is normal for browser apps.

Concerns:

- Cannot verify tracking because this folder is not a Git repo.
- `frontend/.env.local` exists locally.
- Supabase RLS policies are not committed.
- Backend has no auth verification for summarize/history.
- Frontend saves full original legal text to Supabase. That may be sensitive depending on users.
- No privacy notice or data retention behavior.

Recommended security fixes:

1. Add Supabase migrations with RLS.
2. Add privacy/data retention note.
3. Verify no env files are tracked in the actual GitHub repo.
4. Never add service-role keys to frontend.
5. If backend later writes history, validate Supabase JWTs server-side.

## Documentation Review

Strengths:

- README has a compelling narrative.
- `AGENTS.md` is detailed and useful.
- Prompt history shows the intended roadmap.

Concerns:

- README is shorter than the roadmap asks.
- README overclaims completion and production readiness.
- Deployment docs are missing.
- W&B link is missing.
- Error analysis link is missing.
- README says deployment target is Hugging Face Spaces for backend in roadmap, while `AGENTS.md` says Azure Container Apps.

Recommended docs fixes:

1. Create a truthful status matrix.
2. Add live/deployment links only when deployed.
3. Link canonical metrics and error analysis.
4. Document local setup for Windows, including PowerShell `npm.ps1` execution policy workaround or use of `npm.cmd`.
5. Add deployment guides under `docs/`.

## Prioritized Fix Plan

### Phase 1 - Make the repo verifiable

1. Add `frontend` type-check script.
2. Fix frontend lint errors.
3. Replace or localize Google fonts for reliable builds.
4. Implement real GitHub Actions CI.
5. Confirm backend tests through `uv` in Python 3.11.

Definition of done:

- `uv run ruff check .` passes in `backend/`
- `uv run pytest tests -q` passes in `backend/`
- `npm run lint` passes in `frontend/`
- `npm run type-check` passes in `frontend/`
- `npm run build` passes in `frontend/`
- GitHub Actions runs all of the above

### Phase 2 - Make persistence reproducible

1. Add `supabase/config.toml`.
2. Add migration for `summaries`.
3. Add RLS policies.
4. Add `frontend/.env.example`.
5. Update README setup instructions.

Definition of done:

- A new developer can create the database from source.
- Authenticated users can only access their own summaries.
- Dashboard history works against a fresh Supabase project.

### Phase 3 - Make backend production-safe

1. Replace live BERTScore with offline/static metrics or optional metrics.
2. Fix frontend health check to require model readiness.
3. Add production startup failure when model cannot load.
4. Rename CORS env var to `FRONTEND_ORIGINS`.
5. Slim backend dependencies.

Definition of done:

- `/api/v1/health` truthfully reports readiness.
- `/api/v1/summarize` has predictable latency.
- Backend image is smaller and deployable.

### Phase 4 - Make evaluation trustworthy

1. Regenerate metrics from one canonical script.
2. Include hardware and sample count metadata.
3. Align README table with generated artifacts.
4. Implement or remove Groq comparison.
5. Regenerate error analysis with input previews.

Definition of done:

- README numbers exactly match checked-in canonical artifacts.
- No conflicting metrics exist in multiple folders.

### Phase 5 - Make docs portfolio-ready

1. Rewrite README with truthful status.
2. Add deployment docs.
3. Add W&B/model card links when available.
4. Add screenshots/GIF only after verified local build.

Definition of done:

- A reviewer can run, evaluate, and understand the project from README alone.

## Suggested CI Workflow

The current `.github/workflows/ci.yml` should be replaced with a real workflow. At minimum:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: backend
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
      - run: uv sync --dev
      - run: uv run ruff check .
      - run: uv run ruff format --check .
      - run: uv run pytest tests -q

  frontend:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: frontend
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run build

  docker:
    runs-on: ubuntu-latest
    needs: [backend]
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v3
      - run: docker build -t bill-summarizer-backend ./backend
```

## Suggested Supabase Migration

The exact schema should match product needs, but this is a reasonable starting point:

```sql
create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  original_text text not null,
  summary_text text not null,
  processing_time_ms integer,
  confidence_score integer,
  model_version text,
  input_hash text,
  created_at timestamptz not null default now()
);

create index if not exists summaries_user_created_idx
  on public.summaries (user_id, created_at desc);

create unique index if not exists summaries_user_input_hash_idx
  on public.summaries (user_id, input_hash)
  where input_hash is not null;

alter table public.summaries enable row level security;

create policy "Users can read own summaries"
  on public.summaries for select
  using (auth.uid() = user_id);

create policy "Users can insert own summaries"
  on public.summaries for insert
  with check (auth.uid() = user_id);

create policy "Users can delete own summaries"
  on public.summaries for delete
  using (auth.uid() = user_id);
```

## Final Assessment

This project is worth continuing. The core idea is portfolio-worthy, and the existing work is much more than a toy script. The main issue is not lack of ambition; it is that the project currently mixes working code, generated artifacts, aspirational documentation, and partially implemented production features.

The fastest path to a strong senior-level portfolio result is:

1. Make the repo build and test cleanly.
2. Make all infrastructure reproducible from source.
3. Make documentation truthful and specific.
4. Move expensive/ambiguous metrics out of the live request path.
5. Present the model results with one canonical, reproducible benchmark.

Once those are done, the project can credibly be described as an end-to-end ML product rather than a prototype.
