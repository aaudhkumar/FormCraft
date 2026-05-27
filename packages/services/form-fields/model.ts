import { z } from "zod";

export const FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
  "checkbox",
  "rating",
  "date",
  "phone",
  "url",
  "file_upload",
  "dropdown",
  "password",
  "heading",
  "divider",
  "description",
] as const;

export const OPTION_FIELD_TYPES = [
  "single_select",
  "multi_select",
  "checkbox",
  "dropdown",
] as const;
export const LAYOUT_FIELD_TYPES = ["heading", "divider", "description"] as const;
export const ANSWER_FIELD_TYPES = FIELD_TYPES.filter(
  (fieldType) => !LAYOUT_FIELD_TYPES.includes(fieldType as (typeof LAYOUT_FIELD_TYPES)[number]),
);

export const fieldTypeSchema = z.enum(FIELD_TYPES);
export const uuidSchema = z.string().uuid();

export const fieldKeySchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(120)
  .regex(/^[a-z][a-z0-9_]*$/, "Field keys must start with a letter and use snake_case");

export const fieldValidationRulesInput = z
  .object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().positive().optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    regex: z.string().max(500).optional(),
    regexMessage: z.string().max(255).optional(),
    minSelections: z.number().int().min(0).optional(),
    maxSelections: z.number().int().positive().optional(),
    minDate: z.coerce.date().optional(),
    maxDate: z.coerce.date().optional(),
    ratingScale: z.number().int().min(2).max(10).optional(),
    allowedMimeTypes: z.array(z.string().trim().min(1).max(120)).max(30).optional(),
    maxFileSizeMb: z.number().positive().max(100).optional(),
  })
  .catchall(z.unknown());

export const fieldUiConfigInput = z
  .object({
    helperText: z.string().trim().max(500).optional(),
    width: z.enum(["full", "half"]).optional(),
    rows: z.number().int().min(2).max(20).optional(),
    prefix: z.string().trim().max(20).optional(),
    suffix: z.string().trim().max(20).optional(),
    randomizeOptions: z.boolean().optional(),
    ratingIcon: z.string().trim().max(40).optional(),
  })
  .catchall(z.unknown());

export const conditionalRuleInput = z
  .object({
    sourceFieldId: uuidSchema.optional(),
    sourceFieldKey: fieldKeySchema.optional(),
    operator: z.enum(["equals", "not_equals", "contains", "greater_than", "less_than"]),
    value: z.unknown(),
    action: z.enum(["show", "hide", "require", "skip_to_page"]),
    targetPageId: uuidSchema.optional(),
  })
  .strict();

export const conditionalConfigInput = z
  .object({
    rules: z.array(conditionalRuleInput).max(50).default([]),
    logic: z.enum(["all", "any"]).default("all"),
  })
  .catchall(z.unknown());

export const fieldOptionInput = z
  .object({
    id: uuidSchema.optional(),
    label: z.string().trim().min(1).max(255),
    value: z
      .string()
      .trim()
      .min(1)
      .max(255)
      .regex(/^[a-zA-Z0-9_.:\-]+$/, "Option values must be URL/API friendly")
      .optional(),
    optionOrder: z.number().int().min(0).optional(),
  })
  .strict();

export const createFieldInput = z
  .object({
    formId: uuidSchema,
    pageId: uuidSchema.nullable().optional(),
    fieldKey: fieldKeySchema.optional(),
    label: z.string().trim().min(1).max(255),
    description: z.string().trim().max(1000).nullable().optional(),
    placeholder: z.string().trim().max(500).nullable().optional(),
    helperText: z.string().trim().max(500).optional(),
    fieldType: fieldTypeSchema,
    fieldOrder: z.number().int().min(0).optional(),
    isRequired: z.boolean().default(false),
    validationRules: fieldValidationRulesInput.default({}),
    uiConfig: fieldUiConfigInput.default({}),
    conditionalConfig: conditionalConfigInput.default({ rules: [], logic: "all" }),
    defaultValue: z.unknown().optional(),
    options: z.array(fieldOptionInput).max(200).default([]),
  })
  .strict();

export const updateFieldInput = createFieldInput
  .partial()
  .extend({
    id: uuidSchema,
    formId: uuidSchema,
  })
  .strict();

export const fieldIdInput = z
  .object({
    id: uuidSchema,
    formId: uuidSchema,
  })
  .strict();

export const duplicateFieldInput = z
  .object({
    id: uuidSchema,
    formId: uuidSchema,
    fieldOrder: z.number().int().min(0).optional(),
  })
  .strict();

export const listFieldsInput = z
  .object({
    formId: uuidSchema,
  })
  .strict();

export const reorderFieldsInput = z
  .object({
    formId: uuidSchema,
    orderedFieldIds: z.array(uuidSchema).min(1).max(500),
  })
  .strict();

export const bulkCreateFieldsInput = z
  .object({
    formId: uuidSchema,
    fields: z
      .array(createFieldInput.omit({ formId: true }))
      .min(1)
      .max(100),
  })
  .strict();

export const fieldOptionOutput = z.object({
  id: uuidSchema,
  fieldId: uuidSchema,
  label: z.string(),
  value: z.string(),
  optionOrder: z.number(),
  createdAt: z.date(),
});

export const fieldOutput = z.object({
  id: uuidSchema,
  formId: uuidSchema,
  pageId: uuidSchema.nullable(),
  fieldKey: z.string(),
  label: z.string(),
  description: z.string().nullable(),
  placeholder: z.string().nullable(),
  fieldType: fieldTypeSchema,
  fieldOrder: z.number(),
  isRequired: z.boolean(),
  validationRules: z.record(z.string(), z.unknown()).nullable(),
  uiConfig: z.record(z.string(), z.unknown()).nullable(),
  conditionalConfig: z.record(z.string(), z.unknown()).nullable(),
  defaultValue: z.unknown().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  options: z.array(fieldOptionOutput),
});

export type FieldType = z.infer<typeof fieldTypeSchema>;
export type CreateFieldInput = z.infer<typeof createFieldInput>;
export type UpdateFieldInput = z.infer<typeof updateFieldInput>;
export type FieldIdInput = z.infer<typeof fieldIdInput>;
export type DuplicateFieldInput = z.infer<typeof duplicateFieldInput>;
export type ListFieldsInput = z.infer<typeof listFieldsInput>;
export type ReorderFieldsInput = z.infer<typeof reorderFieldsInput>;
export type BulkCreateFieldsInput = z.infer<typeof bulkCreateFieldsInput>;
export type FieldOutput = z.infer<typeof fieldOutput>;
