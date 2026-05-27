"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { trpc } from "~/trpc/create-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Button } from "~/components/ui/button";

// This must be a client component because we call the mutation on mount
// using the token from the URL search params.
export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [attempted, setAttempted] = useState(false);

  const verify = trpc.auth.verifyEmail.useMutation();

  useEffect(() => {
    if (token && !attempted) {
      setAttempted(true);
      verify.mutate({ token });
    }
  }, [token, attempted]);

  // No token in URL
  if (!token) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Invalid verification link</CardTitle>
          <CardDescription>
            This link is missing a verification token. Please use the link from your email.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Pending
  if (verify.isPending) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verifying your email…</CardTitle>
          <CardDescription>Please wait a moment.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Success
  if (verify.isSuccess) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Email verified!</CardTitle>
          <CardDescription>
            Your email has been verified. You can now use all features.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild className="w-full">
            <Link href="/dashboard">Go to dashboard →</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  // Error
  if (verify.isError) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Verification failed</CardTitle>
          <CardDescription>{verify.error.message}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            If your link has expired, sign in and request a new verification email from your account
            settings.
          </p>
        </CardContent>
        <CardFooter>
          <Button asChild variant="outline" className="w-full">
            <Link href="/login">Sign in</Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return null;
}
