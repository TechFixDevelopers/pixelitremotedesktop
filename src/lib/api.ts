/**
 * Pixel IT Connect — API Client
 *
 * All API calls go through this module.
 * Automatically attaches JWT Bearer token from localStorage.
 * Redirects to /login on 401 responses.
 */

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pixelit_token");
}

async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getToken();

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  // Redirect to login if unauthorized
  if (res.status === 401 && typeof window !== "undefined") {
    localStorage.removeItem("pixelit_token");
    localStorage.removeItem("pixelit_user");
    window.location.href = "/login";
    throw new Error("Sesión expirada");
  }

  return res;
}

// Convenience helpers
export const api = {
  get: (path: string) => apiFetch(path),
  post: (path: string, body?: any) =>
    apiFetch(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  put: (path: string, body?: any) =>
    apiFetch(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined }),
  delete: (path: string) => apiFetch(path, { method: "DELETE" }),
};
