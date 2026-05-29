# Complete Claude Code Prompt Sequence
# text-summarization-transformer — Ramsha-Anwar

Copy and paste these prompts ONE BY ONE into Claude Code (`claude` command).
Do NOT paste the next prompt until the current one is done and working.
Each prompt has a ✅ checkbox — tick it off before moving on.

---

## HOW TO USE THIS FILE

1. Open your terminal
2. Navigate to your project: `cd text-summarization-transformer`
3. Start Claude Code: `claude`
4. Copy the prompt exactly as written (including all the detail)
5. Paste it into Claude Code and press Enter
6. Wait for it to finish
7. Run the verification commands listed after each prompt
8. Only move to the next prompt when verification passes

---
---

# PHASE 0 — PROJECT SETUP
*What this phase does: Creates the correct folder structure, config files, and installs all tools. Think of it like setting up your kitchen before cooking — everything in its right place.*

---

## PROMPT 0.1 — Read Context and Confirm Understanding
*Purpose: Makes sure Claude Code has full context before writing a single line of code.*

```
Before we start building anything, please do the following:

1. Read the CLAUDE.md file in this project root
2. Tell me in simple bullet points what this project does, what tech stack we are using, and what the folder structure should look like
3. List any questions you have before we begin
4. Do NOT write any code yet — just confirm you understand the project

I am learning as I build this, so please explain things simply as we go.
```

**After this prompt:** Claude should summarize the project back to you correctly. If anything is wrong, correct it before moving on.

✅ Done

---

## PROMPT 0.2 — Create Complete Folder Structure
*Purpose: Creates every folder and placeholder file the project needs. Like drawing the blueprint before building the house.*

```
Before writing any code, present a plan:
- List every folder and file you are about to create
- Explain in one sentence what each folder is for
- Wait for me to say "go ahead" before creating anything

Then when I say go ahead:

Create the complete folder structure for this project exactly as defined in CLAUDE.md. Specifically:

1. Create these folders:
   - backend/app/routes/
   - backend/app/services/
   - .github/workflows/
   - training/
   - gradio_app/
   - frontend/app/
   - frontend/components/
   - frontend/lib/

2. Create these empty placeholder files (just the file, no content yet):
   - backend/app/main.py
   - backend/app/schemas.py
   - backend/app/routes/summarize.py
   - backend/app/services/model.py
   - backend/Dockerfile
   - training/train.py
   - training/evaluate.py
   - training/compare_models.py
   - training/error_analysis.py
   - gradio_app/app.py
   - gradio_app/requirements.txt
   - frontend/components/Scene.tsx
   - frontend/components/SummaryPanel.tsx
   - frontend/components/MetricsChart.tsx
   - frontend/lib/api.ts
   - .github/workflows/ci.yml
   - .env.example

3. Add a one-line comment at the top of each file explaining what it will do

Explain each file simply — I am learning what each piece does.
```

**Verification:**
```bash
find . -type f | grep -v node_modules | grep -v .git | sort
```

✅ Done

---

## PROMPT 0.3 — Initialize uv and pyproject.toml (Backend)
*Purpose: Sets up uv as the package manager and installs all Python dependencies. uv is like npm but for Python, and much faster.*

```
Before writing any code, present a plan:
- What is pyproject.toml and why do we need it?
- What packages are we installing and what does each one do?
- Wait for me to say "go ahead"

Then when I say go ahead:

Set up the backend Python project using uv. Do the following:

1. In the /backend folder, create a pyproject.toml file with:
   - Project name: text-summarization-transformer-backend
   - Python version: 3.11
   - These dependencies:
     * fastapi
     * uvicorn[standard]
     * pydantic (v2)
     * transformers
     * torch
     * sentencepiece
     * rouge-score
     * bert-score
     * groq
     * wandb
     * python-dotenv
     * httpx
   - These dev dependencies:
     * ruff
     * pytest
     * pytest-asyncio
     * httpx

2. Create a .python-version file in /backend with content: 3.11

3. Run: uv sync

4. Create a ruff.toml in /backend with:
   - line-length = 88
   - Enable these rule sets: E, F, I (isort), UP (pyupgrade)

Explain what each package does in simple terms — like what job it has in our project.
```

**Verification:**
```bash
cd backend
uv run python --version
uv run ruff --version
```

✅ Done

---

## PROMPT 0.4 — Create .env.example
*Purpose: Documents every environment variable the project needs. Like a list of all the keys you'll need — without the actual key values.*

```
Before writing any code, present a plan:
- What is an .env file and why do we never commit it to GitHub?
- What is .env.example and why do we need it?

Then create the .env.example file in the project root with these variables:

# Backend
MODEL_PATH=./checkpoints/best
HF_TOKEN=
GROQ_API_KEY=
WANDB_API_KEY=
WANDB_PROJECT=text-summarization-transformer

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:8000

Add a helpful comment above each variable explaining what it is and where to get it.
Also add a note at the top saying "Copy this file to .env and fill in your values. Never commit .env to git."

Also make sure .env is in the .gitignore file. If .gitignore does not exist, create it with common Python and Node.js ignores.

Explain what each variable does in simple terms.
```

**Verification:**
```bash
cat .env.example
cat .gitignore | grep .env
```

✅ Done

---
---

# PHASE 1 — BACKEND (FastAPI)
*What this phase does: Builds the brain of the project — the API that receives bill text, runs it through the mT5 model, and returns the summary. Think of it as the engine under the hood.*

---

## PROMPT 1.1 — Pydantic Schemas
*Purpose: Defines the shape of data going in and out of the API. Like designing the form someone fills out before they can use the service.*

```
Before writing any code, present a plan:
- What are Pydantic schemas and why do we use them?
- What data comes IN to our API and what goes OUT?
- Wait for me to say "go ahead"

Then write backend/app/schemas.py using Pydantic v2 with:

1. SummarizeRequest:
   - text: str (the bill text, required, minimum 50 characters)
   - max_length: int (optional, default 128, between 50 and 512)
   - min_length: int (optional, default 30, between 10 and 100)

2. SummarizeResponse:
   - summary: str
   - rouge_l: float (rounded to 4 decimal places)
   - bertscore: float (rounded to 4 decimal places)
   - latency_ms: int
   - model_version: str (default "mt5-billsum-finetuned-v1")

3. HealthResponse:
   - status: str
   - model_loaded: bool
   - version: str

Add docstrings to each class explaining what it is in simple terms.
Use Pydantic v2 syntax (model_config, not class Config).
```

