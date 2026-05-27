"use client";

import { FilePlus2 } from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { Skeleton } from "~/components/ui/skeleton";
import type { BuilderField, FieldType } from "~/hooks/forms/use-form-fields";
import type { FormDetail } from "~/hooks/forms/use-forms";
import FieldEditor from "./field-editor";

interface CanvasProps {
  form: FormDetail["form"] | null;
  fields: BuilderField[];
  selectedFieldId: string | null;
  isLoading?: boolean;
  onSelectField: (fieldId: string) => void;
  onUpdateForm: (patch: { title?: string; description?: string | null }) => void;
  onUpdateField: (fieldId: string, patch: Partial<BuilderField>) => void;
  onAddField: (fieldType: FieldType) => void;
  onDeleteField: (fieldId: string) => void;
  onDuplicateField: (fieldId: string) => void;
  onMoveField: (fieldId: string, direction: "up" | "down") => void;
}

export default function Canvas({
  form,
  fields,
  selectedFieldId,
  isLoading,
  onSelectField,
  onUpdateForm,
  onUpdateField,
  onAddField,
  onDeleteField,
  onDuplicateField,
  onMoveField,
}: CanvasProps) {
  if (isLoading) {
    return (
      <main className="space-y-4 p-6">
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </main>
    );
  }

  return (
    <main className="min-w-0 flex-1 overflow-y-auto bg-muted/20">
      <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
        <section className="rounded-lg border bg-card p-5 shadow-sm">
          <Input
            value={form?.title ?? ""}
            onChange={(event) => onUpdateForm({ title: event.target.value })}
            className="h-12 border-0 px-0 text-2xl font-semibold shadow-none focus-visible:ring-0"
            aria-label="Form title"
          />
          <Textarea
            value={form?.description ?? ""}
            onChange={(event) => onUpdateForm({ description: event.target.value })}
            placeholder="Add a short description for respondents."
            className="mt-2 min-h-20 resize-none border-0 px-0 shadow-none focus-visible:ring-0"
            aria-label="Form description"
          />
        </section>

        {fields.length === 0 ? (
          <section className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed bg-card p-8 text-center">
            <FilePlus2 className="size-10 text-muted-foreground" />
            <h2 className="mt-4 text-lg font-semibold">Start with your first question</h2>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Add a field from the palette, then configure validation and options in the side panel.
            </p>
            <Button type="button" className="mt-4" onClick={() => onAddField("short_text")}>
              Add short text
            </Button>
          </section>
        ) : (
          <div className="space-y-4">
            {fields.map((field, index) => (
              <motion.div
                key={field.id}
                layout
                transition={{
                  type: "spring",
                  stiffness: 300,
                  damping: 30,
                }}
              >
                <FieldEditor
                  field={field}
                  selected={field.id === selectedFieldId}
                  onSelect={() => onSelectField(field.id)}
                  onUpdate={(patch) => onUpdateField(field.id, patch)}
                  onDelete={() => onDeleteField(field.id)}
                  onDuplicate={() => onDuplicateField(field.id)}
                  onMove={(direction) => onMoveField(field.id, direction)}
                  canMoveUp={index > 0}
                  canMoveDown={index < fields.length - 1}
                />
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
