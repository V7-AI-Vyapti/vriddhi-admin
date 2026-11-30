import { apiMessage } from "@/lib/api-message";

export const API_BASE = (
  process.env.NEXT_PUBLIC_VRIDHI_API_URL?.trim() || "https://vriddhi-backend.v7ai.org/"
).replace(/\/+$/, "");

const TOKEN_KEY = "vridhi_admin_access";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function readAccessToken(): string | null {
  const value = localStorage.getItem(TOKEN_KEY)?.trim();
  return value ? value : null;
}

export function saveAccessToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function apiUrl(path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function vulcanPath(key: string, id?: string, query?: string): string {
  const path = id ? `/api/v1/vulcan/${key}/${id}` : `/api/v1/vulcan/${key}`;
  return query ? `${path}?${query}` : path;
}

export async function clientApi<T>(path: string, init?: RequestInit): Promise<T> {
  const url = apiUrl(path);
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const token = readAccessToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, { ...init, headers, cache: "no-store" });
  } catch (cause) {
    if (cause instanceof DOMException && cause.name === "AbortError") throw cause;
    throw new ApiError(`Vridhi API is not reachable at ${API_BASE}.`, 0);
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !url.includes("/auth/login")) {
      clearAccessToken();
      window.dispatchEvent(new Event("vridhi-unauthorized"));
    }
    throw new ApiError(apiMessage(body, `Request failed (${response.status}).`), response.status);
  }
  return body as T;
}
