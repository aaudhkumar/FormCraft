import { TRPCError } from "@trpc/server";
import * as argon2 from "argon2";
import * as crypto from "crypto";
import { db, and, eq, gt, isNull, ne } from "@repo/database/index";
import { sessions, users } from "@repo/database/schema";
import type { Session, User } from "@repo/database/schema";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  SafeUser,
  SigninInput,
  SignupInput,
  VerifyEmailInput,
} from "./model";
import { buildResetPasswordEmail, buildVerifyEmailTemplate, sendEmail } from "../email";
import { writeAuditLog } from "../audit";

// ─── Types ─────────────────────────────────────────────────────────────────────

export interface SessionMeta {
  ipAddress?: string;
  userAgent?: string;
}

export interface AuthResult {
  user: SafeUser;
  session: Session;
  rawToken: string; // raw token to put in cookie — NEVER stored in DB
}

// ─── AuthService ───────────────────────────────────────────────────────────────

export class AuthService {
  // ─────────────────────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Strip sensitive DB columns before returning user to caller.
   */
  private sanitizeUser(user: User): SafeUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl ?? null,
      role: user.role,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }

  /**
   * Hash a plaintext password with argon2id (OWASP recommended).
   */
  private async hashPassword(plaintext: string): Promise<string> {
    return argon2.hash(plaintext, {
      type: argon2.argon2id,
      memoryCost: 65536, // 64 MB
      timeCost: 3,
      parallelism: 4,
    });
  }

  /**
   * Verify a plaintext password against a stored argon2 hash.
   * Returns false instead of throwing — never expose internal errors.
   */
  private async verifyPassword(plaintext: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, plaintext);
    } catch {
      return false;
    }
  }

  /**
   * Generate a cryptographically secure random token (raw, for cookie/email).
   * This raw value is NEVER stored in the DB.
   */
  private generateRawToken(bytes = 32): string {
    return crypto.randomBytes(bytes).toString("hex");
  }

  /**
   * SHA-256 hash a raw token.
   * This hashed value is what gets stored in the DB.
   *
   * Flow:
   *   raw token  →  sent in cookie / email link
   *   hash(raw)  →  stored in DB
   *
   *   On verify: hash(incoming token) → compare against DB stored hash
   */
  private hashToken(rawToken: string): string {
    return crypto.createHash("sha256").update(rawToken).digest("hex");
  }

  /**
   * Calculate session expiry based on remember-me preference.
   */
  private getSessionExpiry(rememberMe: boolean): Date {
    const date = new Date();
    rememberMe
      ? date.setDate(date.getDate() + 30) // 30 days
      : date.setDate(date.getDate() + 1); // 24 hours
    return date;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // SIGN UP
  // ─────────────────────────────────────────────────────────────────────────────

  async signup(input: SignupInput, meta: SessionMeta): Promise<AuthResult> {
    // 1. Duplicate email check
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (existing) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "An account with this email already exists",
      });
    }

    // 2. Hash password
    const passwordHash = await this.hashPassword(input.password);

    // 3. Generate verification token
    //    rawToken  → emailed to user
    //    hashToken → stored in DB
    const rawVerificationToken = this.generateRawToken();
    const hashedVerificationToken = this.hashToken(rawVerificationToken);
    const verificationExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    // 4. Generate session token
    //    rawToken  → placed in cookie
    //    hashToken → stored in DB
    const rawSessionToken = this.generateRawToken();
    const hashedSessionToken = this.hashToken(rawSessionToken);

    // 5. Transactional: create user + session together
    const { newUser, newSession } = await db.transaction(async (tx) => {
      const [newUser] = await tx
        .insert(users)
        .values({
          name: input.name,
          email: input.email,
          passwordHash,
          role: "creator",
          emailVerified: false,
          isActive: true,
          verificationToken: hashedVerificationToken,
          verificationExpiresAt,
        })
        .returning();

      if (!newUser) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create user",
        });
      }

      const [newSession] = await tx
        .insert(sessions)
        .values({
          userId: newUser.id,
          token: hashedSessionToken, // ← hashed token in DB
          expiresAt: this.getSessionExpiry(false),
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        })
        .returning();

      if (!newSession) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to create session",
        });
      }

      await writeAuditLog(tx, {
        actorUserId: newUser.id,
        entityType: "user",
        entityId: newUser.id,
        action: "user.signup",
      });

      return { newUser, newSession };
    });

    // 6. Send verification email — non-blocking, never fail the signup
    this.sendVerificationEmail(newUser.email, rawVerificationToken).catch((err) =>
      console.error("[AuthService.signup] Verification email failed:", err),
    );

    return {
      user: this.sanitizeUser(newUser),
      session: newSession,
      rawToken: rawSessionToken, // ← raw token for cookie
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // SIGN IN
  // ─────────────────────────────────────────────────────────────────────────────

  async signin(input: SigninInput, meta: SessionMeta): Promise<AuthResult> {
    const INVALID_CREDENTIALS = new TRPCError({
      code: "UNAUTHORIZED",
      message: "Invalid email or password",
      // Identical message for "email not found" and "wrong password"
      // — prevents user enumeration attacks
    });

    // 1. Fetch user by email
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.email, input.email), isNull(users.deletedAt)))
      .limit(1);

    if (!user) throw INVALID_CREDENTIALS;

    // 2. Account status
    if (!user.isActive) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Your account has been suspended. Please contact support.",
      });
    }

    // 3. Password check
    if (!user.passwordHash) throw INVALID_CREDENTIALS;

    const valid = await this.verifyPassword(input.password, user.passwordHash);
    if (!valid) throw INVALID_CREDENTIALS;

    // 4. Generate session token — raw for cookie, hashed for DB
    const rawSessionToken = this.generateRawToken();
    const hashedSessionToken = this.hashToken(rawSessionToken);

    const [session] = await db
      .insert(sessions)
      .values({
        userId: user.id,
        token: hashedSessionToken, // ← hashed token in DB
        expiresAt: this.getSessionExpiry(input.rememberMe),
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      })
      .returning();

    if (!session) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create session",
      });
    }

    // Update lastLoginAt
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));

    return {
      user: this.sanitizeUser(user),
      session,
      rawToken: rawSessionToken, // ← raw token for cookie
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // SIGN OUT
  // ─────────────────────────────────────────────────────────────────────────────

  async signout(rawToken: string): Promise<void> {
    // Hash the incoming raw token → look up the DB row
    const hashedToken = this.hashToken(rawToken);
    await db.update(sessions).set({ isRevoked: true }).where(eq(sessions.token, hashedToken));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VALIDATE SESSION  (called on every authenticated request)
  // ─────────────────────────────────────────────────────────────────────────────

  async validateSession(rawToken: string): Promise<{ user: SafeUser; session: Session } | null> {
    // Step 1: Hash the incoming raw cookie token before DB lookup
    const hashedToken = this.hashToken(rawToken);
    const now = new Date();

    // Step 2: Join sessions + users in one query
    const [result] = await db
      .select()
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(
        and(
          eq(sessions.token, hashedToken), // ← compare hashed token
          eq(sessions.isRevoked, false), // ← check revocation status
          gt(sessions.expiresAt, now), // not expired
          isNull(users.deletedAt), // user not deleted
          eq(users.isActive, true), // user not suspended
        ),
      )
      .limit(1);

    if (!result) return null;

    // Update lastUsedAt for sliding-window rotation accuracy
    await db.update(sessions).set({ lastUsedAt: now }).where(eq(sessions.id, result.sessions.id));

    return {
      user: this.sanitizeUser(result.users),
      session: result.sessions,
    };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // GET CURRENT USER (for getSession tRPC procedure)
  // ─────────────────────────────────────────────────────────────────────────────

  async getSession(rawToken: string): Promise<{ user: SafeUser; session: Session } | null> {
    return this.validateSession(rawToken);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // ROTATE SESSION TOKEN  (sliding window, every 12h)
  // ─────────────────────────────────────────────────────────────────────────────

  async rotateSessionToken(sessionId: string): Promise<string> {
    const rawNewToken = this.generateRawToken();
    const hashedNewToken = this.hashToken(rawNewToken);

    await db
      .update(sessions)
      .set({ token: hashedNewToken }) // ← store hashed
      .where(eq(sessions.id, sessionId));

    return rawNewToken; // ← return raw for cookie
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // GET ALL USER SESSIONS  (device management page)
  // ─────────────────────────────────────────────────────────────────────────────

  async getUserSessions(userId: string, currentRawToken: string) {
    const hashedCurrentToken = this.hashToken(currentRawToken);

    const userSessions = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())));

    return userSessions.map((s) => ({
      id: s.id,
      isCurrent: s.token === hashedCurrentToken,
      createdAt: s.createdAt,
      expiresAt: s.expiresAt,
      ipAddress: s.ipAddress ?? null,
      userAgent: s.userAgent ?? null,
    }));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // REVOKE SINGLE SESSION
  // ─────────────────────────────────────────────────────────────────────────────

  async revokeSession(sessionId: string, userId: string): Promise<void> {
    // userId check prevents users from revoking other users' sessions
    const [revoked] = await db
      .update(sessions)
      .set({ isRevoked: true })
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
      .returning({ id: sessions.id });

    if (!revoked) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Session not found",
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // REVOKE ALL SESSIONS  (logout everywhere)
  // ─────────────────────────────────────────────────────────────────────────────

  async invalidateAllSessions(userId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // FORGOT PASSWORD
  // ─────────────────────────────────────────────────────────────────────────────

  async forgotPassword(input: ForgotPasswordInput): Promise<void> {
    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(and(eq(users.email, input.email), isNull(users.deletedAt)))
      .limit(1);

    // Always return silently — never reveal whether email is registered
    if (!user) return;

    const rawToken = this.generateRawToken();
    const hashedToken = this.hashToken(rawToken); // ← store hashed
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await db
      .update(users)
      .set({
        passwordResetToken: hashedToken,
        passwordResetExpiresAt: expiresAt,
      })
      .where(eq(users.id, user.id));

    this.sendPasswordResetEmail(user.email, rawToken).catch((err) =>
      console.error("[AuthService.forgotPassword] Email failed:", err),
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RESET PASSWORD
  // ─────────────────────────────────────────────────────────────────────────────

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    if (input.password !== input.confirmPassword) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Passwords do not match",
      });
    }

    // Hash incoming token first, then look up in DB
    const hashedToken = this.hashToken(input.token);

    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.passwordResetToken, hashedToken), // ← compare hashed
          gt(users.passwordResetExpiresAt, new Date()), // not expired
        ),
      )
      .limit(1);

    if (!user) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This reset link is invalid or has expired. Please request a new one.",
      });
    }

    const newPasswordHash = await this.hashPassword(input.password);

    await db.transaction(async (tx) => {
      // Update password, clear reset token
      await tx
        .update(users)
        .set({
          passwordHash: newPasswordHash,
          passwordResetToken: null,
          passwordResetExpiresAt: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      // Invalidate ALL sessions — password reset implies possible compromise
      await tx.delete(sessions).where(eq(sessions.userId, user.id));

      await writeAuditLog(tx, {
        actorUserId: user.id,
        entityType: "user",
        entityId: user.id,
        action: "user.reset_password",
      });
    });

    this.sendPasswordChangedEmail(user.email).catch((err) =>
      console.error("[AuthService.resetPassword] Notification email failed:", err),
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // CHANGE PASSWORD  (authenticated user)
  // ─────────────────────────────────────────────────────────────────────────────

  async changePassword(
    userId: string,
    sessionId: string,
    input: ChangePasswordInput,
  ): Promise<void> {
    if (input.newPassword !== input.confirmNewPassword) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Passwords do not match",
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user || !user.passwordHash) {
      throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
    }

    const valid = await this.verifyPassword(input.currentPassword, user.passwordHash);
    if (!valid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Current password is incorrect",
      });
    }

    const newPasswordHash = await this.hashPassword(input.newPassword);

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash: newPasswordHash, updatedAt: new Date() })
        .where(eq(users.id, userId));

      await tx
        .update(sessions)
        .set({ isRevoked: true })
        .where(and(eq(sessions.userId, userId), ne(sessions.id, sessionId)));

      await writeAuditLog(tx, {
        actorUserId: userId,
        entityType: "user",
        entityId: userId,
        action: "user.change_password",
      });
    });
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // VERIFY EMAIL
  // ─────────────────────────────────────────────────────────────────────────────

  async verifyEmail(input: VerifyEmailInput): Promise<void> {
    // Hash incoming token first, then look up in DB
    const hashedToken = this.hashToken(input.token);

    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.verificationToken, hashedToken), // ← compare hashed
          gt(users.verificationExpiresAt, new Date()), // not expired
        ),
      )
      .limit(1);

    if (!user) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "This verification link is invalid or has expired.",
      });
    }

    if (user.emailVerified) return; // idempotent — already verified

    await db
      .update(users)
      .set({
        emailVerified: true,
        verificationToken: null,
        verificationExpiresAt: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // RESEND VERIFICATION EMAIL
  // ─────────────────────────────────────────────────────────────────────────────

  async resendVerificationEmail(userId: string): Promise<void> {
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

    if (!user) throw new TRPCError({ code: "NOT_FOUND" });

    if (user.emailVerified) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Email is already verified",
      });
    }

    const rawToken = this.generateRawToken();
    const hashedToken = this.hashToken(rawToken); // ← store hashed
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await db
      .update(users)
      .set({
        verificationToken: hashedToken,
        verificationExpiresAt: expiresAt,
      })
      .where(eq(users.id, userId));

    await this.sendVerificationEmail(user.email, rawToken);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // EMAIL STUBS  (wire up Resend / Nodemailer here)
  // ─────────────────────────────────────────────────────────────────────────────

  private async sendVerificationEmail(email: string, rawToken: string): Promise<void> {
    const url = `${process.env.WEB_URL}/verify-email?token=${rawToken}`;
    const template = buildVerifyEmailTemplate();
    await sendEmail({
      to: email,
      subject: template.subject,
      text: `${template.body}\n\n${url}`,
    });
  }

  private async sendPasswordResetEmail(email: string, rawToken: string): Promise<void> {
    const url = `${process.env.WEB_URL}/reset-password?token=${rawToken}`;
    const template = buildResetPasswordEmail();
    await sendEmail({
      to: email,
      subject: template.subject,
      text: `${template.body}\n\n${url}`,
    });
  }

  private async sendPasswordChangedEmail(email: string): Promise<void> {
    await sendEmail({
      to: email,
      subject: "Password changed",
      text: "Your password was changed successfully. If you did not perform this action, contact support.",
    });
  }
}

// ─── Singleton ────────────────────────────────────────────────────────────────
export const authService = new AuthService();