**Verification:**
```bash
cd backend
uv run python -c "from app.schemas import SummarizeRequest, SummarizeResponse; print('Schemas OK')"
```

✅ Done

---

## PROMPT 1.2 — Model Service
*Purpose: Handles loading the mT5 model and running inference. This is the actual AI part — loads the model once when the server starts, then uses it for every request.*

```
Before writing any code, present a plan:
- What is mT5 and what does "fine-tuned" mean in simple terms?
- Why do we load the model once at startup instead of per request?
- What is torch.no_grad() and why do we use it?
- Wait for me to say "go ahead"

Then write backend/app/services/model.py:

1. Create a ModelService class with:
   - __init__ method that sets model to None and tokenizer to None (not loaded yet)
   - load() method that:
     * Reads MODEL_PATH from environment variable
     * If MODEL_PATH is a local path that exists, loads from disk
     * If not, falls back to "google/mt5-small" from HuggingFace Hub
     * Loads both the model and tokenizer
     * Sets a self.model_loaded = True flag
     * Prints a clear message saying which model was loaded and from where
   - summarize(text, max_length, min_length) method that:
     * Records start time
     * Tokenizes input text (truncate to 512 tokens max)
     * Runs inference with torch.no_grad()
     * Decodes the output
     * Records end time, calculates latency in milliseconds
     * Returns the summary string and latency_ms
   - compute_rouge(prediction, reference) method that:
     * Uses rouge_score library
     * Returns rouge_l fmeasure as a float
   - compute_bertscore(prediction, reference) method:
     * Uses bert_score library with model_type="distilbert-base-uncased"
     * Returns the F1 score as a float

2. Create a single global instance: model_service = ModelService()

Add lots of comments explaining each step in simple terms.
Handle errors gracefully — if model fails to load, print a clear error message.
```

**Verification:**
```bash
cd backend
uv run python -c "from app.services.model import model_service; print('Model service OK')"
```

✅ Done

---

## PROMPT 1.3 — Summarize Route
*Purpose: Creates the API endpoint that the frontend will call. Like building the counter at a restaurant — it's where orders (requests) come in and food (responses) go out.*

```
Before writing any code, present a plan:
- What is an API route/endpoint?
- What HTTP methods are we using and why POST for summarization?
- What does CORS mean and why do we need it?
- Wait for me to say "go ahead"

Then write backend/app/routes/summarize.py:

1. POST /summarize endpoint that:
   - Accepts a SummarizeRequest body
   - Checks if model is loaded, returns 503 error if not
   - Calls model_service.summarize() with the request text
   - Computes ROUGE-L score (use a short reference if no reference provided — use first 2 sentences of input as pseudo-reference for now)
   - Computes BERTScore same way
   - Returns a SummarizeResponse
   - Logs each request: timestamp, input length, latency

2. GET /health endpoint that:
   - Returns HealthResponse with model_loaded status
   - Always returns 200 even if model is not loaded (so load balancers work)

Import from app.schemas and app.services.model.
Add error handling with try/except — never let the server crash on a bad request.
Return clear error messages that explain what went wrong.
```

**Verification:**
```bash
cd backend
uv run python -c "from app.routes.summarize import router; print('Route OK')"
```

✅ Done

---

## PROMPT 1.4 — FastAPI Main App
*Purpose: The entry point that wires everything together. Like the front door of the restaurant — it connects the kitchen (model), the counter (routes), and the dining room (frontend).*

```
Before writing any code, present a plan:
- What is the main.py in FastAPI?
- What is a lifespan function and why do we use it instead of @app.on_event?
- What origins should CORS allow?
- Wait for me to say "go ahead"

Then write backend/app/main.py:

1. Create the FastAPI app with:
   - Title: "Bill Summarizer API"
   - Description: "Fine-tuned mT5 model for summarizing US Congressional Bills"
   - Version: "1.0.0"

2. Add CORS middleware that allows:
   - http://localhost:3000 (Next.js dev)
   - http://localhost:7860 (Gradio dev)
   - The NEXT_PUBLIC_API_URL from environment variable
   - All methods and headers

3. Use the lifespan context manager to:
   - Load the model on startup (call model_service.load())
   - Print a startup message with the API URL and docs URL

4. Include the summarize router with prefix "/api/v1"

5. Add a root GET / route that returns a simple welcome message and links to /docs

Load environment variables from .env using python-dotenv at the top.
```

**Verification:**
```bash
cd backend
uv run fastapi dev app/main.py &
sleep 5
curl http://localhost:8000/health
# Should return JSON with status ok
kill %1
```

✅ Done

---

## PROMPT 1.5 — Backend Tests
*Purpose: Automated tests that check the API works correctly. Like a checklist a pilot runs before takeoff — catch problems before users do.*

```
Before writing any code, present a plan:
- What is pytest and why do we write tests?
- What is a test client in FastAPI testing?
- What scenarios are we testing?
- Wait for me to say "go ahead"

Then create backend/tests/test_api.py:

1. Set up a TestClient using FastAPI's test utilities
2. Write these tests:

   test_health_check:
   - GET /api/v1/health
   - Assert status code 200
   - Assert response has "status" field

   test_summarize_valid_input:
   - POST /api/v1/summarize
   - Send a sample bill text (at least 100 words — write a realistic fake bill intro)
   - Assert status code 200
   - Assert response has summary, rouge_l, bertscore, latency_ms fields
   - Assert summary is not empty string
   - Assert latency_ms is greater than 0

   test_summarize_text_too_short:
   - POST /api/v1/summarize with text that is less than 50 characters
   - Assert status code 422 (validation error)

   test_summarize_empty_text:
   - POST /api/v1/summarize with empty string
   - Assert status code 422

Also create backend/tests/__init__.py (empty file).

Add a conftest.py with a pytest fixture for the test client.
Add clear comments explaining what each test is checking and why.
```

