import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { OpenApiMeta } from "trpc-to-openapi";
import type { createContext } from "./context";
import { checkRateLimit } from "./utils/rate-limit";
import { extractIp } from "./utils/ip";

// ─── tRPC Init ────────────────────────────────────────────────────────────────

const tRPCContext = initTRPC
  .meta<OpenApiMeta>()
  .context<typeof createContext>()
  .create({
    transformer: superjson,
    errorFormatter({ shape, error }) {
      return {
        ...shape,
        data: {
          ...shape.data,
          // Add zodError detail for input validation failures
          zodError:
            error.cause instanceof Error && error.cause.constructor.name === "ZodError"
              ? (error.cause as any).flatten()
              : null,
        },
      };
    },
  });

// ─── Router & Middleware Exports ──────────────────────────────────────────────

export const router = tRPCContext.router;
export const middleware = tRPCContext.middleware;

// ─── Logging Middleware ───────────────────────────────────────────────────────

const loggerMiddleware = middleware(async ({ path, type, next }) => {
  const start = Date.now();
  const result = await next();
  const durationMs = Date.now() - start;
  const status = result.ok ? "OK" : "ERR";
  console.log(`[tRPC] ${type.toUpperCase()} ${path} → ${status} (${durationMs}ms)`);
  return result;
});

export function rateLimit(limit: number, windowMs: number) {
  return middleware(async ({ ctx, path, next }) => {
    const ip = extractIp(ctx.req as any);
    if (!ip) return next();

    const result = await checkRateLimit(`${path}:${ip}`, limit, windowMs);
    if (!result.allowed) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Rate limit exceeded. Try again later.",
      });
    }

    return next();
  });
}

// ─── Auth Middleware ──────────────────────────────────────────────────────────

const isAuthed = middleware(({ ctx, next }) => {
  if (!ctx.user || !ctx.session) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You must be signed in to perform this action",
    });
  }
  return next({
    ctx: {
      ...ctx,
      // Narrow types — TypeScript now knows user & session are non-null
      user: ctx.user,
      session: ctx.session,
      rawToken: ctx.rawToken,
    },
  });
});

// ─── Admin Middleware ─────────────────────────────────────────────────────────

const isAdmin = isAuthed.unstable_pipe(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "You do not have permission to perform this action",
    });
  }
  return next({ ctx });
});

// ─── Procedure Exports ────────────────────────────────────────────────────────

/**
 * publicProcedure — no auth required.
 * Used for: public form fill, explore page, auth routes (signup/signin).
 */
export const publicProcedure = tRPCContext.procedure.use(loggerMiddleware);

/**
 * protectedProcedure — requires valid session.
 * Used for: all creator dashboard operations.
 * ctx.user and ctx.session are guaranteed non-null inside these procedures.
 */
export const protectedProcedure = tRPCContext.procedure.use(loggerMiddleware).use(isAuthed);

/**
 * adminProcedure — requires valid session AND admin role.
 * Used for: admin dashboard, user management, form suspension.
 */
export const adminProcedure = tRPCContext.procedure.use(loggerMiddleware).use(isAdmin);
