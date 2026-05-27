import { TRPCError } from "@trpc/server";
import * as argon2 from "argon2";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  ilike,
  isNull,
  ne,
  or,
  sql,
  type SQL,
} from "@repo/database";
import { db } from "@repo/database";
import {
  fieldOptions,
  formFields,
  formPages,
  formPublicStats,
  formVersions,
  forms,
  users,
  type FieldOption,
  type Form,
  type FormField,
  type FormPage,
} from "@repo/database/schema";
import type { FieldOutput } from "../form-fields/model";
import { badRequest, conflict, forbidden, notFound } from "../utils/errors";
import { createPaginationMeta } from "../utils/pagination";
import { appendSlugSuffix, slugify } from "../utils/slug";
import { writeAuditLog } from "../audit";
import {
  type CloneFormInput,
  cloneFormInput,
  type CreateFormInput,
  createFormInput,
  type FormIdInput,
  formIdInput,
  type FormOutput,
  type FormSlugInput,
  formSlugInput,
  type FormStatus,
  type FormVisibility,
  type ListPublicFormsInput,
  listPublicFormsInput,
  type ListUserFormsInput,
  listUserFormsInput,
  type PublishFormInput,
  publishFormInput,
  type UpdateFormInput,
  updateFormInput,
  type UpdateFormVisibilityInput,
  updateFormVisibilityInput,
} from "./model";

type FormFieldWithOptions = FormField & { options: FieldOption[] };
type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete">;

interface FormDetail {
  form: FormOutput;
  pages: FormPage[];
  fields: FieldOutput[];
}

interface SnapshotField {
  id: string;
  key: string;
  type: string;
  label: string;
  required: boolean;
  order: number;
  pageId: string | null;
  validationRules: unknown;
  options: Array<{ label: string; value: string; order: number }>;
}

export class FormsService {
  async createForm(ownerId: string, payload: CreateFormInput): Promise<FormOutput> {
    const input = createFormInput.parse(payload);
    const slug = await this.generateUniqueSlug(input.slug ?? input.title);
    const responseSettings = input.responseSettings ?? {};
    let passwordHash: string | null = null;
    if (responseSettings.password) {
      passwordHash = await argon2.hash(responseSettings.password, {
        type: argon2.argon2id,
        memoryCost: 65536,
        timeCost: 3,
        parallelism: 4,
      });
    }

    return db.transaction(async (tx) => {
      const [form] = await tx
        .insert(forms)
        .values({
          ownerId,
          title: input.title,
          description: input.description ?? null,
          slug,
          visibility: input.visibility,
          themeId: input.themeId ?? null,
          themeConfig: input.themeConfig,
          settingsConfig: input.settingsConfig,
          publicMetadata: input.publicMetadata,
          responseConfig: input.responseConfig,
          securityConfig: input.securityConfig,
          expiresAt: responseSettings.expiresAt ?? null,
          responseLimit: responseSettings.responseLimit ?? null,
          allowMultipleSubmissions: responseSettings.allowMultipleSubmissions ?? true,
          collectEmail: responseSettings.collectEmail ?? false,
          showProgressBar: responseSettings.showProgressBar ?? true,
          passwordHash,
          isTemplate: input.isTemplate,
          featuredRank: input.featuredRank ?? null,
        })
        .returning();

      if (!form)
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create form" });

      await tx.insert(formPublicStats).values({ formId: form.id }).onConflictDoNothing();

      return this.serializeForm(form);
    });
  }

