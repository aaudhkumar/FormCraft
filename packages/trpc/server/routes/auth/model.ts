import { z } from "zod";

// ─── Sign Up ──────────────────────────────────────────────────────────────────
export const signupInput = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(120).trim(),
  email: z.string().email("Invalid email address").max(255).trim().toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password too long")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[0-9]/, "Must contain at least one number"),
});

export type SignupInput = z.infer<typeof signupInput>;

// ─── Sign In ──────────────────────────────────────────────────────────────────
export const signinInput = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(1, "Password is required"),
  rememberMe: z.boolean().default(false),
});

export type SigninInput = z.infer<typeof signinInput>;

// ─── Forgot Password ──────────────────────────────────────────────────────────
export const forgotPasswordInput = z.object({
  email: z.string().email().trim().toLowerCase(),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordInput>;

// ─── Reset Password ───────────────────────────────────────────────────────────
export const resetPasswordInput = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  confirmPassword: z.string(),
});

export type ResetPasswordInput = z.infer<typeof resetPasswordInput>;

// ─── Change Password ──────────────────────────────────────────────────────────
export const changePasswordInput = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
  confirmNewPassword: z.string(),
});

export type ChangePasswordInput = z.infer<typeof changePasswordInput>;

// ─── Verify Email ─────────────────────────────────────────────────────────────
export const verifyEmailInput = z.object({
  token: z.string().min(1, "Verification token is required"),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailInput>;

// ─── Shared Output ────────────────────────────────────────────────────────────
export const safeUser = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
  role: z.enum(["creator", "admin", "moderator"]),
  emailVerified: z.boolean(),
  isActive: z.boolean(),
  createdAt: z.date(),
});

export type SafeUser = z.infer<typeof safeUser>;

// ─── Route-specific schemas ───────────────────────────────────────────────────

// Used by revokeSession procedure
export const revokeSessionInput = z.object({
  sessionId: z.string().uuid("Invalid session ID"),
});

// Used by resendVerification (no input needed — uses ctx.user.id)
// but kept here for consistency if we ever add rate-limit token
export const resendVerificationInput = z.object({}).optional();