**Verification:**
```bash
cd backend
uv run pytest tests/ -v
# All tests should pass
```

✅ Done

---

## PROMPT 1.6 — Backend Dockerfile
*Purpose: Packages the backend into a container so it runs identically everywhere. Like putting the whole kitchen into a box — same environment on your laptop, on Azure, anywhere.*

```
Before writing any code, present a plan:
- What is Docker and why do we need it?
- What is a multi-stage build and why is it better?
- What port will our container expose?
- Wait for me to say "go ahead"

Then write backend/Dockerfile:

Use a two-stage build:

Stage 1 (builder):
- Base image: python:3.11-slim
- Install uv
- Copy pyproject.toml and uv.lock
- Run uv sync --frozen --no-dev to install only production dependencies

Stage 2 (runtime):
- Base image: python:3.11-slim
- Copy installed packages from builder
- Copy the app code
- Set environment variables:
  * PYTHONUNBUFFERED=1
  * PYTHONDONTWRITEBYTECODE=1
- Expose port 8000
- Create a non-root user called "appuser" and switch to it (security best practice)
- CMD: run uvicorn app.main:app --host 0.0.0.0 --port 8000

Also create a .dockerignore file that excludes:
- .git
- __pycache__
- *.pyc
- .env
- checkpoints/
- node_modules
- tests/

Add comments in the Dockerfile explaining each step simply.
```

**Verification:**
```bash
cd backend
docker build -t bill-summarizer-backend .
docker run -p 8000:8000 --env-file ../.env bill-summarizer-backend &
sleep 10
curl http://localhost:8000/health
docker stop $(docker ps -q)
```

✅ Done

---
---

# PHASE 2 — TRAINING PIPELINE
*What this phase does: Scripts to train the model properly, evaluate it, compare it against other models, and analyse where it fails. Think of this as the science lab part of the project.*

---

## PROMPT 2.1 — Training Script
*Purpose: Trains the mT5 model on the full BillSum dataset with W&B tracking. This is the script you run on Kaggle.*

```
Before writing any code, present a plan:
- What is fine-tuning in simple terms?
- What is the BillSum dataset and what does it look like?
- What does W&B track and why is it useful?
- What hyperparameters are we using and what does each one control?
- Wait for me to say "go ahead"

Then write training/train.py:

1. Load BillSum dataset from HuggingFace:
   - Use datasets library
   - Load "billsum" dataset
   - Use the full train split (not a reduced version)
   - Print dataset size so we can see how much data we have

2. Initialize W&B run with:
   - Project: text-summarization-transformer
   - Config logging these hyperparameters:
     * model_name: google/mt5-small
     * learning_rate: 5e-4
     * batch_size: 8
     * num_epochs: 3
     * max_input_length: 512
     * max_target_length: 128

3. Tokenize the dataset:
   - Tokenizer: AutoTokenizer from google/mt5-small
   - Input: bill text (truncate to 512 tokens)
   - Target: bill summary (truncate to 128 tokens)
   - Add prefix "summarize: " to each input (this helps mT5)

4. Training setup using HuggingFace Seq2SeqTrainer:
   - Use Seq2SeqTrainingArguments with:
     * output_dir: ./checkpoints
     * num_train_epochs: 3
     * per_device_train_batch_size: 8
     * per_device_eval_batch_size: 8
     * warmup_steps: 500
     * weight_decay: 0.01
     * logging_dir: ./logs
     * logging_steps: 100
     * evaluation_strategy: epoch
     * save_strategy: epoch
     * load_best_model_at_end: True
     * metric_for_best_model: rouge_l
     * report_to: wandb
     * predict_with_generate: True
     * fp16: True (for GPU)

5. Define compute_metrics function that:
   - Computes ROUGE-1, ROUGE-2, ROUGE-L on validation set
   - Logs all metrics to W&B

6. Save the best model to ./checkpoints/best after training

7. Print a final summary: training time, best ROUGE-L score, where model is saved

Add very detailed comments explaining each step — I am learning what each thing does.
```

**Verification (read-only, do NOT run training locally):**
```bash
cd training
python -c "import ast; ast.parse(open('train.py').read()); print('train.py syntax OK')"
```

✅ Done

---

## PROMPT 2.2 — Evaluation Script
*Purpose: Measures how good the model is using ROUGE and BERTScore on the test set. Like marking an exam — gives you the actual scores.*

```
Before writing any code, present a plan:
- What is ROUGE score in simple terms? (explain like I'm 16)
- What is BERTScore and how is it different from ROUGE?
- What does the evaluation script output?
- Wait for me to say "go ahead"

Then write training/evaluate.py:

1. Accept command line arguments using argparse:
   - --model-path: path to fine-tuned model (default: ./checkpoints/best)
   - --split: which dataset split to evaluate on (default: test)
   - --num-samples: how many samples to evaluate (default: 500, use -1 for all)
   - --output-dir: where to save results (default: ./results)

2. Load BillSum test split

3. Run inference on each sample:
   - Generate summary with the fine-tuned model
   - Compare against the reference summary
   - Track progress with tqdm progress bar

4. Compute metrics for each sample:
   - ROUGE-1, ROUGE-2, ROUGE-L (using rouge_score)
   - BERTScore F1 (using bert_score)

5. Compute averages across all samples

6. Save results to ./results/eval_results.csv with columns:
   - input_length, prediction, reference, rouge1, rouge2, rougeL, bertscore, latency_ms

7. Print a final table to console showing average metrics

8. Save a summary JSON to ./results/metrics_summary.json

Add a progress bar with tqdm so I can see how far along evaluation is.
Add clear print statements explaining what is happening at each step.
```

**Verification:**
```bash
cd training
python -c "import ast; ast.parse(open('evaluate.py').read()); print('evaluate.py syntax OK')"
```

✅ Done

---

