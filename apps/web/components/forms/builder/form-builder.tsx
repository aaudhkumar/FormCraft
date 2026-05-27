"use client";

import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "~/components/ui/alert";
import { useFormBuilder } from "~/hooks/forms/use-form-builder";
import { FormWorkspaceHeader } from "~/components/forms/form-workspace-header";
import Canvas from "./canvas";
import FieldPalette from "./field-palette";
import SettingsPanel from "./settings-panel";

interface FormBuilderProps {
  formId: string;
}

export function FormBuilder({ formId }: FormBuilderProps) {
  const builder = useFormBuilder(formId);

  if (builder.error) {
    return (
      <div className="p-6">
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>Unable to load form</AlertTitle>
          <AlertDescription>{builder.error.message}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-background overflow-hidden">
      <FormWorkspaceHeader formId={formId} form={builder.form} isSaving={builder.isSaving} />
      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)_320px]">
        <FieldPalette
          onAddField={builder.addField}
          disabled={builder.fieldActions.create.isPending}
        />
        <Canvas
          form={builder.form}
          fields={builder.fields}
          selectedFieldId={builder.selectedFieldId}
          isLoading={builder.isLoading}
          onSelectField={builder.setSelectedFieldId}
          onUpdateForm={builder.autosaveForm}
          onUpdateField={builder.updateField}
          onAddField={builder.addField}
          onDeleteField={(fieldId) => builder.fieldActions.delete.mutate({ id: fieldId, formId })}
          onDuplicateField={(fieldId) =>
            builder.fieldActions.duplicate.mutate({ id: fieldId, formId })
          }
          onMoveField={builder.moveField}
        />
        <SettingsPanel
          form={builder.form}
          field={builder.selectedField}
          onUpdateForm={builder.autosaveForm}
          onUpdateField={builder.updateField}
        />
      </div>
    </div>
  );
}
