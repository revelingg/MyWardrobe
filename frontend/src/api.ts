const API_URL = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000";
const TOKEN_KEY = "token";

export type Item = {
  id: number;
  name: string;
  category: string;
  color: string | null;
  brand: string | null;
  season: string | null;
  has_image: boolean;
  created_at: string;
};

export type ItemInput = {
  name: string;
  category: string;
  color?: string | null;
  brand?: string | null;
  season?: string | null;
};

export type ItemFilters = {
  category?: string;
  color?: string;
  season?: string;
  q?: string;
  limit?: number;
  offset?: number;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string) => localStorage.setItem(TOKEN_KEY, t);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function authHeaders(): Headers {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

function formatDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => `${(d.loc ?? []).slice(1).join(".")}: ${d.msg}`)
      .join("; ");
  }
  return "Request failed";
}





async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = authHeaders();
  new Headers(options.headers).forEach((v, k) => headers.set(k, v));

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = formatDetail(body.detail);
    } catch {
      /* body wasn't JSON */
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 401 && getToken()) {
      clearToken();
      window.dispatchEvent(new Event("auth:expired"));
    } 
  if (res.status === 204) return undefined as T;
  return res.json();
}

// ---------- auth ----------

export const register = (email: string, password: string) =>
  request<{ id: number; email: string }>("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

export async function login(email: string, password: string) {
  // The login route uses the OAuth2 form format: form-encoded, field named "username"
  const body = new URLSearchParams({ username: email, password });
  const data = await request<{ access_token: string }>("/auth/login", {
    method: "POST",
    body,
  });
  setToken(data.access_token);
}

export const me = () => request<{ id: number; email: string }>("/auth/me");

// ---------- items ----------

export function listItems(filters: ItemFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  return request<Item[]>(`/items?${params}`);
}

export const createItem = (input: ItemInput) =>
  request<Item>("/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const updateItem = (id: number, input: Partial<ItemInput>) =>
  request<Item>(`/items/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const deleteItem = (id: number) =>
  request<void>(`/items/${id}`, { method: "DELETE" });

export function uploadImage(id: number, file: File) {
  const form = new FormData();
  form.append("file", file);
  // no Content-Type header: the browser sets the multipart boundary itself
  return request<Item>(`/items/${id}/image`, { method: "PUT", body: form });
}

export async function fetchImageUrl(id: number): Promise<string> {
  const res = await fetch(`${API_URL}/items/${id}/image`, { headers: authHeaders() });
  if (!res.ok) throw new ApiError(res.status, "No image");
  return URL.createObjectURL(await res.blob());
}