## PROMPT 2.3 — Model Comparison Script
*Purpose: Runs the same bills through three different models and produces the comparison table for the README. This is what makes the project stand out to hiring managers.*

```
Before writing any code, present a plan:
- Why do we compare against base mT5 and Groq Llama?
- What does "zero-shot" mean? (explain simply)
- What will the final comparison table look like?
- Wait for me to say "go ahead"

Then write training/compare_models.py:

Compare three models on 100 samples from BillSum test set:

Model 1 — Fine-tuned mT5 (ours):
- Load from ./checkpoints/best
- Generate summary normally

Model 2 — Base mT5 (no fine-tuning):
- Load google/mt5-small directly from HuggingFace
- Generate summary with same settings
- This shows how much fine-tuning actually helped

Model 3 — Groq Llama zero-shot:
- Use the Groq API (load GROQ_API_KEY from environment)
- Use model: llama3-8b-8192
- Prompt: "Summarize the following US Congressional bill in 2-3 sentences:\n\n{bill_text}"
- Record latency and note cost (Groq free tier = $0)

For each model compute:
- Average ROUGE-1, ROUGE-2, ROUGE-L
- Average BERTScore F1
- Average latency in milliseconds
- Estimated cost per 1000 requests

Output:
1. Print a formatted table to console
2. Save the table as ./results/comparison_table.md (markdown format, ready to paste into README)
3. Save raw numbers as ./results/comparison_results.csv

Add clear comments explaining why we are comparing these specific models.
Note in comments: this script should be run after training is complete.
```

**Verification:**
```bash
cd training
python -c "import ast; ast.parse(open('compare_models.py').read()); print('compare_models.py syntax OK')"
```

✅ Done

---

## PROMPT 2.4 — Error Analysis Script
*Purpose: Finds where the model fails and explains why. This is the most impressive part of the project for hiring managers — it shows you think like a real ML engineer.*

```
Before writing any code, present a plan:
- What is error analysis and why do senior ML engineers always do it?
- What kinds of failures do we expect from a summarization model?
- What does the output report look like?
- Wait for me to say "go ahead"

Then write training/error_analysis.py:

1. Load eval_results.csv from ./results/ (generated by evaluate.py)

2. Find failure cases — samples where rougeL score is in the bottom 10%

3. For each failure case, determine the likely failure reason:
   - "input_too_long": input was over 400 tokens
   - "legal_jargon": input contains legal terms (detect with a keyword list)
   - "no_clear_structure": input has no obvious summary-able structure
   - "repetitive_output": model repeated the same phrase multiple times
   - "truncated_output": model output ends mid-sentence

4. Select the 10 most interesting failure cases (varied failure types)

5. Generate a markdown report saved to ./results/error_analysis.md with:
   - Introduction explaining what error analysis is
   - For each of the 10 cases:
     * Case number and failure type label
     * Input bill text (first 300 characters + "...")
     * Model's summary output
     * Reference summary
     * ROUGE-L score
     * Simple explanation of WHY it likely failed (written in plain English)
   - Conclusion section: what patterns you noticed across failures

6. Also print a summary: how many failures of each type were found

The failure explanations should be written simply — imagine explaining to someone who doesn't know ML why the model got it wrong.
```

**Verification:**
```bash
cd training
python -c "import ast; ast.parse(open('error_analysis.py').read()); print('error_analysis.py syntax OK')"
```

✅ Done

---
---

# PHASE 3 — GRADIO APP (HuggingFace Spaces)
*What this phase does: A simple, clean UI hosted on HuggingFace Spaces. Functional and fast — this is what ML people will use to test your model.*

---

## PROMPT 3.1 — Gradio Interface
*Purpose: Builds the HuggingFace Spaces demo. Simple, clean, works — no fancy 3D here, just a textarea and a button that works reliably.*

```
Before writing any code, present a plan:
- What is Gradio and why is it perfect for HuggingFace Spaces?
- How does this Gradio app connect to our FastAPI backend?
- What does the interface look like?
- Wait for me to say "go ahead"

Then write gradio_app/app.py:

1. Build a Gradio interface that:
   - Has a large text input box labeled "Paste your Congressional bill text here"
   - Has a slider for max_length (50-512, default 128)
   - Has a "Summarize" button
   - Shows the summary in an output text box
   - Shows ROUGE-L score, BERTScore, and latency as separate small output boxes
   - Has a clear button to reset everything

2. The summarize function should:
   - Call our FastAPI backend at NEXT_PUBLIC_API_URL (from environment variable)
   - If env var not set, fall back to http://localhost:8000
   - POST to /api/v1/summarize
   - Handle errors gracefully — show user-friendly error messages

3. Add 3 example inputs at the bottom:
   - Use realistic Congressional bill language (write 3 different fake bill excerpts, each around 150 words)

4. Title: "📄 Congressional Bill Summarizer"
5. Description: "Fine-tuned mT5 model trained on 22K US Congressional bills. Paste any bill text to get an instant 2-3 sentence summary."

Then write gradio_app/requirements.txt with:
- gradio
- requests
- python-dotenv

Add comments explaining how to deploy this to HuggingFace Spaces.
```

**Verification:**
```bash
cd gradio_app
pip install -r requirements.txt
python -c "import gradio; import app; print('Gradio app OK')"
```

✅ Done

---
---

# PHASE 4 — 3D FRONTEND (Next.js + Three.js)
*What this phase does: The stunning 3D UI deployed on Vercel. This is the showstopper — the thing that makes hiring managers stop scrolling.*

---

## PROMPT 4.1 — Initialize Next.js Project
*Purpose: Sets up the Next.js project with all required packages. Like setting up a new React project but with all the 3D libraries ready to go.*

