"use client";

import { useRouter } from "next/navigation";
import { trpc } from "../../trpc/create-client";
import type { UseFormSetError } from "react-hook-form";
import type { SigninInput } from "@repo/trpc/server/routes/auth/model";

interface UseSigninOptions {
  setError?: UseFormSetError<SigninInput>;
  redirectTo?: string;
}

export function useSignin({ setError, redirectTo = "/dashboard" }: UseSigninOptions = {}) {
  const router = useRouter();
  const utils = trpc.useUtils();

  return trpc.auth.signin.useMutation({
    onSuccess: async () => {
      await utils.auth.getSession.invalidate();
      router.push(redirectTo);
      router.refresh();
    },
    onError: (err) => {
      if (err.data?.code === "UNAUTHORIZED" && setError) {
        // Set error on password field — same message regardless of whether
        // email or password was wrong (prevents user enumeration)
        setError("password", {
          type: "server",
          message: "Invalid email or password",
        });
      }
      if (err.data?.code === "FORBIDDEN" && setError) {
        setError("email", {
          type: "server",
          message: err.message,
        });
      }
    },
  });
}
