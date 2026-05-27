"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Switch } from "~/components/ui/switch";
import { Textarea } from "~/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Separator } from "~/components/ui/separator";
import ThemeSelector from "~/components/shared/theme-selector";
import type { BuilderField } from "~/hooks/forms/use-form-fields";
import type { FormDetail } from "~/hooks/forms/use-forms";

interface SettingsPanelProps {
  form: FormDetail["form"] | null;
  field: BuilderField | null;
  onUpdateForm: (patch: Record<string, unknown>) => void;
  onUpdateField: (fieldId: string, patch: Partial<BuilderField>) => void;
}

export default function SettingsPanel({
  form,
  field,
  onUpdateForm,
  onUpdateField,
}: SettingsPanelProps) {
  const selectedThemeId =
    typeof form?.themeConfig?.themeId === "string" ? form.themeConfig.themeId : "classic";

  return (
    <aside className="border-l bg-background p-4 overflow-y-auto h-full shrink-0">
      <div className="space-y-4">
        <section>
          <h2 className="text-sm font-semibold">Form settings</h2>
          <div className="mt-3 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="form-slug">Slug</Label>
              <Input
                id="form-slug"
                value={form?.slug ?? ""}
                onChange={(event) => onUpdateForm({ slug: event.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Visibility</Label>
              <Select
                value={form?.visibility ?? "private"}
                onValueChange={(visibility) => onUpdateForm({ visibility })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="private">Private draft</SelectItem>
                  <SelectItem value="unlisted">Unlisted link</SelectItem>
                  <SelectItem value="public">Public gallery</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-md border p-3">
              <div>
                <Label>Collect email</Label>
                <p className="text-xs text-muted-foreground">Ask respondents for an email.</p>
              </div>
              <Switch
                checked={form?.collectEmail ?? false}
                onCheckedChange={(collectEmail) =>
                  onUpdateForm({ responseSettings: { collectEmail } })
                }
              />
            </div>
          </div>
        </section>

        <Separator />

        <ThemeSelector
          selectedId={selectedThemeId}
          onSelect={(preset) =>
            onUpdateForm({
              themeConfig: {
                ...preset.config,
                themeId: preset.id,
              },
            })
          }
        />

        <Separator />

        {!field ? (
          <p className="text-sm text-muted-foreground">Select a field to configure it.</p>
        ) : (
          <FieldSettings field={field} onUpdate={(patch) => onUpdateField(field.id, patch)} />
        )}
      </div>
    </aside>
  );
}

function FieldSettings({
  field,
  onUpdate,
}: {
  field: BuilderField;
  onUpdate: (patch: Partial<BuilderField>) => void;
}) {
  const rules = field.validationRules ?? {};
  const uiConfig = field.uiConfig ?? {};
  const hasOptions = ["single_select", "multi_select", "checkbox", "dropdown"].includes(
    field.fieldType,
  );

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold">Field settings</h2>
      <div className="flex items-center justify-between rounded-md border p-3">
        <div>
          <Label>Required</Label>
          <p className="text-xs text-muted-foreground">Respondents must answer this.</p>
        </div>
        <Switch
          checked={!!field.isRequired}
          onCheckedChange={(isRequired) => onUpdate({ isRequired })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Placeholder</Label>
        <Input
          value={field.placeholder ?? ""}
          onChange={(event) => onUpdate({ placeholder: event.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Helper text</Label>
        <Textarea
          value={typeof uiConfig.helperText === "string" ? uiConfig.helperText : ""}
          onChange={(event) =>
            onUpdate({ uiConfig: { ...uiConfig, helperText: event.target.value } })
          }
          className="min-h-16"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label>Min</Label>
          <Input
            type="number"
            value={String(rules.minLength ?? rules.min ?? "")}
            onChange={(event) =>
              onUpdate({
                validationRules: {
                  ...rules,
                  [field.fieldType === "number" ? "min" : "minLength"]: event.target.value
                    ? Number(event.target.value)
                    : undefined,
                },
              })
            }
          />
        </div>
        <div className="space-y-1.5">
          <Label>Max</Label>
          <Input
            type="number"
            value={String(rules.maxLength ?? rules.max ?? "")}
            onChange={(event) =>
              onUpdate({
                validationRules: {
                  ...rules,
                  [field.fieldType === "number" ? "max" : "maxLength"]: event.target.value
                    ? Number(event.target.value)
                    : undefined,
                },
              })
            }
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Regex validation</Label>
        <Input
          value={typeof rules.regex === "string" ? rules.regex : ""}
          onChange={(event) =>
            onUpdate({ validationRules: { ...rules, regex: event.target.value || undefined } })
          }
          placeholder="^[A-Z0-9]+$"
        />
      </div>

      {hasOptions && (
        <div className="space-y-2 border-t pt-4">
          <div className="flex items-center justify-between">
            <Label>Options</Label>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() =>
                onUpdate({
                  options: [
                    ...field.options,
                    {
                      id: `new-${Date.now()}`,
                      fieldId: field.id,
                      label: `Option ${field.options.length + 1}`,
                      value: `option_${field.options.length + 1}`,
                      optionOrder: field.options.length,
                      createdAt: new Date(),
                    },
                  ],
                })
              }
              aria-label="Add option"
            >
              <Plus className="size-4" />
            </Button>
          </div>
          {field.options.map((option, index) => (
            <div key={option.id} className="flex items-center gap-2">
              <Input
                value={option.label}
                onChange={(event) => {
                  const options = field.options.map((item, itemIndex) =>
                    itemIndex === index
                      ? {
                          ...item,
                          label: event.target.value,
                          value:
                            event.target.value
                              .toLowerCase()
                              .replace(/[^a-z0-9]+/g, "_")
                              .replace(/^_+|_+$/g, "") || item.value,
                        }
                      : item,
                  );
                  onUpdate({ options });
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={field.options.length <= 1}
                onClick={() =>
                  onUpdate({
                    options: field.options
                      .filter((item) => item.id !== option.id)
                      .map((item, itemIndex) => ({ ...item, optionOrder: itemIndex })),
                  })
                }
                aria-label="Delete option"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3 border-t pt-4">
        <h3 className="text-sm font-semibold">Page Config</h3>
        <div className="space-y-1.5">
          <Label>Page Selection</Label>
          <Select
            value={field.pageId ?? "page-1"}
            onValueChange={(val) => onUpdate({ pageId: val === "page-1" ? null : val })}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="page-1">Page 1 (Default)</SelectItem>
              <SelectItem value="page-2">Page 2</SelectItem>
              <SelectItem value="page-3">Page 3</SelectItem>
              <SelectItem value="page-4">Page 4</SelectItem>
              <SelectItem value="page-5">Page 5</SelectItem>
              <SelectItem value="page-6">Page 6</SelectItem>
              <SelectItem value="page-7">Page 7</SelectItem>
              <SelectItem value="page-8">Page 8</SelectItem>
              <SelectItem value="page-9">Page 9</SelectItem>
              <SelectItem value="page-10">Page 10</SelectItem>
              {field.pageId && !["page-2", "page-3", "page-4", "page-5", "page-6", "page-7", "page-8", "page-9", "page-10"].includes(field.pageId) && (
                <SelectItem value={field.pageId}>Custom: {field.pageId}</SelectItem>
              )}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            Fields with the same Page will appear together when the form is rendered.
          </p>
        </div>
      </div>

      <div className="space-y-3 border-t pt-4 pb-4">
        <h3 className="text-sm font-semibold">Conditional Logic</h3>
        <div className="flex items-center gap-2">
          <Switch
            checked={!!(field.conditionalConfig as any)?.showIf}
            onCheckedChange={(checked) => {
              if (checked) {
                onUpdate({
                  conditionalConfig: {
                    showIf: { sourceFieldId: "", operator: "equals", value: "" },
                  },
                });
              } else {
                onUpdate({ conditionalConfig: null });
              }
            }}
          />
          <Label>Show conditionally</Label>
        </div>

        {(field.conditionalConfig as any)?.showIf && (
          <div className="space-y-3 pl-4 border-l-2">
            <div className="space-y-1.5">
              <Label>Source Field Key (not ID)</Label>
              <Input
                value={(field.conditionalConfig as any).showIf.sourceFieldId}
                onChange={(e) => {
                  const showIf = {
                    ...(field.conditionalConfig as any).showIf,
                    sourceFieldId: e.target.value,
                  };
                  onUpdate({ conditionalConfig: { ...(field.conditionalConfig as any), showIf } });
                }}
                placeholder="field_key"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Operator</Label>
              <Select
                value={(field.conditionalConfig as any).showIf.operator}
                onValueChange={(operator) => {
                  const showIf = { ...(field.conditionalConfig as any).showIf, operator };
                  onUpdate({ conditionalConfig: { ...(field.conditionalConfig as any), showIf } });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="equals">Equals</SelectItem>
                  <SelectItem value="not_equals">Not Equals</SelectItem>
                  <SelectItem value="contains">Contains</SelectItem>
                  <SelectItem value="greater_than">Greater Than</SelectItem>
                  <SelectItem value="less_than">Less Than</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Value</Label>
              <Input
                value={(field.conditionalConfig as any).showIf.value}
                onChange={(e) => {
                  const showIf = {
                    ...(field.conditionalConfig as any).showIf,
                    value: e.target.value,
                  };
                  onUpdate({ conditionalConfig: { ...(field.conditionalConfig as any), showIf } });
                }}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