  async updateForm(ownerId: string, payload: UpdateFormInput): Promise<FormOutput> {
    const input = updateFormInput.parse(payload);
    const form = await this.validateEditableOwnership(ownerId, input.id);
    const responseSettings = input.responseSettings ?? {};
    const slug = input.slug ? await this.generateUniqueSlug(input.slug, input.id) : undefined;

    let passwordHash: string | null | undefined = undefined;
    if (responseSettings.password !== undefined) {
      passwordHash = responseSettings.password
        ? await argon2.hash(responseSettings.password, {
            type: argon2.argon2id,
            memoryCost: 65536,
            timeCost: 3,
            parallelism: 4,
          })
        : null;
    }

    const isPublished = form.status === "published";

    const [updated] = await db
      .update(forms)
      .set({
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(slug !== undefined ? { slug } : {}),
        ...(input.visibility !== undefined ? { visibility: input.visibility } : {}),
        ...(input.themeId !== undefined ? { themeId: input.themeId } : {}),
        ...(input.themeConfig !== undefined ? { themeConfig: input.themeConfig } : {}),
        ...(input.settingsConfig !== undefined ? { settingsConfig: input.settingsConfig } : {}),
        ...(input.publicMetadata !== undefined ? { publicMetadata: input.publicMetadata } : {}),
        ...(input.responseConfig !== undefined ? { responseConfig: input.responseConfig } : {}),
        ...(input.securityConfig !== undefined ? { securityConfig: input.securityConfig } : {}),
        ...(passwordHash !== undefined ? { passwordHash } : {}),
        ...(responseSettings.expiresAt !== undefined
          ? { expiresAt: responseSettings.expiresAt }
          : {}),
        ...(responseSettings.responseLimit !== undefined
          ? { responseLimit: responseSettings.responseLimit }
          : {}),
        ...(responseSettings.allowMultipleSubmissions !== undefined
          ? { allowMultipleSubmissions: responseSettings.allowMultipleSubmissions }
          : {}),
        ...(responseSettings.collectEmail !== undefined
          ? { collectEmail: responseSettings.collectEmail }
          : {}),
        ...(responseSettings.showProgressBar !== undefined
          ? { showProgressBar: responseSettings.showProgressBar }
          : {}),
        ...(input.isTemplate !== undefined ? { isTemplate: input.isTemplate } : {}),
        ...(input.featuredRank !== undefined ? { featuredRank: input.featuredRank } : {}),
        ...(isPublished ? { status: "draft", publishedAt: null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(forms.id, form.id))
      .returning();

    if (!updated) throw notFound("Form not found");
    return this.serializeForm(updated);
  }

  async deleteForm(ownerId: string, payload: FormIdInput): Promise<{ success: true }> {
    const input = formIdInput.parse(payload);
    await this.validateOwnership(ownerId, input.id, { includeDeleted: false });

    await db.transaction(async (tx) => {
      await tx
        .update(forms)
        .set({
          deletedAt: new Date(),
          status: "draft",
          publishedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(forms.id, input.id));

      await writeAuditLog(tx, {
        actorUserId: ownerId,
        entityType: "form",
        entityId: input.id,
        action: "form.delete",
      });
    });

    return { success: true };
  }

  async restoreForm(ownerId: string, payload: FormIdInput): Promise<FormOutput> {
    const input = formIdInput.parse(payload);
    const form = await this.validateOwnership(ownerId, input.id, { includeDeleted: true });

    if (!form.deletedAt) throw badRequest("Form is not deleted");

    const [restored] = await db
      .update(forms)
      .set({
        deletedAt: null,
        status: form.archivedAt ? "archived" : "draft",
        updatedAt: new Date(),
      })
      .where(eq(forms.id, input.id))
      .returning();

    if (!restored) throw notFound("Form not found");
    return this.serializeForm(restored);
  }

  async cloneForm(ownerId: string, payload: CloneFormInput): Promise<FormOutput> {
    const input = cloneFormInput.parse(payload);
    const [source] = await db
      .select()
      .from(forms)
      .where(and(eq(forms.id, input.id), isNull(forms.deletedAt)))
      .limit(1);

    if (!source) throw notFound("Form not found");
    if (source.ownerId !== ownerId && !source.isTemplate) {
      const [user] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, ownerId))
        .limit(1);
      if (user?.role !== "admin") {
        throw forbidden("You do not have access to this form");
      }
    }

    const slug = await this.generateUniqueSlug(input.slug ?? `${source.slug}-copy`);
    const title = input.title ?? (source.isTemplate ? source.title : `${source.title} Copy`);

    return db.transaction(async (tx) => {
      const [clone] = await tx
        .insert(forms)
        .values({
          ownerId,
          themeId: source.themeId,
          title,
          description: source.description,
          slug,
          status: "draft",
          visibility: input.visibility,
          expiresAt: source.expiresAt,
          responseLimit: source.responseLimit,
          allowMultipleSubmissions: source.allowMultipleSubmissions,
          collectEmail: source.collectEmail,
          showProgressBar: source.showProgressBar,
          settingsConfig: source.settingsConfig,
          themeConfig: source.themeConfig,
          publicMetadata: source.publicMetadata,
          responseConfig: source.responseConfig,
          securityConfig: source.securityConfig,
          isTemplate: false,
        })
        .returning();

      if (!clone)
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to clone form" });

      await tx.insert(formPublicStats).values({ formId: clone.id }).onConflictDoNothing();

      const pages = await tx
        .select()
        .from(formPages)
        .where(eq(formPages.formId, source.id))
        .orderBy(asc(formPages.pageOrder));

      const pageIdMap = new Map<string, string>();
      for (const page of pages) {
        const [createdPage] = await tx
          .insert(formPages)
          .values({
            formId: clone.id,
            title: page.title,
            description: page.description,
            pageOrder: page.pageOrder,
          })
          .returning();

        if (createdPage) pageIdMap.set(page.id, createdPage.id);
      }

      const sourceFields = await this.getFieldRowsForForm(source.id, tx);
      for (const field of sourceFields) {
        const [createdField] = await tx
          .insert(formFields)
          .values({
            formId: clone.id,
            pageId: field.pageId ? (pageIdMap.get(field.pageId) ?? null) : null,
            fieldKey: field.fieldKey,
            label: field.label,
            description: field.description,
            placeholder: field.placeholder,
            fieldType: field.fieldType,
            fieldOrder: field.fieldOrder,
            isRequired: field.isRequired,
            validationRules: field.validationRules,
            uiConfig: field.uiConfig,
            conditionalConfig: field.conditionalConfig,
            defaultValue: field.defaultValue,
          })
          .returning();

        if (createdField && field.options.length > 0) {
          await tx.insert(fieldOptions).values(
            field.options.map((option) => ({
              fieldId: createdField.id,
              label: option.label,
              value: option.value,
              optionOrder: option.optionOrder,
            })),
          );
        }
      }

      return this.serializeForm(clone);
    });
  }

  async archiveForm(ownerId: string, payload: FormIdInput): Promise<FormOutput> {
    const input = formIdInput.parse(payload);
    await this.validateOwnership(ownerId, input.id, { includeDeleted: false });

    const [archived] = await db
      .update(forms)
      .set({
        status: "archived",
        archivedAt: new Date(),
        publishedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(forms.id, input.id))
      .returning();

    if (!archived) throw notFound("Form not found");
    return this.serializeForm(archived);
  }

  async publishForm(ownerId: string, payload: PublishFormInput): Promise<FormOutput> {
    const input = publishFormInput.parse(payload);
    const form = await this.validateEditableOwnership(ownerId, input.id);
    const fields = await this.getFieldRowsForForm(form.id);

    if (!fields.some((field) => !["heading", "divider", "description"].includes(field.fieldType))) {
      throw badRequest("Add at least one answerable field before publishing");
    }

    const visibility =
      input.visibility ?? (form.visibility === "private" ? "unlisted" : form.visibility);
    return db.transaction(async (tx) => {
      const version = await this.createVersionSnapshot(form, fields, ownerId, tx);
      const [published] = await tx
        .update(forms)
        .set({
          status: "published",
          visibility,
          currentVersionId: version.id,
          publishedAt: new Date(),
          archivedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(forms.id, form.id))
        .returning();

      if (!published) throw notFound("Form not found");
      await tx.insert(formPublicStats).values({ formId: form.id }).onConflictDoNothing();

      await writeAuditLog(tx, {
        actorUserId: ownerId,
        entityType: "form",
        entityId: form.id,
        action: "form.publish",
      });

      return this.serializeForm(published);
    });
  }

  async unpublishForm(ownerId: string, payload: FormIdInput): Promise<FormOutput> {
    const input = formIdInput.parse(payload);
    await this.validateOwnership(ownerId, input.id, { includeDeleted: false });

    const [unpublished] = await db
      .update(forms)
      .set({
        status: "draft",
        publishedAt: null,
        updatedAt: new Date(),
      })
      .where(eq(forms.id, input.id))
      .returning();

    if (!unpublished) throw notFound("Form not found");
    return this.serializeForm(unpublished);
  }

  async updateVisibility(ownerId: string, payload: UpdateFormVisibilityInput): Promise<FormOutput> {
    const input = updateFormVisibilityInput.parse(payload);
    const form = await this.validateEditableOwnership(ownerId, input.id);

    if (form.status === "published" && input.visibility === "private") {
      throw badRequest("Published forms must be public or unlisted");
    }

    const [updated] = await db
      .update(forms)
      .set({ visibility: input.visibility, updatedAt: new Date() })
      .where(eq(forms.id, input.id))
      .returning();

    if (!updated) throw notFound("Form not found");
    return this.serializeForm(updated);
  }

  async getFormById(ownerId: string, payload: FormIdInput): Promise<FormDetail> {
    const input = formIdInput.parse(payload);
    const form = await this.validateOwnership(ownerId, input.id, { includeDeleted: false });
    return this.getFormDetail(form);
  }

  async previewForm(ownerId: string, payload: FormIdInput): Promise<FormDetail> {
    const input = formIdInput.parse(payload);
    const form = await this.validateOwnership(ownerId, input.id, { includeDeleted: false });
    if (form.status === "suspended") throw forbidden("This form is suspended");
    return this.getFormDetail(form);
  }

  async getFormBySlug(payload: FormSlugInput): Promise<FormDetail> {
    const input = formSlugInput.parse(payload);
    const [form] = await db.select().from(forms).where(eq(forms.slug, input.slug)).limit(1);

    if (!form) throw notFound("Form not found");
    this.validateVisibility(form);

    // If password-protected, verify!
    if (form.passwordHash) {
      if (!input.password) {
        // Return masked detail (no fields, no pages) so frontend shows password prompt
        return {
          form: this.serializeForm(form),
          pages: [],
          fields: [],
        };
      }

      const valid = await argon2.verify(form.passwordHash, input.password);
      if (!valid) {
        throw forbidden("Incorrect password");
      }
    }

    return this.getFormDetail(form);
  }

  async getUserForms(ownerId: string, payload: ListUserFormsInput) {
    const input = listUserFormsInput.parse(payload);
    const conditions = this.buildUserFormConditions(ownerId, input);
    const order = this.getUserSort(input.sortBy, input.sortDirection);

    const [totalRow] = await db
      .select({ total: count() })
      .from(forms)
      .where(and(...conditions));
    const items = await db
      .select()
      .from(forms)
      .where(and(...conditions))
      .orderBy(order)
      .limit(input.limit)
      .offset(input.offset);

    return {
      items: items.map((form) => this.serializeForm(form)),
      pagination: createPaginationMeta(input, totalRow?.total ?? 0),
    };
  }

  async listPublicForms(payload: ListPublicFormsInput) {
    const input = listPublicFormsInput.parse(payload);
    const now = new Date();
    const conditions: SQL[] = [
      eq(forms.status, "published"),
      isNull(forms.deletedAt),
      isNull(forms.archivedAt),
      or(isNull(forms.expiresAt), gt(forms.expiresAt, now)) as SQL,
    ];

    if (input.isTemplate) {
      conditions.push(eq(forms.isTemplate, true));
      conditions.push(or(eq(forms.visibility, "public"), eq(forms.visibility, "unlisted")) as SQL);
    } else {
      conditions.push(eq(forms.visibility, "public"));
      conditions.push(eq(forms.isTemplate, false));
    }

    if (input.search) {
      conditions.push(
        or(
          ilike(forms.title, `%${input.search}%`),
          ilike(forms.description, `%${input.search}%`),
        ) as SQL,
      );
    }

    if (input.category) {
      conditions.push(sql`lower(${forms.publicMetadata}->>'category') = lower(${input.category})`);
    }

    const [totalRow] = await db
      .select({ total: count() })
      .from(forms)
      .where(and(...conditions));
    const items = await db
      .select()
      .from(forms)
      .where(and(...conditions))
      .orderBy(this.getPublicSort(input.sortBy, input.sortDirection))
      .limit(input.limit)
      .offset(input.offset);

    return {
      items: items.map((form) => this.serializeForm(form)),
      pagination: createPaginationMeta(input, totalRow?.total ?? 0),
    };
  }

  async search(ownerId: string, payload: ListUserFormsInput) {
    return this.getUserForms(ownerId, payload);
  }

  async validateOwnership(
    ownerId: string,
    formId: string,
    options: { includeDeleted?: boolean } = {},
  ): Promise<Form> {
    const conditions: SQL[] = [eq(forms.id, formId)];
    if (!options.includeDeleted) conditions.push(isNull(forms.deletedAt));

    const [form] = await db
      .select()
      .from(forms)
      .where(and(...conditions))
      .limit(1);
    if (!form) throw notFound("Form not found");
    
    if (form.ownerId !== ownerId) {
      const [user] = await db
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, ownerId))
        .limit(1);
      if (user?.role !== "admin") {
        throw forbidden("You do not have access to this form");
      }
    }
    return form;
  }

  validateVisibility(form: Form): void {
    const now = new Date();

    if (form.deletedAt) throw notFound("Form not found");
    if (form.archivedAt || form.status === "archived") throw notFound("Form not found");
    if (form.status === "suspended") throw forbidden("This form is unavailable");
    if (form.status !== "published") throw notFound("Form is not published");
    if (form.visibility === "private") throw notFound("Form is not publicly available");
    if (form.expiresAt && form.expiresAt <= now) throw forbidden("This form has expired");
    if (form.responseLimit !== null && form.responseCount >= form.responseLimit) {
      throw forbidden("This form is no longer accepting responses");
    }
  }

  async generateUniqueSlug(input: string, excludeFormId?: string): Promise<string> {
    const baseSlug = slugify(input).slice(0, 160);
    let candidate = baseSlug;
    let suffix = 2;

    while (await this.slugExists(candidate, excludeFormId)) {
      candidate = appendSlugSuffix(baseSlug, suffix);
      suffix += 1;
      if (suffix > 500) throw conflict("Unable to generate a unique slug");
    }

    return candidate;
  }

  private async validateEditableOwnership(ownerId: string, formId: string): Promise<Form> {
    const form = await this.validateOwnership(ownerId, formId, { includeDeleted: false });
    if (form.status === "suspended") throw forbidden("Suspended forms cannot be edited");
    if (form.status === "archived" || form.archivedAt)
      throw forbidden("Archived forms cannot be edited");
    return form;
  }

  private async slugExists(slug: string, excludeFormId?: string): Promise<boolean> {
    const conditions: SQL[] = [eq(forms.slug, slug)];
    if (excludeFormId) conditions.push(ne(forms.id, excludeFormId));

    const [existing] = await db
      .select({ id: forms.id })
      .from(forms)
      .where(and(...conditions))
      .limit(1);
    return Boolean(existing);
  }

  private buildUserFormConditions(ownerId: string, input: ListUserFormsInput): SQL[] {
    const conditions: SQL[] = [eq(forms.ownerId, ownerId)];

    if (!input.includeDeleted) conditions.push(isNull(forms.deletedAt));
    if (!input.includeArchived) conditions.push(ne(forms.status, "archived"));
    if (input.status) conditions.push(eq(forms.status, input.status));
    if (input.visibility) conditions.push(eq(forms.visibility, input.visibility));
    if (input.search) {
      conditions.push(
        or(
          ilike(forms.title, `%${input.search}%`),
          ilike(forms.description, `%${input.search}%`),
        ) as SQL,
      );
    }

    return conditions;
  }

  private getUserSort(sortBy: ListUserFormsInput["sortBy"], direction: "asc" | "desc") {
    const column =
      sortBy === "createdAt"
        ? forms.createdAt
        : sortBy === "publishedAt"
          ? forms.publishedAt
          : sortBy === "title"
            ? forms.title
            : sortBy === "responseCount"
              ? forms.responseCount
              : forms.updatedAt;

    return direction === "asc" ? asc(column) : desc(column);
  }

  private getPublicSort(sortBy: ListPublicFormsInput["sortBy"], direction: "asc" | "desc") {
    const column =
      sortBy === "title"
        ? forms.title
        : sortBy === "responseCount"
          ? forms.responseCount
          : forms.publishedAt;

    return direction === "asc" ? asc(column) : desc(column);
  }

  private async getFormDetail(form: Form): Promise<FormDetail> {
    const [pages, fields] = await Promise.all([
      db
        .select()
        .from(formPages)
        .where(eq(formPages.formId, form.id))
        .orderBy(asc(formPages.pageOrder)),
      this.getFieldRowsForForm(form.id),
    ]);

    return {
      form: this.serializeForm(form),
      pages,
      fields: fields.map((field) => this.serializeField(field)),
    };
  }

  private async getFieldRowsForForm(
    formId: string,
    executor: DbExecutor = db,
  ): Promise<FormFieldWithOptions[]> {
    const rows = await executor
      .select({ field: formFields, option: fieldOptions })
      .from(formFields)
      .leftJoin(fieldOptions, eq(fieldOptions.fieldId, formFields.id))
      .where(eq(formFields.formId, formId))
      .orderBy(asc(formFields.fieldOrder), asc(fieldOptions.optionOrder));

    const grouped = new Map<string, FormFieldWithOptions>();

    for (const row of rows) {
      const existing = grouped.get(row.field.id);
      if (existing) {
        if (row.option) existing.options.push(row.option);
        continue;
      }

      grouped.set(row.field.id, {
        ...row.field,
        options: row.option ? [row.option] : [],
      });
    }

    return [...grouped.values()];
  }

  private async createVersionSnapshot(
    form: Form,
    fields: FormFieldWithOptions[],
    ownerId: string,
    executor: DbExecutor = db,
  ) {
    const [versionRow] = await executor
      .select({ nextVersion: count() })
      .from(formVersions)
      .where(eq(formVersions.formId, form.id));

    const versionNumber = (versionRow?.nextVersion ?? 0) + 1;
    const snapshotFields: SnapshotField[] = fields.map((field) => ({
      id: field.id,
      key: field.fieldKey,
      type: field.fieldType,
      label: field.label,
      required: field.isRequired,
      order: field.fieldOrder,
      pageId: field.pageId,
      validationRules: field.validationRules,
      options: field.options.map((option) => ({
        label: option.label,
        value: option.value,
        order: option.optionOrder,
      })),
    }));

    const [version] = await executor
      .insert(formVersions)
      .values({
        formId: form.id,
        versionNumber,
        createdBy: ownerId,
        schemaSnapshot: {
          form: {
            id: form.id,
            title: form.title,
            slug: form.slug,
            visibility: form.visibility,
            settings: form.settingsConfig,
            theme: form.themeConfig,
            response: form.responseConfig,
          },
          fields: snapshotFields,
          pages: [],
        },
      })
      .returning();

    if (!version)
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Failed to create form version",
      });
    return version;
  }

