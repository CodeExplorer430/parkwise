const API_BASE = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
    ...init,
  });

  const text = await response.text();
  let parsed: Record<string, unknown> = {};
  if (text.trim() !== "") {
    try {
      parsed = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new ApiError(
        `Unexpected response from backend (${response.status}). Ensure PHP API server is running.`,
        response.status,
        "INVALID_RESPONSE"
      );
    }
  }

  if (!response.ok) {
    throw new ApiError(
      String(parsed.error || `Request failed with status ${response.status}`),
      response.status,
      String(parsed.code || "API_ERROR")
    );
  }

  return parsed as T;
}
