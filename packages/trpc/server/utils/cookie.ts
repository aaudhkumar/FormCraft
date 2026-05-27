import type { IncomingMessage, ServerResponse } from "http";

// ─── Constants ────────────────────────────────────────────────────────────────

export const SESSION_COOKIE_NAME = "sid";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

// ─── Cookie Options ───────────────────────────────────────────────────────────

function buildCookieString(
  name: string,
  value: string,
  options: {
    maxAge?: number;
    expires?: Date;
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "strict" | "lax" | "none";
    path?: string;
  },
): string {
  const parts: string[] = [`${name}=${value}`];

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${options.maxAge}`);
  }
  if (options.expires) {
    parts.push(`Expires=${options.expires.toUTCString()}`);
  }
  if (options.path) {
    parts.push(`Path=${options.path}`);
  }
  if (options.httpOnly) {
    parts.push("HttpOnly");
  }
  if (options.secure) {
    parts.push("Secure");
  }
  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }

  return parts.join("; ");
}

// ─── Set Session Cookie ───────────────────────────────────────────────────────

/**
 * Write the session cookie onto the response.
 *
 * @param res         Node HTTP ServerResponse
 * @param rawToken    The raw (unhashed) session token — goes in the cookie
 * @param rememberMe  true = 30 day persistent cookie | false = session cookie (24h TTL server-side)
 */
export function setSessionCookie(res: ServerResponse, rawToken: string, rememberMe: boolean): void {
  const cookieString = buildCookieString(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true, // JS cannot read — XSS protection
    secure: IS_PRODUCTION, // HTTPS only in production
    sameSite: IS_PRODUCTION ? "lax" : "lax", // lax = works cross-subdomain on navigation
    path: "/",
    ...(rememberMe && { maxAge: 60 * 60 * 24 * 30 }), // 30 days in seconds
  });

  const existing = res.getHeader("Set-Cookie");
  if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookieString]);
  } else if (typeof existing === "string") {
    res.setHeader("Set-Cookie", [existing, cookieString]);
  } else {
    res.setHeader("Set-Cookie", cookieString);
  }
}

// ─── Clear Session Cookie ─────────────────────────────────────────────────────

/**
 * Clear the session cookie by setting maxAge=0.
 * Always call this on signout, even if DB delete fails.
 */
export function clearSessionCookie(res: ServerResponse): void {
  const cookieString = buildCookieString(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  const existing = res.getHeader("Set-Cookie");
  if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookieString]);
  } else if (typeof existing === "string") {
    res.setHeader("Set-Cookie", [existing, cookieString]);
  } else {
    res.setHeader("Set-Cookie", cookieString);
  }
}

// ─── Get Session Token From Request ──────────────────────────────────────────

/**
 * Parse the raw session token from the incoming request cookie header.
 * Returns null if the cookie is absent.
 */
export function getSessionToken(req: IncomingMessage): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  const cookies = Object.fromEntries(
    cookieHeader.split(";").map((c) => {
      const [key, ...val] = c.trim().split("=");
      return [key?.trim(), val.join("=").trim()];
    }),
  );

  return cookies[SESSION_COOKIE_NAME] ?? null;
}
