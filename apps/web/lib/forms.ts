import type { BuilderField, FieldType } from "~/hooks/forms/use-form-fields";

export const fieldTypeLabels: Record<FieldType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  single_select: "Single select",
  multi_select: "Multi select",
  checkbox: "Checkbox",
  rating: "Rating",
  date: "Date",
  phone: "Phone",
  url: "URL",
  file_upload: "File upload",
  dropdown: "Dropdown",
  password: "Password",
  heading: "Heading",
  divider: "Divider",
  description: "Description",
};

export const supportedBuilderFieldTypes: FieldType[] = [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
  "checkbox",
  "dropdown",
  "rating",
  "date",
];

export function getFieldHelper(field: BuilderField) {
  const helper = field.uiConfig?.helperText;
  return typeof helper === "string" ? helper : "";
}

export function getPublicFormUrl(slug: string) {
  if (typeof window === "undefined") return `/f/${slug}`;
  return `${window.location.origin}/f/${slug}`;
}

export function getFormStatusTone(status: string) {
  if (status === "published") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (status === "archived") return "border-zinc-200 bg-zinc-100 text-zinc-600";
  if (status === "suspended") return "border-red-200 bg-red-50 text-red-700";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

export function getVisibilityTone(visibility: string) {
  if (visibility === "public") return "border-blue-200 bg-blue-50 text-blue-700";
  if (visibility === "unlisted") return "border-violet-200 bg-violet-50 text-violet-700";
  return "border-zinc-200 bg-zinc-100 text-zinc-600";
}
