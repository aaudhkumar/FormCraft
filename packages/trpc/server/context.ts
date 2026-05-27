import type { IncomingMessage, ServerResponse } from "http";
import { authService } from "@repo/services/auth";
import type { SafeUser } from "@repo/services/auth/model";
import type { Session } from "@repo/database/schema";
import { getSessionToken, setSessionCookie, clearSessionCookie } from "./utils/cookie";

// ─── Context Shape ────────────────────────────────────────────────────────────

export interface Context {
  req: IncomingMessage;
  res: ServerResponse;
  user: SafeUser | null;
  session: Session | null;
  /**
   * The raw token from the cookie — used by auth procedures
   * to set/clear the cookie and to detect rotation.
   * Never expose this to the client in API responses.
   */
  rawToken: string | null;
}

// ─── Context Builder ──────────────────────────────────────────────────────────

/**
 * Called on every request before any tRPC procedure runs.
 *
 * Flow:
 *  1. Extract raw session token from cookie
 *  2. Hash the token → query sessions JOIN users
 *  3. Check expiry, is_active, deleted_at
 *  4. Hydrate ctx.user / ctx.session
 *  5. If invalid → clear the stale cookie so browser doesn't keep sending it
 *
 * Rotation:
 *  Session token rotation (every 12h) happens here so it applies to
 *  every authenticated request transparently.
 */
export async function createContext({
  req,
  res,
}: {
  req: IncomingMessage;
  res: ServerResponse;
}): Promise<Context> {
  const rawToken = getSessionToken(req);

  if (!rawToken) {
    return { req, res, user: null, session: null, rawToken: null };
  }

  const result = await authService.validateSession(rawToken);

  if (!result) {
    // Session invalid or expired — clear the stale cookie
    clearSessionCookie(res);
    return { req, res, user: null, session: null, rawToken: null };
  }

  // ── Optional: sliding window token rotation ────────────────────────────────
  // If session was created or last used more than 12h ago, rotate the token proactively.
  const lastUsed = result.session.lastUsedAt ?? result.session.createdAt;
  const sessionAgeMs = Date.now() - lastUsed.getTime();
  if (sessionAgeMs > 12 * 60 * 60 * 1000) {
    const newRawToken = await authService.rotateSessionToken(result.session.id);
    const rememberMe = result.session.expiresAt.getTime() - Date.now() > 2 * 24 * 60 * 60 * 1000;
    setSessionCookie(res, newRawToken, rememberMe);
    return { req, res, user: result.user, session: result.session, rawToken: newRawToken };
  }

  return {
    req,
    res,
    user: result.user,
    session: result.session,
    rawToken,
  };
}
