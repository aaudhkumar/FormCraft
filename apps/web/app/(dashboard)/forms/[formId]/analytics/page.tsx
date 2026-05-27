"use client";

import { useParams } from "next/navigation";
import AnalyticsChart from "~/components/forms/analytics-chart";
import AnalyticsFieldBreakdown from "~/components/forms/analytics-field-breakdown";
import AnalyticsLoading from "~/components/forms/analytics-loading";
import AnalyticsStats from "~/components/forms/analytics-stats";
import { FormWorkspaceHeader } from "~/components/forms/form-workspace-header";
import { useFormById } from "~/hooks/forms/use-forms";
import { useFormAnalytics } from "~/hooks/forms/use-analytics";

export default function FormAnalyticsPage() {
  const params = useParams<{ formId: string }>();
  const form = useFormById(params.formId);
  const analytics = useFormAnalytics(params.formId);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <FormWorkspaceHeader formId={params.formId} form={form.data?.form} />

      {analytics.stats.isLoading || analytics.timeline.isLoading ? (
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl w-full mx-auto">
          <AnalyticsLoading />
        </main>
      ) : (
        <main className="flex-1 space-y-6 p-6 overflow-y-auto max-w-7xl w-full mx-auto animate-in fade-in duration-300">
          {analytics.stats.data && (
            <AnalyticsStats
              views={analytics.stats.data.totalViews}
              starts={analytics.stats.data.totalStarts}
              submissions={analytics.stats.data.totalSubmissions}
              completionRate={analytics.stats.data.completionRate}
              avgCompletionTimeMs={analytics.stats.data.avgCompletionTimeMs}
            />
          )}
          <AnalyticsChart data={analytics.timeline.data ?? []} />
          <AnalyticsFieldBreakdown fields={analytics.fieldBreakdown.data ?? []} />
        </main>
      )}
    </div>
  );
}
