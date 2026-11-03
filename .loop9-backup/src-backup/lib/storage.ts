import * as SecureStore from "expo-secure-store";
export type Role = "ADMIN" | "MANAGER" | "STAFF" | "EXECUTIVE" | "CLIENT";
export interface SessionUser { id: string; name: string; email: string; role: Role; }
const TOKEN_KEY = "opsflow_token"; const USER_KEY = "opsflow_user";
export const getToken = () => SecureStore.getItemAsync(TOKEN_KEY);
export async function getUser(): Promise<SessionUser | null> { const raw = await SecureStore.getItemAsync(USER_KEY); if (!raw) return null; try { return JSON.parse(raw) as SessionUser; } catch { return null; } }
export async function saveSession(token: string, user: SessionUser) { await SecureStore.setItemAsync(TOKEN_KEY, token); await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)); }
export async function clearSession() { await SecureStore.deleteItemAsync(TOKEN_KEY); await SecureStore.deleteItemAsync(USER_KEY); }
