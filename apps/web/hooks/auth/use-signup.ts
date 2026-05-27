"use client";

import { useRouter } from "next/navigation";
import { trpc } from "../../trpc/create-client";
import type { UseFormSetError } from "react-hook-form";
import type { SignupInput } from "@repo/trpc/server/routes/auth/model";

interface UseSignupOptions {
  setError?: UseFormSetError<SignupInput>;
  redirectTo?: string;
}

export function useSignup({ setError, redirectTo }: UseSignupOptions = {}) {
  const router = useRouter();
  const utils = trpc.useUtils();

  return trpc.auth.signup.useMutation({
    onSuccess: async () => {
      // Invalidate session query so AuthProvider picks up the new user
      await utils.auth.getSession.invalidate();
      router.push(redirectTo ?? "/dashboard");
      router.refresh(); // force server component re-render with new session
    },
    onError: (err) => {
      if (err.data?.code === "CONFLICT" && setError) {
        setError("email", {
          type: "server",
          message: "An account with this email already exists",
        });
      }
    },
  });
}