```
Before writing any code, present a plan:
- What is Next.js and why are we using it instead of plain React?
- What is React Three Fiber and why use it instead of raw Three.js?
- What is GSAP and what will it animate in our project?
- Wait for me to say "go ahead"

Then set up the Next.js frontend:

1. Run this command to create the Next.js app inside the /frontend folder:
   npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*"

2. Install these additional packages:
   npm install @react-three/fiber @react-three/drei three gsap framer-motion
   npm install --save-dev @types/three

3. Create a next.config.ts that:
   - Reads NEXT_PUBLIC_API_URL from environment
   - Adds transpilePackages for three

4. Create a .env.local file (NOT committed) with:
   NEXT_PUBLIC_API_URL=http://localhost:8000

5. Update tsconfig.json to set strict: true

6. Delete the default Next.js boilerplate content from app/page.tsx (just clear it, don't write new content yet)

Run npm run build at the end to confirm everything installs correctly.
```

**Verification:**
```bash
cd frontend
npm run build
# Should build with no errors
```

✅ Done

---

## PROMPT 4.2 — API Client
*Purpose: The function that talks to our FastAPI backend. Every time a user clicks Summarize, this function is called.*

```
Before writing any code, present a plan:
- What is an API client and why do we put it in a separate file?
- What happens if the API call fails — how do we handle that?
- Wait for me to say "go ahead"

Then write frontend/lib/api.ts:

1. Create a TypeScript interface: SummarizeRequest
   - text: string
   - max_length?: number
   - min_length?: number

2. Create a TypeScript interface: SummarizeResponse
   - summary: string
   - rouge_l: number
   - bertscore: number
   - latency_ms: number
   - model_version: string

3. Create an async function: summarizeBill(request: SummarizeRequest): Promise<SummarizeResponse>
   - Gets API URL from process.env.NEXT_PUBLIC_API_URL
   - Falls back to http://localhost:8000 if not set
   - POST to /api/v1/summarize with JSON body
   - Returns parsed SummarizeResponse
   - Throws a descriptive error if the request fails (include status code in error message)

4. Create an async function: checkHealth(): Promise<boolean>
   - GET /api/v1/health
   - Returns true if server is up, false if not
   - Never throws — just returns false on any error

Add JSDoc comments explaining each function and its parameters.
```

**Verification:**
```bash
cd frontend
npm run type-check
# Should pass with no type errors
```

✅ Done

---

## PROMPT 4.3 — 3D Background Scene
*Purpose: The Three.js particle scene that fills the background. Floating document particles, swirling animation on submit — this is the visual centrepiece.*

```
Before writing any code, present a plan:
- How does React Three Fiber work compared to raw Three.js?
- What will the scene look like at rest vs during summarization?
- What does the GSAP animation timeline do?
- Wait for me to say "go ahead"

Then write frontend/components/Scene.tsx:

This is a React Three Fiber scene. Follow the frontend-design skill for aesthetic choices.

The scene:
- Dark background: #080810
- 300 small floating sphere particles
- Each particle: radius 0.04, white color with 0.6 opacity
- Particles distributed in a sphere of radius 8 around origin
- Each particle floats slowly with a unique drift speed and direction
- Use useFrame hook for the floating animation

States the scene must handle (accept an "isLoading" prop):
- Idle (isLoading = false):
  * Particles drift slowly and randomly
  * Gentle rotation of the whole group

- Loading (isLoading = true):
  * Use GSAP to animate all particles converging toward center (0,0,0)
  * Duration: 1.2 seconds
  * Ease: power2.inOut
  * Add a pulsing glow effect at the center

- Complete (when isLoading goes back to false):
  * Use GSAP to scatter particles back out
  * Duration: 0.8 seconds
  * Ease: power2.out with stagger

Also add:
- Ambient light (intensity 0.5)
- Point light at (0,0,5) with intensity 1.0, color #4488ff

Use TypeScript properly — no any types.
Add comments explaining each Three.js concept simply for learning.
```

**Verification:**
```bash
cd frontend
npm run type-check
```

✅ Done

---

## PROMPT 4.4 — Summary Panel UI
*Purpose: The glassmorphism UI panel that sits over the 3D scene. This is where the user types text and sees the summary.*

```
Before writing any code, present a plan:
- What is glassmorphism and how do we achieve it with Tailwind?
- What states does this panel have (idle, loading, result)?
- How does Framer Motion animate between states?
- Wait for me to say "go ahead"

Then write frontend/components/SummaryPanel.tsx:

Follow the frontend-design skill strictly. This should look like a premium product.

The panel:
- Centered on screen, maximum width 680px
- Glassmorphism: backdrop-blur-xl, bg-white/5, border border-white/10, rounded-3xl
- Padding: generous (p-10)
- Font: use a distinctive display font from Google Fonts for the title, clean monospace for output

Content layout from top to bottom:
1. Title: "Bill Summarizer" with a small animated dot that pulses
2. Subtitle: "Powered by fine-tuned mT5 · Trained on 22K Congressional Bills"
3. Textarea:
   - Placeholder: "Paste your Congressional bill text here..."
   - Minimum 200px height, resizable
   - Dark styling matching the glassmorphism panel
   - Character counter showing current / 2000 max
4. Max length slider (50-512, default 128) with label
5. Summarize button:
   - Full width
   - On idle: deep blue/indigo gradient
   - On loading: animated shimmer/pulse
   - On error: red
   - Use Framer Motion for smooth state transitions
6. Results area (only visible after successful request):
   - Summary text with a typewriter reveal animation (animate letter by letter)
   - Three metric badges below: ROUGE-L, BERTScore, Latency

Props this component accepts:
- onSubmit(text: string, maxLength: number): void
- isLoading: boolean
- result: SummarizeResponse | null
- error: string | null

Use Framer Motion for all transitions between states.
Make it look like it belongs to a YC-backed startup, not a university project.
```

**Verification:**
```bash
cd frontend
npm run type-check
```

✅ Done

---

## PROMPT 4.5 — Metrics Chart Component
*Purpose: Animated visualization of ROUGE-L, BERTScore, and latency after a summary is generated.*

