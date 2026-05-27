"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import FormRenderer from "~/components/forms/renderer/form-renderer";
import PasswordGate from "~/components/forms/renderer/password-gate";
import { usePublicForm } from "~/hooks/forms/use-forms";

export default function PublicFormPage() {
  const params = useParams<{ slug: string }>();
  const [password, setPassword] = useState<string | undefined>(undefined);
  const form = usePublicForm(params.slug, password);

  // Detect if form is password-protected and not unlocked yet
  const isLocked =
    form.data && form.data.form.hasPassword && (!form.data.fields || form.data.fields.length === 0);

  const handleVerifyPassword = async (pass: string) => {
    // Attempt to refetch with password passed
    setPassword(pass);
    const result = await form.refetch();

    // If the resulting data has empty fields, it means the password validation failed in backend
    if (result.data && (!result.data.fields || result.data.fields.length === 0)) {
      setPassword(undefined);
      throw new Error("Incorrect password. Please try again.");
    }

    if (result.error) {
      setPassword(undefined);
      throw new Error(result.error.message ?? "Authentication failed.");
    }
  };

  if (isLocked) {
    return (
      <PasswordGate
        formTitle={form.data.form.title}
        themeConfig={form.data.form.themeConfig}
        onSubmit={handleVerifyPassword}
        isSubmitting={form.isFetching}
      />
    );
  }

  // Once unlocked, pass the password directly to the FormRenderer so that the final submission payload includes it!
  return (
    <FormRenderer
      data={form.data}
      isLoading={form.isLoading}
      error={form.error}
      password={password}
    />
  );
}
