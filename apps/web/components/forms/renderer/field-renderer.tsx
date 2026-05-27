"use client";

import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";
import type { BuilderField } from "~/hooks/forms/use-form-fields";
import type { PublicAnswers } from "~/hooks/forms/use-form-submit";

interface FieldRendererProps {
  field: BuilderField;
  value: PublicAnswers[string];
  onChange: (value: PublicAnswers[string]) => void;
  error?: string;
  disabled?: boolean;
}

export default function FieldRenderer({
  field,
  value,
  onChange,
  error,
  disabled,
}: FieldRendererProps) {
  const commonInputProps = {
    id: field.fieldKey,
    disabled,
    "aria-invalid": Boolean(error),
    placeholder: field.placeholder ?? undefined,
  };

  if (field.fieldType === "heading") {
    return <h2 className="text-2xl font-semibold break-words">{field.label}</h2>;
  }

  if (field.fieldType === "description") {
    return (
      <p className="text-sm leading-6 text-muted-foreground break-words whitespace-pre-wrap">
        {field.description ?? field.label}
      </p>
    );
  }

  if (field.fieldType === "divider") {
    return <div className="h-px bg-border" role="separator" />;
  }

  if (field.fieldType === "long_text") {
    return (
      <Textarea
        {...commonInputProps}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-28 resize-y"
      />
    );
  }

  if (field.fieldType === "number" || field.fieldType === "rating") {
    if (field.fieldType === "rating") {
      const selected = typeof value === "number" ? value : 0;
      const max =
        typeof field.validationRules?.ratingScale === "number"
          ? field.validationRules.ratingScale
          : 5;
      return (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={field.label}>
          {Array.from({ length: max }, (_, index) => index + 1).map((rating) => (
            <Button
              key={rating}
              type="button"
              variant={selected === rating ? "default" : "outline"}
              size="icon"
              disabled={disabled}
              onClick={() => onChange(rating)}
              aria-label={`${rating} stars`}
            >
              {rating}
            </Button>
          ))}
        </div>
      );
    }

    return (
      <Input
        {...commonInputProps}
        type="number"
        value={typeof value === "number" ? value : ""}
        onChange={(event) =>
          onChange(event.target.value === "" ? null : Number(event.target.value))
        }
      />
    );
  }

  if (field.fieldType === "date") {
    return (
      <Input
        {...commonInputProps}
        type="date"
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  if (field.fieldType === "single_select" || field.fieldType === "dropdown") {
    return (
      <Select
        value={typeof value === "string" ? value : ""}
        onValueChange={onChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-full" aria-invalid={Boolean(error)}>
          <SelectValue placeholder={field.placeholder ?? "Choose an option"} />
        </SelectTrigger>
        <SelectContent>
          {field.options.map((option) => (
            <SelectItem key={option.id} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (field.fieldType === "multi_select" || field.fieldType === "checkbox") {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="grid gap-2">
        {field.options.map((option) => (
          <label
            key={option.id}
            className={cn(
              "flex items-center gap-3 rounded-md border p-3 text-sm",
              selected.includes(option.value) && "border-primary bg-primary/5",
            )}
          >
            <Checkbox
              disabled={disabled}
              checked={selected.includes(option.value)}
              onCheckedChange={(checked) => {
                onChange(
                  checked
                    ? [...selected, option.value]
                    : selected.filter((item) => item !== option.value),
                );
              }}
            />
            <span className="break-words">{option.label}</span>
          </label>
        ))}
      </div>
    );
  }

  const type =
    field.fieldType === "email"
      ? "email"
      : field.fieldType === "phone"
        ? "tel"
        : field.fieldType === "url"
          ? "url"
          : field.fieldType === "password"
            ? "password"
            : "text";

  return (
    <div className="space-y-1">
      <Label htmlFor={field.fieldKey} className="sr-only">
        {field.label}
      </Label>
      <Input
        {...commonInputProps}
        type={type}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
