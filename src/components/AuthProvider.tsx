"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  clearAccessToken,
  clientApi,
  readAccessToken,
  saveAccessToken,
} from "@/lib/client-api";

export type SessionUser = {
  id: string;
  email: string;
  displayName: string | null;
};

type AuthStatus = "loading" | "in" | "out";

type AuthContextValue = {
  status: AuthStatus;
  user: SessionUser | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    function onUnauthorized() {
      setUser(null);
      setStatus("out");
    }
    window.addEventListener("vridhi-unauthorized", onUnauthorized);
    return () => window.removeEventListener("vridhi-unauthorized", onUnauthorized);
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!readAccessToken()) {
      queueMicrotask(() => {
        if (!cancelled) setStatus("out");
      });
      return () => {
        cancelled = true;
      };
    }
    clientApi<{ data?: { id?: string; email?: string; display_name?: string | null } }>(
      "/api/v1/auth/me",
    )
      .then((body) => {
        if (cancelled) return;
        const user = toSessionUser(body.data);
        if (!user) {
          clearAccessToken();
          setUser(null);
          setStatus("out");
          return;
        }
        setUser(user);
        setStatus("in");
      })
      .catch(() => {
        if (cancelled) return;
        clearAccessToken();
        setUser(null);
        setStatus("out");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const body = await clientApi<{
      data?: {
        access_token?: string;
        user?: { id?: string; email?: string; display_name?: string | null };
      };
    }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    const token = body.data?.access_token;
    const user = toSessionUser(body.data?.user);
    if (!token || !user) {
      throw new ApiError("Login did not return an access token.", 502);
    }
    saveAccessToken(token);
    setUser(user);
    setStatus("in");
  }, []);

  const logout = useCallback(async () => {
    try {
      if (readAccessToken()) {
        await clientApi("/api/v1/auth/logout", { method: "POST" });
      }
    } finally {
      clearAccessToken();
      setUser(null);
      setStatus("out");
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, login, logout }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function toSessionUser(
  user: { id?: string; email?: string; display_name?: string | null } | undefined,
): SessionUser | null {
  if (!user?.email) return null;
  return {
    id: user.id ?? "",
    email: user.email,
    displayName: user.display_name ?? null,
  };
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
