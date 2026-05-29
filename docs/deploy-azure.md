# Azure Container Apps Deployment

This guide deploys the FastAPI backend container to Azure Container Apps.

## Prerequisites

- Azure account with an active subscription.
- Docker installed locally.
- Azure CLI installed and logged in with `az login`.
- A Hugging Face model ID or local model baked into the image. For this project,
  prefer `MODEL_PATH=RamshaAnwar/mt5-billsum-summarizer`.

## Commands

```bash
az login
az group create --name bill-summarizer-rg --location eastus
az acr create --resource-group bill-summarizer-rg --name billsummarizeracr --sku Basic
az acr login --name billsummarizeracr
docker build -t bill-summarizer-backend ./backend
docker tag bill-summarizer-backend billsummarizeracr.azurecr.io/bill-summarizer-backend:latest
docker push billsummarizeracr.azurecr.io/bill-summarizer-backend:latest
az containerapp env create --name bill-summarizer-env --resource-group bill-summarizer-rg --location eastus
az containerapp create \
  --name bill-summarizer-api \
  --resource-group bill-summarizer-rg \
  --environment bill-summarizer-env \
  --image billsummarizeracr.azurecr.io/bill-summarizer-backend:latest \
  --target-port 8000 \
  --ingress external \
  --env-vars MODEL_PATH=RamshaAnwar/mt5-billsum-summarizer FRONTEND_ORIGINS=https://your-vercel-app.vercel.app
```

Verify:

```bash
curl https://YOUR_CONTAINER_APP_URL/api/v1/health
```

Expected response:

```json
{"status":"ok","model_loaded":true,"version":"1.0.0"}
```
