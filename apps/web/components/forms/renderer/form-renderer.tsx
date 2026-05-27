"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Progress } from "~/components/ui/progress";
import { Skeleton } from "~/components/ui/skeleton";
import { useFormSubmit } from "~/hooks/forms/use-form-submit";
import type { PublicFormDetail } from "~/hooks/forms/use-forms";
import { getFieldHelper } from "~/lib/forms";
import { buildThemeStyle } from "~/lib/theme";
import FieldRenderer from "./field-renderer";

interface FormRendererProps {
  data: PublicFormDetail | undefined;
  isLoading?: boolean;
  error?: { message: string } | null;
  preview?: boolean;
  password?: string;
}

export default function FormRenderer({
  data,
  isLoading,
  error,
  preview,
  password,
}: FormRendererProps) {
  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (error || !data) {
    const unavailableMessage =
      error?.message === "Failed to fetch"
        ? "This form is unavailable right now. Please check the link or try again later."
        : error?.message;

    return (
      <div className="mx-auto flex min-h-screen max-w-xl items-center p-6">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Form unavailable</AlertTitle>
          <AlertDescription>
            {unavailableMessage ??
              "This form is invalid, unpublished, archived, or no longer accepting responses."}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <LoadedFormRenderer data={data} preview={preview} password={password} />;
}

function LoadedFormRenderer({
  data,
  preview,
  password,
}: {
  data: PublicFormDetail;
  preview?: boolean;
  password?: string;
}) {
  const submit = useFormSubmit(data.form.id, data.fields, {
    collectEmail: data.form.collectEmail,
    password,
  });

  if (submit.submitted) {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
        <div className="w-full rounded-lg border bg-card p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto size-12 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-semibold">Thank you</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Your response was submitted successfully.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      className="min-h-screen bg-[linear-gradient(180deg,var(--background),var(--muted))]"
      style={buildThemeStyle(data.form.themeConfig)}
    >
      <form
        className="mx-auto max-w-2xl space-y-5 p-4 py-10 md:p-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (!preview) submit.submit();
        }}
      >
        <section className="rounded-lg border bg-card p-6 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {data.form.visibility === "unlisted" ? "Unlisted form" : "Public form"}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight break-words">
            {data.form.title}
          </h1>
          {data.form.description && (
            <p className="mt-3 text-muted-foreground break-words whitespace-pre-wrap">
              {data.form.description}
            </p>
          )}
          {data.form.showProgressBar && (
            <div className="mt-5">
              <Progress value={submit.progress} />
              <p className="mt-2 text-xs text-muted-foreground">{submit.progress}% complete</p>
            </div>
          )}
        </section>

        {data.form.collectEmail && (
          <section className="rounded-lg border bg-card p-5 shadow-sm">
            <label htmlFor="respondent-email" className="text-base font-medium">
              Email address <span className="text-destructive">*</span>
            </label>
            <Input
              id="respondent-email"
              type="email"
              className="mt-3"
              value={submit.respondentEmail}
              onChange={(event) => submit.setRespondentEmail(event.target.value)}
              disabled={preview || submit.isSubmitting}
            />
            {submit.emailError && (
              <p className="mt-2 text-sm font-medium text-destructive">{submit.emailError}</p>
            )}
          </section>
        )}

        {submit.currentPageFields.map((field, index) => {
          const error = submit.errors[field.fieldKey];
          return (
            <section
              key={field.id}
              className="rounded-lg border bg-card p-5 shadow-sm transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
            >
              {!["heading", "divider", "description"].includes(field.fieldType) && (
                <div className="mb-3">
                  <label htmlFor={field.fieldKey} className="text-base font-medium break-words">
                    {field.label}
                    {field.isRequired && <span className="ml-1 text-destructive">*</span>}
                  </label>
                  {field.description && (
                    <p className="mt-1 text-sm text-muted-foreground break-words whitespace-pre-wrap">
                      {field.description}
                    </p>
                  )}
                </div>
              )}
              <FieldRenderer
                field={field}
                value={submit.answers[field.fieldKey] ?? null}
                onChange={(value) => submit.setAnswer(field.fieldKey, value)}
                error={error}
                disabled={preview || submit.isSubmitting}
              />
              {getFieldHelper(field) && (
                <p className="mt-2 text-xs text-muted-foreground">{getFieldHelper(field)}</p>
              )}
              {error && <p className="mt-2 text-sm font-medium text-destructive">{error}</p>}
            </section>
          );
        })}

        <div className="sticky bottom-0 flex justify-between border-t bg-background/90 py-4 backdrop-blur">
          <div>
            {!submit.isFirstPage && (
              <Button
                type="button"
                variant="outline"
                onClick={submit.prevPage}
                disabled={preview || submit.isSubmitting}
              >
                Previous
              </Button>
            )}
          </div>
          <div>
            {!submit.isLastPage ? (
              <Button
                key="next-button"
                type="button"
                onClick={submit.nextPage}
                disabled={preview || submit.isSubmitting}
              >
                Next
              </Button>
            ) : (
              <Button
                key="submit-button"
                type="submit"
                disabled={preview || submit.isSubmitting}
              >
                {preview
                  ? "Preview mode"
                  : submit.isSubmitting
                    ? "Submitting..."
                    : "Submit response"}
              </Button>
            )}
          </div>
        </div>
      </form>
    </main>
  );
}
