"use client";

import {
  AlignLeft,
  CalendarDays,
  CheckSquare,
  Hash,
  ListChecks,
  Mail,
  MousePointer,
  Star,
  Text,
  Type,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { fieldTypeLabels, supportedBuilderFieldTypes } from "~/lib/forms";
import type { FieldType } from "~/hooks/forms/use-form-fields";

const icons: Partial<Record<FieldType, React.ComponentType<{ className?: string }>>> = {
  short_text: Type,
  long_text: AlignLeft,
  email: Mail,
  number: Hash,
  single_select: MousePointer,
  multi_select: ListChecks,
  checkbox: CheckSquare,
  dropdown: ListChecks,
  rating: Star,
  date: CalendarDays,
};

interface FieldPaletteProps {
  onAddField: (fieldType: FieldType) => void;
  disabled?: boolean;
}

export default function FieldPalette({ onAddField, disabled }: FieldPaletteProps) {
  return (
    <aside className="border-r bg-background/95 p-4 overflow-y-auto h-full shrink-0">
      <div className="mb-4">
        <h2 className="text-sm font-semibold">Fields</h2>
        <p className="mt-1 text-xs text-muted-foreground">Add questions to the canvas.</p>
      </div>
      <div className="grid gap-2">
        {supportedBuilderFieldTypes.map((fieldType) => {
          const Icon = icons[fieldType] ?? Text;
          return (
            <Button
              key={fieldType}
              type="button"
              variant="outline"
              className="h-10 justify-start"
              disabled={disabled}
              onClick={() => onAddField(fieldType)}
            >
              <Icon className="size-4" />
              {fieldTypeLabels[fieldType]}
            </Button>
          );
        })}
      </div>
    </aside>
  );
}
