"use client";

import { useState } from "react";
import { trpc } from "../../trpc/create-client";

export function useForgotPassword() {
  const [submitted, setSubmitted] = useState(false);

  const mutation = trpc.auth.forgotPassword.useMutation({
    onSuccess: () => {
      // Always show success — never reveal whether email exists
      setSubmitted(true);
    },
    onError: () => {
      // Even on error, show the same success message (silent fail)
      setSubmitted(true);
    },
  });

  return { ...mutation, submitted };
}
