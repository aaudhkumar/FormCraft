"use client";

import { trpc } from "~/trpc/create-client";

export function useFormAnalytics(formId: string) {
  const stats = trpc.analytics.getFormStats.useQuery({ formId }, { enabled: Boolean(formId) });

  const timeline = trpc.analytics.getTimeline.useQuery(
    { formId, days: 30 },
    { enabled: Boolean(formId) },
  );

  const fieldBreakdown = trpc.analytics.getFieldBreakdown.useQuery(
    { formId },
    { enabled: Boolean(formId) },
  );

  return {
    stats,
    timeline,
    fieldBreakdown,
  };
}
