import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { api, setUnauthorizedHandler } from "./api";
import { clearSession, getToken, getUser, saveSession, SessionUser } from "./storage";
import { unregisterStoredPushToken } from "./push";

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [token, saved] = await Promise.all([getToken(), getUser()]);
        if (token && saved) setUser(saved);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const endSession = useCallback(async () => {
    await clearSession();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const signOut = useCallback(async () => {
    await unregisterStoredPushToken();
    await endSession();
  }, [endSession]);

  useEffect(() => {
    setUnauthorizedHandler(() => { void endSession(); });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api<{ accessToken: string; user: SessionUser }>("/auth/sign-in", {
      method: "POST", body: JSON.stringify({ email: email.trim(), password }),
    });
    if (res.user.role === "CLIENT") throw new Error("The mobile app is for OpsFlow staff. Clients can use the web portal.");
    await saveSession(res.accessToken, res.user);
    setUser(res.user);
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, signOut }), [user, loading, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
