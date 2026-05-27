import { redirect } from "next/navigation";
import { serverClient } from "trpc/server";

// This layout wraps all (auth) pages: login, signup, forgot-password, reset-password.
// If a user is already authenticated, redirect them to the dashboard immediately.
export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const caller = await serverClient();
  const session = await caller.auth.getSession();

  if (session.user) {
    redirect("/dashboard");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4">{children}</div>
  );
}
