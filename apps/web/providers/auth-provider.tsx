"use client";

import { createContext, useContext, type ReactNode } from "react";
import { trpc } from "trpc/create-client";
import type { SafeUser } from "@repo/trpc/server/routes/auth/model";

// ─── Context Shape ────────────────────────────────────────────────────────────

interface AuthContextValue {
  user: SafeUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
});

// ─── Provider ─────────────────────────────────────────────────────────────────

interface AuthProviderProps {
  children: ReactNode;
  // Server-side prefetched user passed as initialData to avoid
  // a loading flash on first render in the dashboard layout.
  initialUser?: SafeUser | null;
}

export function AuthProvider({ children, initialUser }: AuthProviderProps) {
  const { data, isLoading } = trpc.auth.getSession.useQuery(undefined, {
    // Seed TanStack Query cache with the SSR-fetched user.
    // Client will use this data immediately — no loading state on mount.
    initialData: initialUser !== undefined ? { user: initialUser } : undefined,
    // Re-check session every 5 minutes in the background
    refetchInterval: 5 * 60 * 1000,
    // Don't throw to an error boundary for auth failures
    retry: false,
  });

  const user = data?.user ?? null;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return ctx;
}
