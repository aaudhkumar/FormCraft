import { z } from "zod";

export const FORM_STATUSES = ["draft", "published", "archived", "suspended"] as const;
export const FORM_VISIBILITIES = ["public", "unlisted", "private"] as const;

export const formStatusSchema = z.enum(FORM_STATUSES);
export const formVisibilitySchema = z.enum(FORM_VISIBILITIES);
export const publishVisibilitySchema = z.enum(["public", "unlisted"]);

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Slug must be at least 3 characters")
  .max(160, "Slug must be at most 160 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens only");

export const uuidSchema = z.string().uuid();

export const jsonConfigSchema = z.record(z.string(), z.unknown());

export const paginationInput = z
  .object({
    limit: z.number().int().min(1).max(100).default(20),
    offset: z.number().int().min(0).default(0),
  })
  .strict();

export const formSortSchema = z.enum([
  "createdAt",
  "updatedAt",
  "publishedAt",
  "title",
  "responseCount",
]);
export const sortDirectionSchema = z.enum(["asc", "desc"]);

export const responseSettingsInput = z
  .object({
    allowMultipleSubmissions: z.boolean().optional(),
    collectEmail: z.boolean().optional(),
    showProgressBar: z.boolean().optional(),
    responseLimit: z.number().int().positive().nullable().optional(),
    expiresAt: z.coerce.date().nullable().optional(),
    password: z.string().nullable().optional(),
  })
  .strict();

export const publicMetadataInput = z
  .object({
    seoTitle: z.string().trim().max(120).optional(),
    seoDescription: z.string().trim().max(240).optional(),
    category: z.string().trim().max(80).optional(),
    coverImageUrl: z.string().url().max(2048).optional(),
    tags: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  })
  .catchall(z.unknown());

export const createFormInput = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(255),
    description: z.string().trim().max(5000).nullable().optional(),
    slug: slugSchema.optional(),
    visibility: formVisibilitySchema.default("private"),
    themeId: uuidSchema.nullable().optional(),
    themeConfig: jsonConfigSchema.default({}),
    settingsConfig: jsonConfigSchema.default({}),
    publicMetadata: publicMetadataInput.default({}),
    responseConfig: jsonConfigSchema.default({}),
    securityConfig: jsonConfigSchema.default({}),
    responseSettings: responseSettingsInput.optional(),
    isTemplate: z.boolean().default(false),
    featuredRank: z.number().int().positive().nullable().optional(),
  })
  .strict();

export const updateFormInput = createFormInput
  .partial()
  .extend({
    id: uuidSchema,
  })
  .strict();

export const formIdInput = z
  .object({
    id: uuidSchema,
  })
  .strict();

export const formSlugInput = z
  .object({
    slug: slugSchema,
    password: z.string().optional(),
  })
  .strict();

export const cloneFormInput = z
  .object({
    id: uuidSchema,
    title: z.string().trim().min(1).max(255).optional(),
    slug: slugSchema.optional(),
    visibility: formVisibilitySchema.default("private"),
  })
  .strict();

export const publishFormInput = z
  .object({
    id: uuidSchema,
    visibility: publishVisibilitySchema.optional(),
  })
  .strict();

export const updateFormVisibilityInput = z
  .object({
    id: uuidSchema,
    visibility: formVisibilitySchema,
  })
  .strict();

export const listUserFormsInput = paginationInput
  .extend({
    status: formStatusSchema.optional(),
    visibility: formVisibilitySchema.optional(),
    search: z.string().trim().min(1).max(120).optional(),
    includeArchived: z.boolean().default(false),
    includeDeleted: z.boolean().default(false),
    sortBy: formSortSchema.default("updatedAt"),
    sortDirection: sortDirectionSchema.default("desc"),
  })
  .strict();

export const listPublicFormsInput = paginationInput
  .extend({
    search: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    sortBy: z.enum(["publishedAt", "responseCount", "title"]).default("publishedAt"),
    sortDirection: sortDirectionSchema.default("desc"),
    isTemplate: z.boolean().optional(),
  })
  .strict();

export const searchFormsInput = listUserFormsInput.extend({
  search: z.string().trim().min(1).max(120),
});

export const formOutput = z.object({
  id: uuidSchema,
  ownerId: uuidSchema,
  currentVersionId: uuidSchema.nullable(),
  themeId: uuidSchema.nullable(),
  title: z.string(),
  description: z.string().nullable(),
  slug: z.string(),
  status: formStatusSchema,
  visibility: formVisibilitySchema,
  expiresAt: z.date().nullable(),
  responseLimit: z.number().nullable(),
  responseCount: z.number(),
  allowMultipleSubmissions: z.boolean(),
  collectEmail: z.boolean(),
  showProgressBar: z.boolean(),
  settingsConfig: jsonConfigSchema,
  themeConfig: jsonConfigSchema,
  publicMetadata: jsonConfigSchema,
  responseConfig: jsonConfigSchema,
  securityConfig: jsonConfigSchema,
  hasPassword: z.boolean(),
  isTemplate: z.boolean(),
  featuredRank: z.number().nullable(),
  publishedAt: z.date().nullable(),
  archivedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  deletedAt: z.date().nullable(),
});

export const listFormsOutput = z.object({
  items: z.array(formOutput),
  pagination: z.object({
    limit: z.number(),
    offset: z.number(),
    total: z.number(),
    hasMore: z.boolean(),
  }),
});

export const formPageOutput = z.object({
  id: uuidSchema,
  formId: uuidSchema,
  title: z.string(),
  description: z.string().nullable(),
  pageOrder: z.number(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type FormStatus = z.infer<typeof formStatusSchema>;
export type FormVisibility = z.infer<typeof formVisibilitySchema>;
export type CreateFormInput = z.infer<typeof createFormInput>;
export type UpdateFormInput = z.infer<typeof updateFormInput>;
export type FormIdInput = z.infer<typeof formIdInput>;
export type FormSlugInput = z.infer<typeof formSlugInput>;
export type CloneFormInput = z.infer<typeof cloneFormInput>;
export type PublishFormInput = z.infer<typeof publishFormInput>;
export type UpdateFormVisibilityInput = z.infer<typeof updateFormVisibilityInput>;
export type ListUserFormsInput = z.infer<typeof listUserFormsInput>;
export type ListPublicFormsInput = z.infer<typeof listPublicFormsInput>;
export type FormOutput = z.infer<typeof formOutput>;
