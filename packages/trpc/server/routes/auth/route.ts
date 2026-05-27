import { TRPCError } from "@trpc/server";
import { authService } from "@repo/services/auth";
import { router, publicProcedure, protectedProcedure, rateLimit } from "../../trpc";
import { setSessionCookie, clearSessionCookie, getSessionToken } from "../../utils/cookie";
import {
  signinInput,
  signupInput,
  forgotPasswordInput,
  resetPasswordInput,
  changePasswordInput,
  verifyEmailInput,
  revokeSessionInput,
  safeUser,
} from "./model";
import { z } from "../../schema";
import { extractIp } from "../../utils/ip";

// ─── Helper: extract client IP ────────────────────────────────────────────────

const authUserOutput = z.object({
  user: safeUser,
});

const nullableAuthUserOutput = z.object({
  user: safeUser.nullable(),
});

const messageOutput = z.object({
  message: z.string(),
});

const successOutput = z.object({
  success: z.literal(true),
});

const sessionsOutput = z.object({
  sessions: z.array(
    z.object({
      id: z.string().uuid(),
      isCurrent: z.boolean(),
      createdAt: z.date(),
      expiresAt: z.date(),
      ipAddress: z.string().nullable(),
      userAgent: z.string().nullable(),
    }),
  ),
});

// ─── Auth Router ──────────────────────────────────────────────────────────────

export const authRouter = router({
  // ── Sign Up ─────────────────────────────────────────────────────────────────
  signup: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/signup" } })
    .use(rateLimit(3, 60 * 60 * 1000))
    .input(signupInput)
    .output(authUserOutput)
    .mutation(async ({ input, ctx }) => {
      const { user, rawToken } = await authService.signup(input, {
        ipAddress: extractIp(ctx.req as any),
        userAgent: ctx.req.headers["user-agent"],
      });

      // Set cookie with raw token — never send the token in the response body
      setSessionCookie(ctx.res, rawToken, false);

      return { user };
    }),

  // ── Sign In ─────────────────────────────────────────────────────────────────
  signin: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/signin" } })
    .use(rateLimit(5, 15 * 60 * 1000))
    .input(signinInput)
    .output(authUserOutput)
    .mutation(async ({ input, ctx }) => {
      const { user, rawToken } = await authService.signin(input, {
        ipAddress: extractIp(ctx.req as any),
        userAgent: ctx.req.headers["user-agent"],
      });

      setSessionCookie(ctx.res, rawToken, input.rememberMe);

      return { user };
    }),

  // ── Sign Out ─────────────────────────────────────────────────────────────────
  signout: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/signout" } })
    .use(rateLimit(20, 60 * 60 * 1000))
    .output(successOutput)
    .mutation(async ({ ctx }) => {
      const rawToken = getSessionToken(ctx.req);

      // Delete DB session if token present — fail silently (cookie may already be invalid)
      if (rawToken) {
        await authService
          .signout(rawToken)
          .catch((err) => console.error("[auth.signout] DB delete failed:", err));
      }

      // Always clear the cookie regardless of DB result
      clearSessionCookie(ctx.res);

      return { success: true };
    }),

  // ── Get Session (used by frontend AuthProvider on mount) ────────────────────
  getSession: publicProcedure
    .meta({ openapi: { method: "GET", path: "/auth/session" } })
    .use(rateLimit(60, 60 * 1000))
    .output(nullableAuthUserOutput)
    .query(async ({ ctx }) => {
      if (!ctx.user) return { user: null };
      return { user: ctx.user };
    }),

  // ── Forgot Password ─────────────────────────────────────────────────────────
  forgotPassword: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/forgot-password" } })
    .use(rateLimit(5, 60 * 60 * 1000))
    .input(forgotPasswordInput)
    .output(messageOutput)
    .mutation(async ({ input }) => {
      await authService.forgotPassword(input);
      // Always return the same message — never reveal if email exists
      return {
        message: "If that email is registered, you will receive a reset link shortly.",
      };
    }),

  // ── Reset Password ───────────────────────────────────────────────────────────
  resetPassword: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/reset-password" } })
    .use(rateLimit(5, 60 * 60 * 1000))
    .input(resetPasswordInput)
    .output(messageOutput)
    .mutation(async ({ input, ctx }) => {
      await authService.resetPassword(input);

      // Clear any existing session cookie — all sessions are invalidated after reset
      clearSessionCookie(ctx.res);

      return { message: "Password reset successfully. Please sign in again." };
    }),

  // ── Change Password (authenticated) ─────────────────────────────────────────
  changePassword: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/auth/change-password" } })
    .input(changePasswordInput)
    .output(messageOutput)
    .mutation(async ({ input, ctx }) => {
      await authService.changePassword(ctx.user.id, ctx.session.id, input);
      return { message: "Password changed successfully." };
    }),

  // ── Verify Email ─────────────────────────────────────────────────────────────
  verifyEmail: publicProcedure
    .meta({ openapi: { method: "POST", path: "/auth/verify-email" } })
    .use(rateLimit(10, 60 * 60 * 1000))
    .input(verifyEmailInput)
    .output(messageOutput)
    .mutation(async ({ input }) => {
      await authService.verifyEmail(input);
      return { message: "Email verified successfully." };
    }),

  // ── Resend Verification Email ────────────────────────────────────────────────
  resendVerification: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/auth/resend-verification" } })
    .output(messageOutput)
    .mutation(async ({ ctx }) => {
      await authService.resendVerificationEmail(ctx.user.id);
      return { message: "Verification email sent." };
    }),

  // ── Get All Sessions (device management) ────────────────────────────────────
  getSessions: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/auth/sessions" } })
    .output(sessionsOutput)
    .query(async ({ ctx }) => {
      if (!ctx.rawToken) throw new TRPCError({ code: "UNAUTHORIZED" });

      const userSessions = await authService.getUserSessions(ctx.user.id, ctx.rawToken);
      return { sessions: userSessions };
    }),

  // ── Revoke Single Session ────────────────────────────────────────────────────
  revokeSession: protectedProcedure
    .meta({ openapi: { method: "DELETE", path: "/auth/sessions/{sessionId}" } })
    .input(revokeSessionInput)
    .output(successOutput)
    .mutation(async ({ input, ctx }) => {
      await authService.revokeSession(input.sessionId, ctx.user.id);
      return { success: true };
    }),

  // ── Revoke All Sessions (logout everywhere) ──────────────────────────────────
  revokeAllSessions: protectedProcedure
    .meta({ openapi: { method: "DELETE", path: "/auth/sessions" } })
    .output(successOutput)
    .mutation(async ({ ctx }) => {
      await authService.invalidateAllSessions(ctx.user.id);
      clearSessionCookie(ctx.res);
      return { success: true };
    }),

  // ── Get Me (alias for getSession, returns full user object) ─────────────────
  me: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/auth/me" } })
    .output(authUserOutput)
    .query(({ ctx }) => {
      return { user: ctx.user };
    }),
});

export type AuthRouter = typeof authRouter;
