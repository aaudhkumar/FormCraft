"use client";

import { Copy, GripVertical, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Textarea } from "~/components/ui/textarea";
import { cn } from "~/lib/utils";
import { fieldTypeLabels, getFieldHelper } from "~/lib/forms";
import type { BuilderField } from "~/hooks/forms/use-form-fields";
import FieldRenderer from "../renderer/field-renderer";

interface FieldEditorProps {
  field: BuilderField;
  selected: boolean;
  onSelect: () => void;
  onUpdate: (patch: Partial<BuilderField>) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMove: (direction: "up" | "down") => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

export default function FieldEditor({
  field,
  selected,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onMove,
  canMoveUp,
  canMoveDown,
}: FieldEditorProps) {
  return (
    <section
      className={cn(
        "rounded-lg border bg-card p-4 shadow-sm transition",
        selected ? "border-primary ring-2 ring-ring/30" : "hover:border-foreground/30",
      )}
      onClick={onSelect}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <GripVertical className="size-4 shrink-0 text-muted-foreground" />
          <Badge variant="outline" className="rounded-md">
            {fieldTypeLabels[field.fieldType]}
          </Badge>
          {field.isRequired && <Badge className="rounded-md">Required</Badge>}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={(event) => {
              event.stopPropagation();
              onMove("up");
            }}
            disabled={!canMoveUp}
            aria-label="Move field up"
          >
            <ArrowUp className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={(event) => {
              event.stopPropagation();
              onMove("down");
            }}
            disabled={!canMoveDown}
            aria-label="Move field down"
          >
            <ArrowDown className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={(event) => {
              event.stopPropagation();
              onDuplicate();
            }}
            aria-label="Duplicate field"
          >
            <Copy className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label="Delete field"
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      {selected ? (
        <div className="grid gap-3">
          <Input
            value={field.label}
            onChange={(event) => onUpdate({ label: event.target.value })}
            className="h-11 text-base font-medium"
            aria-label="Field label"
          />
          <Textarea
            value={field.description ?? ""}
            onChange={(event) => onUpdate({ description: event.target.value })}
            placeholder="Optional description"
            className="min-h-16 resize-none"
            aria-label="Field description"
          />
        </div>
      ) : (
        <div className="space-y-1">
          <h3 className="text-base font-semibold break-words">{field.label}</h3>
          {field.description && (
            <p className="text-sm text-muted-foreground break-words whitespace-pre-wrap">
              {field.description}
            </p>
          )}
        </div>
      )}

      <div className="mt-4 rounded-md border bg-muted/25 p-3">
        <FieldRenderer
          field={field}
          value={field.defaultValue as never}
          onChange={() => undefined}
          disabled
        />
        {getFieldHelper(field) && (
          <p className="mt-2 text-xs text-muted-foreground">{getFieldHelper(field)}</p>
        )}
      </div>
    </section>
  );
}
