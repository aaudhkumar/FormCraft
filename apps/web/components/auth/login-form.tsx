"use client";

import { SubmitHandler, useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { signinInput, type SigninInput } from "@repo/trpc/server/routes/auth/model";
import { useSignin } from "../../hooks/auth/use-signin";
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
import { Checkbox } from "../../components/ui/checkbox";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

interface LoginFormProps {
  redirectTo?: string;
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const form = useForm<z.input<typeof signinInput>>({
    resolver: zodResolver(signinInput),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: false,
    },
  });

  const signin = useSignin({ setError: form.setError, redirectTo });

  const fillDemoCredentials = () => {
    form.setValue("email", "demo@demo.com");
    form.setValue("password", "demo@2026");
  };

  const onSubmit: SubmitHandler<z.input<typeof signinInput>> = (values) => {
    signin.mutate({
      ...values,
      rememberMe: values.rememberMe ?? false,
    });
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription>Sign in to your FormCraft account</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Demo Credentials Helper */}
        <div className="mb-5 rounded-lg border border-dashed border-amber-200 bg-amber-50/50 p-3.5 text-xs dark:bg-amber-950/20 dark:border-amber-900/50 transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              ✨ Demo Account Available
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[10px] px-2.5 font-medium border-amber-300 hover:bg-amber-100 hover:text-amber-900 dark:text-amber-300 dark:border-amber-900/50 dark:hover:bg-amber-900/30 shrink-0 text-amber-800"
              onClick={fillDemoCredentials}
            >
              Fill Credentials
            </Button>
          </div>
          <div className="mt-2 space-y-0.5 text-muted-foreground">
            <div>Email: <code className="font-mono text-foreground font-semibold">demo@demo.com</code></div>
            <div>Password: <code className="font-mono text-foreground font-semibold">demo@2026</code></div>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* Email */}
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="jane@example.com"
                      autoComplete="email"
                      disabled={signin.isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Password */}
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Password</FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-muted-foreground hover:text-primary"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <FormControl>
                    <Input
                      type="password"
                      placeholder="Your password"
                      autoComplete="current-password"
                      disabled={signin.isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Remember Me */}
            <FormField
              control={form.control}
              name="rememberMe"
              render={({ field }) => (
                <FormItem className="flex items-center gap-2 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={(checked) => field.onChange(checked === true)}
                      disabled={signin.isPending}
                    />
                  </FormControl>
                  <FormLabel className="font-normal text-sm cursor-pointer">
                    Remember me for 30 days
                  </FormLabel>
                </FormItem>
              )}
            />

            {/* Global server error */}
            {signin.error &&
              !["UNAUTHORIZED", "FORBIDDEN"].includes(signin.error.data?.code ?? "") && (
                <p className="text-sm font-medium text-destructive">{signin.error.message}</p>
              )}

            <Button type="submit" className="w-full" disabled={signin.isPending}>
              {signin.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link
            href={redirectTo ? `/signup?redirectTo=${encodeURIComponent(redirectTo)}` : "/signup"}
            className="text-primary underline-offset-4 hover:underline"
          >
            Sign up free
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}
