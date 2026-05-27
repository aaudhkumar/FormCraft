"use client";

import { useParams } from "next/navigation";
import { toast } from "sonner";
import LiveResponseSegment from "~/components/forms/live-response-segment";
import ResponseTable from "~/components/forms/response-table";
import { FormWorkspaceHeader } from "~/components/forms/form-workspace-header";
import { useFormById } from "~/hooks/forms/use-forms";
import { trpc } from "~/trpc/create-client";

function downloadBase64(filename: string, data: string) {
  const link = document.createElement("a");
  link.href = `data:text/csv;base64,${data}`;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function FormResponsesPage() {
  const params = useParams<{ formId: string }>();
  const form = useFormById(params.formId);
  const exportCsv = trpc.responses.exportCsv.useMutation({
    onSuccess: (payload) => {
      downloadBase64(payload.filename, payload.csvBase64);
      toast.success("CSV exported");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <FormWorkspaceHeader
        formId={params.formId}
        form={form.data?.form}
        onExportCsv={() => exportCsv.mutate({ formId: params.formId })}
        isExportingCsv={exportCsv.isPending}
      />
      <main className="flex-1 space-y-6 p-6 overflow-y-auto max-w-7xl w-full mx-auto">
        <LiveResponseSegment formId={params.formId} />
        <ResponseTable formId={params.formId} />
      </main>
    </div>
  );
}
