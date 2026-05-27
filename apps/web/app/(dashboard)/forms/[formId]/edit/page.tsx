"use client";

import { useParams } from "next/navigation";
import { FormBuilder } from "~/components/forms/builder/form-builder";

export default function EditFormPage() {
  const params = useParams<{ formId: string }>();
  return <FormBuilder formId={params.formId} />;
}
