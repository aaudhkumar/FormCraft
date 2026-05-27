"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import FormRenderer from "~/components/forms/renderer/form-renderer";
import { Button } from "~/components/ui/button";
import { useFormPreview } from "~/hooks/forms/use-forms";

export default function PreviewFormPage() {
  const params = useParams<{ formId: string }>();
  const preview = useFormPreview(params.formId);

  return (
    <div>
      <div className="flex h-14 items-center border-b bg-background px-4">
        <Button asChild variant="ghost" size="sm">
          <Link href={`/forms/${params.formId}/edit`}>
            <ArrowLeft className="size-4" />
            Back to builder
          </Link>
        </Button>
      </div>
      <FormRenderer
        data={preview.data}
        isLoading={preview.isLoading}
        error={preview.error}
        preview
      />
    </div>
  );
}
