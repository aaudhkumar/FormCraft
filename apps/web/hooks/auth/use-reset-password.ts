"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "../../trpc/create-client";
import type { UseFormSetError } from "react-hook-form";
import type { ResetPasswordInput } from "@repo/trpc/server/routes/auth/model";

interface UseResetPasswordOptions {
  setError?: UseFormSetError<ResetPasswordInput>;
}

export function useResetPassword({ setError }: UseResetPasswordOptions = {}) {
  const router = useRouter();
  const [success, setSuccess] = useState(false);

  const mutation = trpc.auth.resetPassword.useMutation({
    onSuccess: () => {
      setSuccess(true);
      // Redirect to login after 2 seconds
      setTimeout(() => router.push("/login"), 2000);
    },
    onError: (err) => {
      if (err.data?.code === "BAD_REQUEST" && setError) {
        setError("token", {
          type: "server",
          message: err.message,
        });
      }
    },
  });

  return { ...mutation, success };
}