```
Before writing any code, present a plan:
- What do ROUGE-L and BERTScore actually mean visually — how do we show them?
- What animation plays when results appear?
- Wait for me to say "go ahead"

Then write frontend/components/MetricsChart.tsx:

Three animated metric cards that appear after a summary is generated.

Card 1 — ROUGE-L Score:
- Shows the score as a circular progress ring (SVG)
- Ring animates from 0 to the actual score (use GSAP or Framer Motion)
- Color: blue-to-cyan gradient
- Below the ring: "ROUGE-L" label and a one-line explanation: "Measures overlap with reference summary"

Card 2 — BERTScore:
- Same circular ring design
- Color: purple-to-pink gradient
- Label: "BERTScore" with explanation: "Semantic similarity using BERT embeddings"

Card 3 — Latency:
- Instead of a ring, shows the milliseconds as a large number
- Counts up from 0 to the actual value (animated counter)
- Color: green-to-emerald gradient
- Label: "Latency" with explanation: "Time to generate summary"

The three cards appear with a staggered entrance animation (each card fades in 100ms after the previous).

Props:
- rouge_l: number (0 to 1)
- bertscore: number (0 to 1)
- latency_ms: number

Style to match the SummaryPanel glassmorphism aesthetic exactly.
```

**Verification:**
```bash
cd frontend
npm run type-check
```

✅ Done

---

## PROMPT 4.6 — Main Page — Wire Everything Together
*Purpose: The actual page that users see. Puts the 3D scene in the background and the UI panel in front of it.*

```
Before writing any code, present a plan:
- How do we layer the 3D canvas behind the UI panel?
- How does state flow between Scene, SummaryPanel, and MetricsChart?
- What happens in sequence when a user clicks Summarize?
- Wait for me to say "go ahead"

Then write frontend/app/page.tsx:

1. The page structure:
   - Full screen container (w-screen h-screen overflow-hidden)
   - Background layer: Canvas from React Three Fiber, position absolute, fills screen, z-index 0
     * Renders <Scene isLoading={isLoading} />
   - Foreground layer: position relative, z-index 10, centered flex container
     * Renders <SummaryPanel ... />
     * Renders <MetricsChart ... /> below the panel when result is available

2. State management using useState:
   - isLoading: boolean
   - result: SummarizeResponse | null
   - error: string | null

3. handleSubmit function:
   - Sets isLoading to true (this triggers the particle animation)
   - Calls summarizeBill() from lib/api.ts
   - On success: sets result, clears error
   - On failure: sets error message, clears result
   - Always sets isLoading to false when done

4. Add a small health check on mount:
   - Call checkHealth() on component mount
   - If server is down, show a banner: "API server is offline — demo may not work"

5. Add metadata in layout.tsx:
   - Title: "Bill Summarizer — Fine-tuned mT5"
   - Description: "AI-powered Congressional bill summarizer"

Use "use client" directive since we need browser APIs.
Add Framer Motion page entrance animation — whole page fades in over 0.6 seconds on load.
```

**Verification:**
```bash
cd frontend
npm run build
npm run dev &
sleep 5
curl http://localhost:3000
# Should return HTML
kill %1
```

✅ Done

---
---

# PHASE 5 — CI/CD (GitHub Actions)
*What this phase does: Automates testing and quality checks every time you push code. Like having a robot assistant that checks your work before it goes live.*

---

## PROMPT 5.1 — GitHub Actions CI Pipeline
*Purpose: Runs linting, type checking, and tests automatically on every push. Hiring managers look at the green checkmarks on your commits.*

```
Before writing any code, present a plan:
- What is GitHub Actions and what triggers it?
- What jobs are we running and in what order?
- What does a green CI badge on a README mean to a hiring manager?
- Wait for me to say "go ahead"

Then write .github/workflows/ci.yml:

Create a CI pipeline with these jobs that run on every push to main and every pull request:

Job 1 — backend-lint:
- Runs on: ubuntu-latest
- Steps:
  * Checkout code
  * Install uv
  * Set up Python 3.11
  * Run: uv sync --dev (install all deps including dev)
  * Run: uv run ruff check backend/
  * Run: uv run ruff format --check backend/

Job 2 — backend-test:
- Runs on: ubuntu-latest
- Needs: backend-lint (only runs if lint passes)
- Steps:
  * Checkout code
  * Install uv
  * Set up Python 3.11
  * Run: uv sync --dev
  * Run: uv run pytest backend/tests/ -v --tb=short
  * Upload test results as artifact

Job 3 — frontend-typecheck:
- Runs on: ubuntu-latest
- Steps:
  * Checkout code
  * Setup Node.js 20
  * Run: npm ci (inside frontend/)
  * Run: npm run type-check
  * Run: npm run build

Job 4 — docker-build:
- Runs on: ubuntu-latest
- Needs: backend-test
- Steps:
  * Checkout code
  * Set up Docker Buildx
  * Build the backend Docker image (do NOT push, just build to verify)
  * Print success message

Add a clear comment at the top of the file explaining what each job does and why.
```

**Verification:**
```bash
cat .github/workflows/ci.yml
# Push to GitHub and check Actions tab for green checkmarks
```

✅ Done

---
---

# PHASE 6 — DEPLOYMENT
*What this phase does: Gets the project live on the internet with real URLs. This is what turns a local project into a real product.*

---

## PROMPT 6.1 — Azure Container Apps Deployment Instructions
*Purpose: Documents exactly how to deploy the backend to Azure using your student credits.*

```
Do not write any application code. Instead:

Write a detailed deployment guide as a markdown file at docs/deploy-azure.md

The guide should explain step by step (in simple language — I am learning):

1. Prerequisites:
   - Azure account activated with student credits ($100)
   - Docker installed
   - Azure CLI installed (az command)

2. Login and setup:
   - az login
   - Create a resource group
   - Create an Azure Container Registry (ACR) to store our Docker image

3. Build and push the Docker image:
   - Build: docker build -t bill-summarizer-backend ./backend
   - Tag for ACR: docker tag ...
   - Push to ACR: docker push ...

4. Deploy to Azure Container Apps:
   - Create a Container Apps environment
   - Deploy the container
   - Set environment variables (MODEL_PATH, HF_TOKEN, GROQ_API_KEY)
   - Get the public URL

5. Verify deployment:
   - curl the /health endpoint
   - Expected response

6. Updating the deployment (when you push new code):
   - Rebuild and repush the image
   - Update the Container App

Include the exact az CLI commands for each step.
Explain what each command does in simple terms.
Note which steps cost credits and approximately how much.
```

