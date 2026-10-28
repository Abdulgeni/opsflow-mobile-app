import { getToken } from "./storage";
const API_URL = process.env.EXPO_PUBLIC_API_URL;
export class ApiError extends Error { status: number; code?: string; constructor(message: string, status: number, code?: string) { super(message); this.status = status; this.code = code; } }
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) { onUnauthorized = fn; }
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const res = await fetch(`${API_URL}${path}`, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers ?? {}) } });
  if (res.status === 401 && token) onUnauthorized?.();
  const text = await res.text(); const body = text ? safeJson(text) : null;
  if (!res.ok) { const message = Array.isArray(body?.message) ? body.message.join(", ") : body?.message; throw new ApiError(message ?? `Request failed (${res.status})`, res.status, body?.code); }
  return body as T;
}
function safeJson(text: string): any { try { return JSON.parse(text); } catch { return null; } }
