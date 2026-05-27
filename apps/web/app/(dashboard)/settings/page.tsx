"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  KeyRound,
  LogOut,
  Mail,
  MailOpen,
  Shield,
  User,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Monitor,
  Smartphone,
  Globe,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { trpc } from "trpc/create-client";
import { useSession } from "~/hooks/auth/use-session";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Separator } from "~/components/ui/separator";
import { Skeleton } from "~/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(name?: string | null, email?: string | null): string {
  if (name) {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
  return (email?.[0] ?? "U").toUpperCase();
}

function getRoleBadgeVariant(role: string) {
  if (role === "admin") return "default" as const;
  return "secondary" as const;
}

function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

function parseUserAgent(ua?: string | null): { icon: React.ReactNode; label: string } {
  if (!ua) return { icon: <Globe className="size-4" />, label: "Unknown device" };
  const lower = ua.toLowerCase();
  if (lower.includes("mobile") || lower.includes("android") || lower.includes("iphone")) {
    return { icon: <Smartphone className="size-4" />, label: "Mobile" };
  }
  return { icon: <Monitor className="size-4" />, label: "Desktop" };
}

// ─── Change Password Dialog ───────────────────────────────────────────────────

function ChangePasswordDialog() {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const utils = trpc.useUtils();
  const changePassword = trpc.auth.changePassword.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setOpen(false);
      resetForm();
      utils.auth.getSession.invalidate();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  function resetForm() {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmNewPassword("");
    setShowCurrentPassword(false);
    setShowNewPassword(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("Passwords do not match");
      return;
    }
    changePassword.mutate({ currentPassword, newPassword, confirmNewPassword });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (!v) resetForm();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <KeyRound className="size-4" />
          Change password
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            Enter your current password and choose a new one. All other sessions will be signed out.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Current Password */}
          <div className="space-y-2">
            <label htmlFor="settings-current-password" className="text-sm font-medium">
              Current password
            </label>
            <div className="relative">
              <input
                id="settings-current-password"
                type={showCurrentPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring pr-10"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showCurrentPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div className="space-y-2">
            <label htmlFor="settings-new-password" className="text-sm font-medium">
              New password
            </label>
            <div className="relative">
              <input
                id="settings-new-password"
                type={showNewPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="new-password"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring pr-10"
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {newPassword.length > 0 && newPassword.length < 8 && (
              <p className="text-xs text-destructive">Must be at least 8 characters</p>
            )}
          </div>

          {/* Confirm New Password */}
          <div className="space-y-2">
            <label htmlFor="settings-confirm-password" className="text-sm font-medium">
              Confirm new password
            </label>
            <input
              id="settings-confirm-password"
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              placeholder="Repeat new password"
            />
            {confirmNewPassword.length > 0 && newPassword !== confirmNewPassword && (
              <p className="text-xs text-destructive">Passwords do not match</p>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending && <Loader2 className="size-4 animate-spin" />}
              Update password
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ─── Forgot Password Button ──────────────────────────────────────────────────

function ForgotPasswordButton({ email }: { email: string }) {
  const forgotPassword = trpc.auth.forgotPassword.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  return (
    <Button
      variant="outline"
      className="gap-2"
      disabled={forgotPassword.isPending}
      onClick={() => forgotPassword.mutate({ email })}
    >
      {forgotPassword.isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <MailOpen className="size-4" />
      )}
      Send reset link
    </Button>
  );
}

// ─── Verify Email Button ──────────────────────────────────────────────────────

function VerifyEmailButton({ emailVerified }: { emailVerified: boolean }) {
  const resendVerification = trpc.auth.resendVerification.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "Verification email sent.");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to send verification email.");
    },
  });

  if (emailVerified) {
    return (
      <Button
        variant="outline"
        className="gap-2 border-green-500/30 text-green-600 dark:text-green-400 bg-green-50/50 dark:bg-green-500/10 hover:bg-green-50/50 dark:hover:bg-green-500/10 cursor-default"
        disabled
      >
        <CheckCircle2 className="size-4 text-green-600 dark:text-green-400" />
        Verified
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      className="gap-2"
      disabled={resendVerification.isPending}
      onClick={() => resendVerification.mutate()}
    >
      {resendVerification.isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Mail className="size-4" />
      )}
      Verify email
    </Button>
  );
}

// ─── Sign Out Confirmation Dialog ─────────────────────────────────────────────

function SignOutDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const utils = trpc.useUtils();

  const signout = trpc.auth.signout.useMutation({
    onSuccess: () => {
      utils.auth.getSession.invalidate();
      toast.success("Signed out successfully");
      router.replace("/login");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" className="gap-2">
          <LogOut className="size-4" />
          Sign out
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Sign out?</DialogTitle>
          <DialogDescription>
            You will be redirected to the login page. Any unsaved progress will be lost.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={signout.isPending}
            onClick={() => signout.mutate()}
          >
            {signout.isPending && <Loader2 className="size-4 animate-spin" />}
            Sign out
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Active Sessions Card ─────────────────────────────────────────────────────

function ActiveSessionsCard() {
  const sessionsQuery = trpc.auth.getSessions.useQuery();
  const utils = trpc.useUtils();

  const revokeSession = trpc.auth.revokeSession.useMutation({
    onSuccess: () => {
      toast.success("Session revoked");
      utils.auth.getSessions.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const revokeAll = trpc.auth.revokeAllSessions.useMutation({
    onSuccess: () => {
      toast.success("All sessions revoked — signing you out…");
      window.location.href = "/login";
    },
    onError: (err) => toast.error(err.message),
  });

  const sessions = sessionsQuery.data?.sessions ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Monitor className="size-5 text-muted-foreground" />
          Active sessions
        </CardTitle>
        <CardDescription>
          Devices where you're currently signed in. Revoke any session you don't recognize.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {sessionsQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-14" />
            <Skeleton className="h-14" />
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active sessions found.</p>
        ) : (
          <>
            {sessions.map((session) => {
              const device = parseUserAgent(session.userAgent);
              return (
                <div
                  key={session.id}
                  className="flex items-center justify-between rounded-lg border bg-muted/30 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-9 items-center justify-center rounded-full bg-muted">
                      {device.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{device.label}</span>
                        {session.isCurrent && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 h-4 border-green-500/50 text-green-600 bg-green-50 dark:bg-green-500/10 dark:text-green-400"
                          >
                            This device
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {session.ipAddress && <span>{session.ipAddress}</span>}
                        <span>·</span>
                        <span>{formatRelativeDate(session.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => revokeSession.mutate({ sessionId: session.id })}
                      disabled={revokeSession.isPending}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              );
            })}
            {sessions.length > 1 && (
              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full text-destructive hover:text-destructive hover:bg-destructive/5"
                onClick={() => revokeAll.mutate()}
                disabled={revokeAll.isPending}
              >
                {revokeAll.isPending && <Loader2 className="size-4 animate-spin" />}
                Sign out of all other devices
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main Settings Page ───────────────────────────────────────────────────────

export default function AccountSettingsPage() {
  const { user, isLoading } = useSession();

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl space-y-6 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-72" />
        <Skeleton className="h-48" />
      </main>
    );
  }

  if (!user) return null;

  const initials = getInitials(user.name, user.email);
  const roleLabel = user.role === "admin" ? "Admin" : "Creator";

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6 pb-16">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your profile, security, and active sessions.
        </p>
      </div>

      {/* ── Profile Card ─────────────────────────────────────────────────── */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-5">
            {/* Avatar */}
            <div className="relative group">
              <Avatar className="size-20 text-lg ring-2 ring-border ring-offset-2 ring-offset-background transition-shadow group-hover:ring-primary/40">
                <AvatarImage src={user.avatarUrl ?? undefined} alt={user.name} />
                <AvatarFallback className="bg-gradient-to-br from-primary/80 to-primary text-primary-foreground text-xl font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                <Camera className="size-5 text-white" />
              </div>
            </div>

            {/* Info */}
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="truncate text-lg font-semibold">{user.name}</h2>
                  <Badge variant={getRoleBadgeVariant(user.role)} className="capitalize shrink-0">
                    <Shield className="size-3" />
                    {roleLabel}
                  </Badge>
                </div>
              </div>

              {/* Email */}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="size-4 shrink-0" />
                <span className="truncate">{user.email}</span>
                {user.emailVerified ? (
                  <Badge
                    variant="outline"
                    className="border-green-500/50 text-green-600 bg-green-50 dark:bg-green-500/10 dark:text-green-400 text-[10px] px-1.5 py-0 h-4 shrink-0"
                  >
                    <CheckCircle2 className="size-3" />
                    Verified
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="border-amber-500/50 text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400 text-[10px] px-1.5 py-0 h-4 shrink-0"
                  >
                    Unverified
                  </Badge>
                )}
              </div>

              {/* Member since */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <User className="size-3.5 shrink-0" />
                <span>
                  Member since{" "}
                  {user.createdAt
                    ? new Date(user.createdAt).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                      })
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Security Card ────────────────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-muted-foreground" />
            Security
          </CardTitle>
          <CardDescription>Update your password, verify your email, or sign out.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Password</p>
              <p className="text-xs text-muted-foreground">
                Change your password. All other sessions will be revoked automatically.
              </p>
            </div>
            <ChangePasswordDialog />
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Forgot password</p>
              <p className="text-xs text-muted-foreground">
                Send a password reset link to your email address.
              </p>
            </div>
            <ForgotPasswordButton email={user.email} />
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Verify email</p>
              <p className="text-xs text-muted-foreground">
                {user.emailVerified
                  ? "Your email address is already verified."
                  : "Send a verification link to confirm your email address."}
              </p>
            </div>
            <VerifyEmailButton emailVerified={user.emailVerified} />
          </div>

          <Separator />

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium">Sign out</p>
              <p className="text-xs text-muted-foreground">
                End your current session and return to the login screen.
              </p>
            </div>
            <SignOutDialog />
          </div>
        </CardContent>
      </Card>

      {/* ── Active Sessions ──────────────────────────────────────────────── */}
      <ActiveSessionsCard />
    </main>
  );
}