**Verification:**
```bash
cat docs/deploy-azure.md
```

✅ Done

---

## PROMPT 6.2 — HuggingFace Spaces Deployment Instructions
*Purpose: Documents how to get the Gradio app live on HuggingFace Spaces.*

```
Do not write any application code. Instead:

Write a deployment guide at docs/deploy-hf-spaces.md explaining:

1. What HuggingFace Spaces is and why it is perfect for ML demos

2. Creating the Space:
   - Go to huggingface.co/new-space
   - Choose Gradio as the SDK
   - Name it: bill-summarizer
   - Set to Public

3. Uploading the app:
   - The Space needs these files from our gradio_app/ folder:
     * app.py
     * requirements.txt
   - How to push using git (HF Spaces is a git repo)
   - The exact git commands

4. Setting environment variables in HF Spaces:
   - Go to Settings > Variables and secrets
   - Add NEXT_PUBLIC_API_URL pointing to your Azure backend URL

5. Checking it works:
   - Where to find the public URL (username.hf.co/spaces/bill-summarizer)
   - How to check the build logs if something goes wrong

6. The HF Spaces README header format (YAML frontmatter that HF requires):
   - Write the correct frontmatter for a Gradio space

Keep everything in plain language. Add screenshots descriptions (describe what the user should see at each step).
```

**Verification:**
```bash
cat docs/deploy-hf-spaces.md
```

✅ Done

---

## PROMPT 6.3 — Vercel Deployment Instructions
*Purpose: Documents how to deploy the Next.js 3D frontend to Vercel.*

```
Do not write any application code. Instead:

Write a deployment guide at docs/deploy-vercel.md explaining:

1. What Vercel is and why it is perfect for Next.js

2. First deployment:
   - Go to vercel.com, sign in with GitHub
   - Import the text-summarization-transformer repository
   - Set root directory to: frontend
   - Set build command: npm run build
   - Set output directory: .next

3. Setting environment variables in Vercel:
   - NEXT_PUBLIC_API_URL = your Azure backend URL (from Phase 6.1)
   - Where to add these in Vercel dashboard

4. After deployment:
   - Your frontend URL (project-name.vercel.app)
   - How to add this URL to the backend CORS allowed origins

5. Auto-deployments:
   - Every push to main automatically redeploys
   - How to check deployment status
   - How to rollback if something breaks

6. Custom domain (optional):
   - Using the free .tech domain from GitHub Student Pack

Keep it simple and step by step.
```

**Verification:**
```bash
cat docs/deploy-vercel.md
```

✅ Done

---
---

# PHASE 7 — README
*What this phase does: The public face of your project. The first thing every hiring manager sees. This README needs to be better than 99% of ML project READMEs.*

---

## PROMPT 7.1 — Write the Complete README
*Purpose: The showstopper README that makes hiring managers stop and read.*

```
Before writing anything, present a plan:
- What sections will the README have in order?
- What makes a great ML project README vs a mediocre one?
- Wait for me to say "go ahead"

Then write the complete README.md for the project root.

The README must include these sections in this order:

1. Hero Section:
   - Project title with emoji: "📄 Congressional Bill Summarizer"
   - One sentence description
   - Three badge links: [Live Demo] [HF Spaces] [W&B Dashboard]
   - A note to add a GIF/screenshot here (placeholder text)

2. What This Project Does:
   - 3-4 sentences in plain English — what problem it solves
   - Who would use this in the real world

3. Results — Model Comparison Table:
   (use placeholder dashes for numbers — to be filled after training)
   | Model | ROUGE-1 | ROUGE-2 | ROUGE-L | BERTScore | Latency | Cost/1K |
   | Fine-tuned mT5 (ours) | — | — | — | — | — | ~$0 |
   | Base mT5 (no fine-tune) | — | — | — | — | — | ~$0 |
   | Groq Llama 3 zero-shot | — | — | — | — | — | ~$0 |
   Add a note: "Our fine-tuned model outperforms the base model on ROUGE-L while matching GPT-class models at 0% of the API cost."

4. Architecture Diagram:
   - ASCII art diagram showing: User → Next.js Frontend → FastAPI Backend → mT5 Model
   - Also show: HF Spaces (Gradio) → FastAPI Backend → mT5 Model

5. Tech Stack:
   - Table format: Category | Tool | Why
   - Include every tool from CLAUDE.md

6. Project Structure:
   - The folder tree with one-line description of each folder

7. Local Development:
   - Prerequisites list
   - Step by step: clone, set up .env, run backend, run frontend
   - Keep commands copy-pasteable

8. Training Your Own Model:
   - Link to Kaggle (explain to run on Kaggle)
   - Steps to run train.py
   - Where the model gets saved

9. Evaluation:
   - How to run evaluate.py
   - How to run compare_models.py
   - Where results are saved

10. Error Analysis:
    - 3 example failure cases (write realistic examples)
    - A link to the full error_analysis.md

11. Deployment:
    - Links to the three deployment guides in docs/

12. W&B Dashboard:
    - Placeholder: [Add your W&B public run link here]
    - Screenshot description placeholder

13. Resume Line:
    - "Fine-tuned mT5 on 22K bills → FastAPI backend → 3D Next.js UI → deployed on Azure + Vercel + HF Spaces → Docker + GitHub Actions CI"

14. License: MIT

Write this in a confident, professional tone. No hedging language like "I tried to" or "This is my attempt at". Write it as a product, not a school project.
```

**Verification:**
```bash
cat README.md | wc -l
# Should be 150+ lines
```

✅ Done

---
---

# PHASE 8 — FINAL CHECKS
*What this phase does: Makes sure everything works together end-to-end before you call it done.*

---

## PROMPT 8.1 — Full Integration Check
*Purpose: Tests that frontend → backend → model works as one system.*

