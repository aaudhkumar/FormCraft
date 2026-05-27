"use client";

import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { evaluateConditionalConfig } from "@repo/services/utils/conditional";
import { trpc } from "~/trpc/create-client";
import type { BuilderField } from "./use-form-fields";

export type PublicAnswers = Record<string, string | number | boolean | string[] | null>;

interface UseFormSubmitOptions {
  collectEmail?: boolean;
  password?: string;
}

export function useFormSubmit(
  formId: string,
  fields: BuilderField[],
  options: UseFormSubmitOptions = {},
) {
  const [answers, setAnswers] = useState<PublicAnswers>({});
  const [submitted, setSubmitted] = useState(false);
  const [respondentEmail, setRespondentEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [currentPageIndex, setCurrentPageIndex] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  const mutation = trpc.responses.submitResponse.useMutation({
    onSuccess: () => {
      setSubmitted(true);
      toast.success("Response submitted");
    },
    onError: (error) => toast.error(error.message),
  });

  const visibleFields = useMemo(() => {
    return fields.filter((field) => evaluateConditionalConfig(field.conditionalConfig, fields, answers));
  }, [fields, answers]);

  const pages = useMemo(() => {
    const pageIds: (string | null)[] = [];
    for (const field of visibleFields) {
      const pageId = field.pageId ?? null;
      if (!pageIds.includes(pageId)) {
        pageIds.push(pageId);
      }
    }
    if (pageIds.length === 0) pageIds.push(null);
    return pageIds;
  }, [visibleFields]);

  const currentPageId = pages[currentPageIndex];
  const currentPageFields = visibleFields.filter((f) => (f.pageId ?? null) === currentPageId);

  const isFirstPage = currentPageIndex === 0;
  const isLastPage = currentPageIndex === pages.length - 1;

  const errors = useMemo(() => validateAnswers(visibleFields, answers), [answers, visibleFields]);
  const progress = useMemo(() => {
    const answerable = visibleFields.filter(
      (field) => !["heading", "divider", "description"].includes(field.fieldType),
    );
    if (answerable.length === 0) return 0;
    const answered = answerable.filter((field) => {
      const value = answers[field.fieldKey];
      return Array.isArray(value)
        ? value.length > 0
        : value !== undefined && value !== null && value !== "";
    });
    return Math.round((answered.length / answerable.length) * 100);
  }, [answers, visibleFields]);

  function setAnswer(fieldKey: string, value: PublicAnswers[string]) {
    setAnswers((current) => ({ ...current, [fieldKey]: value }));
  }

  function validateEmail() {
    if (!options.collectEmail) return true;
    if (!respondentEmail.trim()) {
      setEmailError("Email is required");
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(respondentEmail)) {
      setEmailError("Enter a valid email");
      return false;
    }
    setEmailError(null);
    return true;
  }

  function nextPage() {
    const pageErrors = validateAnswers(currentPageFields, answers);
    if (Object.keys(pageErrors).length > 0) {
      toast.error("Please fix the highlighted fields to continue");
      return;
    }
    if (currentPageIndex < pages.length - 1) {
      setCurrentPageIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function prevPage() {
    if (currentPageIndex > 0) {
      setCurrentPageIndex((i) => i - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function submit() {
    const nextErrors = validateAnswers(visibleFields, answers);
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Please fix the highlighted fields");
      return;
    }

    if (!validateEmail()) return;

    mutation.mutate({
      formId,
      respondentEmail: options.collectEmail ? respondentEmail.trim() : undefined,
      timeTakenMs: Math.max(0, Date.now() - startTimeRef.current),
      answers: Object.entries(answers)
        .filter(([key]) => visibleFields.some((f) => f.fieldKey === key)) // Only submit answers for visible fields
        .map(([fieldKey, value]) => ({ fieldKey, value })),
      password: options.password,
    });
  }

  return {
    answers,
    setAnswer,
    submit,
    errors,
    progress,
    submitted,
    isSubmitting: mutation.isPending,
    error: mutation.error,
    respondentEmail,
    setRespondentEmail,
    emailError,
    // Pagination specific
    currentPageFields,
    isFirstPage,
    isLastPage,
    nextPage,
    prevPage,
    pageCount: pages.length,
    currentPageIndex,
  };
}

function validateAnswers(fields: BuilderField[], answers: PublicAnswers) {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    if (["heading", "divider", "description"].includes(field.fieldType)) continue;

    const value = answers[field.fieldKey];
    const rules = field.validationRules ?? {};
    const isEmpty = Array.isArray(value)
      ? value.length === 0
      : value === undefined || value === null || value === "";

    if (field.isRequired && isEmpty) {
      errors[field.fieldKey] = "This field is required";
      continue;
    }

    if (isEmpty) continue;

    if (typeof value === "string") {
      if (typeof rules.minLength === "number" && value.length < rules.minLength) {
        errors[field.fieldKey] = `Minimum ${rules.minLength} characters`;
      }
      if (typeof rules.maxLength === "number" && value.length > rules.maxLength) {
        errors[field.fieldKey] = `Maximum ${rules.maxLength} characters`;
      }
      if (field.fieldType === "email" && !/^\S+@\S+\.\S+$/.test(value)) {
        errors[field.fieldKey] = "Enter a valid email";
      }
      if (field.fieldType === "url" && !/^https?:\/\/\S+$/i.test(value)) {
        errors[field.fieldKey] = "Enter a valid URL";
      }
      if (typeof rules.regex === "string") {
        try {
          if (!new RegExp(rules.regex).test(value)) {
            errors[field.fieldKey] = String(rules.regexMessage ?? "Invalid format");
          }
        } catch {
          errors[field.fieldKey] = "Invalid validation rule";
        }
      }
    }

    if (typeof value === "number") {
      if (typeof rules.min === "number" && value < rules.min)
        errors[field.fieldKey] = `Minimum ${rules.min}`;
      if (typeof rules.max === "number" && value > rules.max)
        errors[field.fieldKey] = `Maximum ${rules.max}`;
    }

    if (Array.isArray(value)) {
      if (typeof rules.minSelections === "number" && value.length < rules.minSelections) {
        errors[field.fieldKey] = `Choose at least ${rules.minSelections}`;
      }
      if (typeof rules.maxSelections === "number" && value.length > rules.maxSelections) {
        errors[field.fieldKey] = `Choose at most ${rules.maxSelections}`;
      }
    }
  }

  return errors;
}
