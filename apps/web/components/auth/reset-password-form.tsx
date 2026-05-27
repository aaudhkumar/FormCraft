"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { resetPasswordInput, type ResetPasswordInput } from "@repo/trpc/server/routes/auth/model";
import { useResetPassword } from "../../hooks/auth/use-reset-password";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/ui/form";
import { Input } from "../../components/ui/input";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

interface ResetPasswordFormProps {
  // token is read from the URL query param by the page,
  // then passed down as a prop
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordInput),
    defaultValues: {
      token,
      password: "",
      confirmPassword: "",
    },
  });

  const { mutate, isPending, success, error } = useResetPassword({
    setError: form.setError,
  });

  function onSubmit(values: ResetPasswordInput) {
    mutate(values);
  }

  if (success) {
    return (
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Password reset!</CardTitle>
          <CardDescription>
            Your password has been updated. Redirecting you to sign in…
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">Set new password</CardTitle>
        <CardDescription>Choose a strong password for your account.</CardDescription>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Token field — hidden, populated from URL */}
            <input type="hidden" {...form.register("token")} />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>New password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Min 8 chars, 1 uppercase, 1 number"
                      autoComplete="new-password"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Repeat your new password"
                      autoComplete="new-password"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Token-level error (invalid/expired link) */}
            {form.formState.errors.token && (
              <p className="text-sm font-medium text-destructive">
                {form.formState.errors.token.message}
              </p>
            )}

            {/* Unexpected server error */}
            {error && error.data?.code !== "BAD_REQUEST" && (
              <p className="text-sm font-medium text-destructive">{error.message}</p>
            )}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Resetting…" : "Reset password"}
            </Button>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="justify-center">
        <Link href="/login" className="text-sm text-muted-foreground hover:text-primary">
          ← Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