```
Before doing anything, present a plan:
- What is end-to-end testing?
- What are we checking in this integration test?
- Wait for me to say "go ahead"

Then do the following:

1. Start the backend server: cd backend && uv run fastapi dev app/main.py

2. In a new terminal, start the frontend: cd frontend && npm run dev

3. Write a simple integration test script at scripts/integration_test.py that:
   - Sends a POST request to http://localhost:8000/api/v1/summarize
   - Uses this sample bill text:
     "A bill to amend title 18, United States Code, to establish penalties for unauthorized access to protected computer systems and to provide for civil remedies in cases involving unauthorized access to such systems, and for other purposes. Be it enacted by the Senate and House of Representatives of the United States of America in Congress assembled, that this Act may be cited as the Computer Security Enhancement Act."
   - Prints the full response
   - Checks that all required fields are present
   - Checks that latency_ms is greater than 0
   - Checks that summary is a non-empty string
   - Prints PASS or FAIL clearly

4. Run the script:
   python scripts/integration_test.py

5. If anything fails, tell me exactly what the error is and fix it
```

**Verification:**
```bash
python scripts/integration_test.py
# Should print PASS
```

✅ Done

---

## PROMPT 8.2 — Final Ruff and Type Check Pass
*Purpose: Make sure all code is clean and properly typed before deployment.*

```
Run a complete code quality check across the entire project and fix any issues found.

Do the following in order:

1. Backend linting:
   cd backend
   uv run ruff check . --fix
   uv run ruff format .

2. Frontend type check:
   cd frontend
   npm run type-check

3. Frontend build:
   cd frontend
   npm run build

4. Backend tests:
   cd backend
   uv run pytest tests/ -v

For any errors found, fix them one by one and explain what was wrong and why the fix is correct.
Do not move to the next check until the current one is fully passing.

At the end, print a summary of:
- How many linting issues were found and fixed
- Whether all type checks pass
- Whether the frontend builds successfully
- Whether all backend tests pass
```

✅ Done

---

## PROMPT 8.3 — Git Commit Everything
*Purpose: Save all your work properly with good commit messages.*

```
Help me create a clean git history for this project.

Do the following:

1. Check what files are untracked or modified:
   git status

2. Make sure .gitignore is correct — verify these are NOT tracked:
   - .env
   - __pycache__/
   - node_modules/
   - checkpoints/
   - .next/

3. Create these commits in order (stage and commit each separately):

   Commit 1: "chore: initial project structure and config"
   - Include: CLAUDE.md, .gitignore, .env.example, pyproject.toml, .python-version

   Commit 2: "feat: FastAPI backend with mT5 inference"
   - Include: all files in backend/

   Commit 3: "feat: training and evaluation pipeline"
   - Include: all files in training/

   Commit 4: "feat: Gradio app for HuggingFace Spaces"
   - Include: all files in gradio_app/

   Commit 5: "feat: 3D Next.js frontend with Three.js and GSAP"
   - Include: all files in frontend/

   Commit 6: "ci: GitHub Actions pipeline"
   - Include: .github/workflows/ci.yml

   Commit 7: "docs: deployment guides and README"
   - Include: README.md, docs/

4. Show the final git log --oneline to confirm all commits

Good commit messages matter — hiring managers read them.
```

✅ Done

---
---

# YOU ARE DONE 🎉

## What You've Built

```
✅ FastAPI backend with mT5 inference
✅ Pydantic v2 schemas
✅ Model service with proper startup loading
✅ ROUGE + BERTScore evaluation
✅ Full training pipeline (run on Kaggle)
✅ Model comparison script (mT5 vs base vs Groq)
✅ Error analysis report
✅ Gradio app (HuggingFace Spaces)
✅ 3D Next.js frontend (Three.js + GSAP + Framer Motion)
✅ GitHub Actions CI
✅ Docker container for backend
✅ Azure deployment guide
✅ Vercel deployment guide
✅ HF Spaces deployment guide
✅ Professional README
✅ Clean git history
```

## Next Steps After Completing All Prompts

1. **Train the model on Kaggle** — upload train.py to a Kaggle notebook, run it, download checkpoints
2. **Fill in the comparison table** — run compare_models.py, paste real numbers into README
3. **Deploy backend to Azure** — follow docs/deploy-azure.md
4. **Deploy frontend to Vercel** — follow docs/deploy-vercel.md
5. **Deploy Gradio to HF Spaces** — follow docs/deploy-hf-spaces.md
6. **Make W&B dashboard public** — share the link in README
7. **Add a GIF** — record a Loom of the 3D UI in action, convert to GIF, add to README
8. **Update resume line** — use the exact line from README section 13

## Resume Line

> Fine-tuned mT5 on 22K Congressional bills → FastAPI backend → 3D Next.js UI (Three.js + GSAP) → deployed on Azure Container Apps + Vercel + HuggingFace Spaces → Docker + GitHub Actions CI

---

# PHASE 8 — PERSISTENCE & HISTORY (SaaS UPGRADE)
*Purpose: Upgrades the tool into a full SaaS platform by adding user accounts and a history of all past summaries.*

## PROMPT 8.1 — Supabase & Database Schema
```
1. Initialize a Supabase project and create a 'summaries' table:
   - id: uuid (primary key)
   - user_id: uuid (references auth.users)
   - bill_text: text
   - summary: text
   - metrics: jsonb (rouge_l, bertscore, latency_ms)
   - model_version: text
   - created_at: timestamptz (default now())

2. Set up Row Level Security (RLS) so users can only see their own history.
```

## PROMPT 8.2 — Sidebar History UI
```
1. Install @supabase/auth-helpers-nextjs @supabase/supabase-js
2. Create a HistorySidebar component:
   - Glassmorphism design matching the SummaryPanel
   - Lists past summaries with relative dates (e.g. "2 hours ago")
   - Clicking an item restores the summary to the main view
3. Add "Sign In with Google" button to the main UI.
```

## PROMPT 8.3 — Backend Integration
```
1. Update /summarize endpoint:
   - If a valid Supabase token is provided, save the result to the database.
   - Add a check: if this bill was already summarized by this user, return the cached version.
2. Create GET /api/v1/history endpoint to fetch user's past summaries.
```