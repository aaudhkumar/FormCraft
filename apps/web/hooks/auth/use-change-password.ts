"use client";

import { useState } from "react";
import { trpc } from "../../trpc/create-client";
import type { UseFormSetError, UseFormReset } from "react-hook-form";
import type { ChangePasswordInput } from "@repo/trpc/server/routes/auth/model";

interface UseChangePasswordOptions {
  setError?: UseFormSetError<ChangePasswordInput>;
  reset?: UseFormReset<ChangePasswordInput>;
}

export function useChangePassword({ setError, reset }: UseChangePasswordOptions = {}) {
  const [success, setSuccess] = useState(false);

  const mutation = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setSuccess(true);
      reset?.();
    },
    onError: (err) => {
      if (err.data?.code === "UNAUTHORIZED" && setError) {
        setError("currentPassword", {
          type: "server",
          message: "Current password is incorrect",
        });
      }
    },
  });

  return { ...mutation, success };
}
