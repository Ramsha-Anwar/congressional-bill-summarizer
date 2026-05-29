# Vercel Frontend Deployment

Deploy the Next.js app from the `frontend` directory.

## Setup

1. Import the GitHub repository in Vercel.
2. Set the root directory to `frontend`.
3. Use the default build command `npm run build`.
4. Set these environment variables:

```text
NEXT_PUBLIC_API_URL=https://your-azure-container-app-url
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-browser-safe-anon-key
```

After deployment, add the Vercel URL to backend `FRONTEND_ORIGINS`.

## Verify

- Open the Vercel URL.
- Sign in through Supabase.
- Visit `/dashboard`.
- Confirm the API status reads online only when the backend model is loaded.
