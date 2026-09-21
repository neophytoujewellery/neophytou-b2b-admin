const BASE = process.env.BACKEND_API_URL || "http://localhost:5000";
const TOKEN = process.env.API_TOKEN || "";

/** Server-side only. Calls the backend control API with the shared token. */
export async function backend(path: string, init?: RequestInit) {
  return fetch(`${BASE}${path}`, {
    ...init,
    headers: { "x-api-token": TOKEN, "Content-Type": "application/json", ...(init?.headers || {}) },
    cache: "no-store",
  });
}