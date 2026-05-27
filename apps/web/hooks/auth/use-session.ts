"use client";

import { useAuth } from "../../providers/auth-provider";

// Thin wrapper around AuthContext.
// Components that only need to know if user is logged in
// should use this instead of importing useAuth directly.
export function useSession() {
  return useAuth();
}
