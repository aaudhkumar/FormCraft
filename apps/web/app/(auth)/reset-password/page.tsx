import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "../../../components/auth/reset-password-form";
import { Card, CardHeader, CardTitle, CardDescription } from "../../../components/ui/card";

export const metadata: Metadata = {
  title: "Reset password — FormCraft",
};

interface ResetPasswordPageProps {
  searchParams: Promise<{ token?: string }>;
}

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const { token } = await searchParams;

  // No token in URL — show a clear error instead of crashing
  if (!token) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Invalid reset link</CardTitle>
          <CardDescription>
            This reset link is missing or malformed. Please request a new one from the forgot
            password page.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return <ResetPasswordForm token={token} />;
}
