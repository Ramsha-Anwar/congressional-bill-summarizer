/**
 * API Client — The bridge between the React frontend and FastAPI backend.
 *
 * Every time a user clicks "Summarize," the summarizeBill() function below
 * sends the bill text to the backend and returns the AI-generated summary
 * along with quality metrics (ROUGE-L, BERTScore, latency).
 *
 * Why a separate file?
 * - Keeps API logic out of React components (cleaner code)
 * - Easy to swap the backend URL for production vs development
 * - Single place to handle errors, retries, and auth tokens later
 */

// ---------------------------------------------------------------------------
// Types — these must exactly match backend/app/schemas.py
// ---------------------------------------------------------------------------

/** What we send TO the backend */
export interface SummarizeRequest {
  text: string;
  max_length?: number;
  min_length?: number;
}

/** What the backend sends BACK to us */
export interface SummarizeResponse {
  summary: string;
  rouge_l: number;
  bertscore: number;
  latency_ms: number;
  model_version: string;
}

// ---------------------------------------------------------------------------
// Helper — get the API base URL from environment variables
// ---------------------------------------------------------------------------

/**
 * In development: http://localhost:8000
 * In production:  https://your-azure-app.azurecontainerapps.io
 *
 * The value comes from frontend/.env.local (NEXT_PUBLIC_API_URL).
 * NEXT_PUBLIC_ prefix is required by Next.js to expose env vars to the browser.
 */
function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
}

// ---------------------------------------------------------------------------
// API Functions
// ---------------------------------------------------------------------------

/**
 * Send a bill to the backend and get an AI-generated summary.
 *
 * @param request - The bill text and optional length constraints
 * @returns The summary, quality metrics, and latency
 * @throws Error with a descriptive message if the request fails
 *
 * @example
 * const result = await summarizeBill({ text: "This bill establishes..." });
 * console.log(result.summary);    // "The bill creates penalties for..."
 * console.log(result.rouge_l);    // 0.42
 * console.log(result.latency_ms); // 891
 */
export async function summarizeBill(
  request: SummarizeRequest
): Promise<SummarizeResponse> {
  const url = `${getApiUrl()}/api/v1/summarize`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    // Extract error detail from FastAPI's standard error response format
    let detail = `Request failed with status ${response.status}`;
    try {
      const errorBody = await response.json();
      if (errorBody.detail) {
        detail = typeof errorBody.detail === "string"
          ? errorBody.detail
          : JSON.stringify(errorBody.detail);
      }
    } catch {
      // Response body wasn't JSON — use the generic message
    }
    throw new Error(detail);
  }

  return response.json();
}

/**
 * Check if the backend API server is running and healthy.
 *
 * This is called once when the page loads. If the server is down,
 * we show a warning banner so users know the demo might not work.
 *
 * @returns true if the server is up and the model is loaded, false otherwise
 *
 * Never throws — always returns false on any error so the UI doesn't crash.
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const url = `${getApiUrl()}/api/v1/health`;
    const response = await fetch(url, {
      // Short timeout — don't keep users waiting if server is down
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return false;

    const data = await response.json();
    return data.status === "ok" && data.model_loaded === true;
  } catch {
    // Network error, timeout, or server unreachable — all mean "not healthy"
    return false;
  }
}