  private serializeForm(form: Form): FormOutput {
    return {
      id: form.id,
      ownerId: form.ownerId,
      currentVersionId: form.currentVersionId,
      themeId: form.themeId,
      title: form.title,
      description: form.description,
      slug: form.slug,
      status: form.status as FormStatus,
      visibility: form.visibility as FormVisibility,
      expiresAt: form.expiresAt,
      responseLimit: form.responseLimit,
      responseCount: form.responseCount,
      allowMultipleSubmissions: form.allowMultipleSubmissions,
      collectEmail: form.collectEmail,
      showProgressBar: form.showProgressBar,
      settingsConfig: form.settingsConfig,
      themeConfig: form.themeConfig,
      publicMetadata: form.publicMetadata,
      responseConfig: form.responseConfig,
      securityConfig: form.securityConfig,
      hasPassword: Boolean(form.passwordHash),
      isTemplate: form.isTemplate,
      featuredRank: form.featuredRank,
      publishedAt: form.publishedAt,
      archivedAt: form.archivedAt,
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
      deletedAt: form.deletedAt,
    };
  }

  private serializeField(field: FormFieldWithOptions): FieldOutput {
    return {
      id: field.id,
      formId: field.formId,
      pageId: field.pageId,
      fieldKey: field.fieldKey,
      label: field.label,
      description: field.description,
      placeholder: field.placeholder,
      fieldType: field.fieldType,
      fieldOrder: field.fieldOrder,
      isRequired: field.isRequired,
      validationRules: this.toRecordOrNull(field.validationRules),
      uiConfig: this.toRecordOrNull(field.uiConfig),
      conditionalConfig: this.toRecordOrNull(field.conditionalConfig),
      defaultValue: field.defaultValue ?? null,
      createdAt: field.createdAt,
      updatedAt: field.updatedAt,
      options: field.options.map((option) => ({
        id: option.id,
        fieldId: option.fieldId,
        label: option.label,
        value: option.value,
        optionOrder: option.optionOrder,
        createdAt: option.createdAt,
      })),
    };
  }

  private toRecordOrNull(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  }
}

export const formsService = new FormsService();
export default FormsService;
