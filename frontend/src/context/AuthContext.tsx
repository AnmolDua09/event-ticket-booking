import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, setAuthToken, setUnauthorizedHandler } from "../api/client";
import type { AuthResponse, User } from "../api/types";

interface AuthState {
  user: User | null;
  token: string | null;
}

interface AuthContextValue extends AuthState {
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const STORAGE_KEY = "auth";
const AuthContext = createContext<AuthContextValue | null>(null);

function loadStoredAuth(): AuthState {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as AuthState | null;
    if (stored?.token && stored.user) return stored;
  } catch {
    // corrupted storage: start signed out
  }
  return { user: null, token: null };
}

/** Holds the signed-in user, persists it to localStorage and keeps the API client's token in sync. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const initial = loadStoredAuth();
    setAuthToken(initial.token);
    return initial;
  });

  const save = useCallback((next: AuthState) => {
    setAuthToken(next.token);
    if (next.token) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
    setState(next);
  }, []);

  const signIn = useCallback((res: AuthResponse) => save({ user: res.user, token: res.token }), [save]);
  const logout = useCallback(() => save({ user: null, token: null }), [save]);

  useEffect(() => {
    setUnauthorizedHandler(logout); // an expired token signs the user out
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      isAdmin: state.user?.role === "admin",
      login: async (email, password) => signIn(await api.login({ email, password })),
      register: async (name, email, password) => signIn(await api.register({ name, email, password })),
      logout,
    }),
    [state, signIn, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
