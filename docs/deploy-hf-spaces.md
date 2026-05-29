# Hugging Face Spaces Gradio Deployment

The Gradio app lives in `gradio_app/` and calls the FastAPI backend. It does
not load the mT5 model itself.

## Create the Space

1. Go to `https://huggingface.co/new-space`.
2. Choose Gradio as the SDK.
3. Set visibility to Public.
4. Upload:
   - `gradio_app/app.py`
   - `gradio_app/requirements.txt`

## Environment

Add this Space variable:

```text
NEXT_PUBLIC_API_URL=https://your-azure-container-app-url
```

## Verify

Paste a bill excerpt of at least 50 characters and submit. The Space should
show the generated summary and backend latency.
