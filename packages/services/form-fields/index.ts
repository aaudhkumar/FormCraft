import { TRPCError } from "@trpc/server";
import { and, asc, eq, isNull, sql, type SQL } from "@repo/database";
import { db } from "@repo/database";
import {
  fieldOptions,
  formFields,
  forms,
  users,
  type FieldOption,
  type FormField,
} from "@repo/database/schema";
import { badRequest, forbidden, notFound } from "../utils/errors";
import { makeFieldKey, slugify } from "../utils/slug";
import {
  ANSWER_FIELD_TYPES,
  OPTION_FIELD_TYPES,
  type BulkCreateFieldsInput,
  bulkCreateFieldsInput,
  type CreateFieldInput,
  createFieldInput,
  type DuplicateFieldInput,
  duplicateFieldInput,
  type FieldIdInput,
  fieldIdInput,
  type FieldOutput,
  type FieldType,
  type ListFieldsInput,
  listFieldsInput,
  type ReorderFieldsInput,
  reorderFieldsInput,
  type UpdateFieldInput,
  updateFieldInput,
} from "./model";

type FieldWithOptions = FormField & { options: FieldOption[] };
type DbExecutor = Pick<typeof db, "select" | "insert" | "update" | "delete">;
type NormalizedOption = {
  id?: string;
  label: string;
  value: string;
  optionOrder: number;
};
type NormalizedFieldData = Omit<CreateFieldInput, "options"> & {
  fieldKey: string;
  fieldOrder: number;
  options: NormalizedOption[];
};

const OPTION_TYPES = new Set<FieldType>(OPTION_FIELD_TYPES);
const ANSWER_TYPES = new Set<FieldType>(ANSWER_FIELD_TYPES as FieldType[]);

export class FormFieldsService {
  async createField(ownerId: string, payload: CreateFieldInput): Promise<FieldOutput> {
    const input = createFieldInput.parse(payload);
    const normalized = await this.normalizeFieldData(ownerId, input);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);

      const [field] = await tx
        .insert(formFields)
        .values({
          formId: normalized.formId,
          pageId: normalized.pageId,
          fieldKey: normalized.fieldKey,
          label: normalized.label,
          description: normalized.description,
          placeholder: normalized.placeholder,
          fieldType: normalized.fieldType,
          fieldOrder: normalized.fieldOrder,
          isRequired: normalized.isRequired,
          validationRules: normalized.validationRules,
          uiConfig: normalized.uiConfig,
          conditionalConfig: normalized.conditionalConfig,
          defaultValue: normalized.defaultValue,
        })
        .returning();

      if (!field)
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Failed to create field" });

      if (normalized.options.length > 0) {
        await tx.insert(fieldOptions).values(
          normalized.options.map((option) => ({
            fieldId: field.id,
            label: option.label,
            value: option.value,
            optionOrder: option.optionOrder,
          })),
        );
      }

      await this.touchForm(input.formId, tx);
      return this.getFieldByIdOrThrow(field.id, tx);
    });
  }

  async updateField(ownerId: string, payload: UpdateFieldInput): Promise<FieldOutput> {
    const input = updateFieldInput.parse(payload);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);
      const existing = await this.getOwnedFieldOrThrow(ownerId, input.formId, input.id, tx);
      const normalized = await this.normalizeFieldData(ownerId, {
        formId: input.formId,
        pageId: input.pageId ?? existing.pageId,
        fieldKey: input.fieldKey ?? existing.fieldKey,
        label: input.label ?? existing.label,
        description: input.description ?? existing.description,
        placeholder: input.placeholder ?? existing.placeholder,
        fieldType: input.fieldType ?? existing.fieldType,
        fieldOrder: input.fieldOrder ?? existing.fieldOrder,
        isRequired: input.isRequired ?? existing.isRequired,
        validationRules: input.validationRules ?? this.toRecord(existing.validationRules),
        uiConfig: {
          ...this.toRecord(existing.uiConfig),
          ...(input.uiConfig ?? {}),
          ...(input.helperText ? { helperText: input.helperText } : {}),
        },
        conditionalConfig:
          input.conditionalConfig ?? this.toConditionalConfig(existing.conditionalConfig),
        defaultValue: input.defaultValue ?? existing.defaultValue ?? undefined,
        options: input.options ?? [],
      });

      const [field] = await tx
        .update(formFields)
        .set({
          pageId: normalized.pageId,
          fieldKey: normalized.fieldKey,
          label: normalized.label,
          description: normalized.description,
          placeholder: normalized.placeholder,
          fieldType: normalized.fieldType,
          fieldOrder: normalized.fieldOrder,
          isRequired: normalized.isRequired,
          validationRules: normalized.validationRules,
          uiConfig: normalized.uiConfig,
          conditionalConfig: normalized.conditionalConfig,
          defaultValue: normalized.defaultValue,
          updatedAt: new Date(),
        })
        .where(eq(formFields.id, input.id))
        .returning();

      if (!field) throw notFound("Field not found");

      if (input.options) {
        await tx.delete(fieldOptions).where(eq(fieldOptions.fieldId, input.id));
        if (normalized.options.length > 0) {
          await tx.insert(fieldOptions).values(
            normalized.options.map((option) => ({
              fieldId: input.id,
              label: option.label,
              value: option.value,
              optionOrder: option.optionOrder,
            })),
          );
        }
      }

      await this.touchForm(input.formId, tx);
      return this.getFieldByIdOrThrow(input.id, tx);
    });
  }

  async deleteField(ownerId: string, payload: FieldIdInput): Promise<{ success: true }> {
    const input = fieldIdInput.parse(payload);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);
      await this.getOwnedFieldOrThrow(ownerId, input.formId, input.id, tx);
      await tx.delete(formFields).where(eq(formFields.id, input.id));
      await this.compactFieldOrder(input.formId, tx);
      await this.touchForm(input.formId, tx);
      return { success: true };
    });
  }

  async duplicateField(ownerId: string, payload: DuplicateFieldInput): Promise<FieldOutput> {
    const input = duplicateFieldInput.parse(payload);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);
      const source = await this.getOwnedFieldOrThrow(ownerId, input.formId, input.id, tx);
      const sourceWithOptions = await this.getFieldByIdOrThrow(source.id, tx);
      const nextOrder = input.fieldOrder ?? (await this.getNextFieldOrder(input.formId, tx));
      const fieldKey = await this.generateUniqueFieldKey(
        input.formId,
        `${source.fieldKey}_copy`,
        tx,
      );

      const [field] = await tx
        .insert(formFields)
        .values({
          formId: source.formId,
          pageId: source.pageId,
          fieldKey,
          label: `${source.label} Copy`.slice(0, 255),
          description: source.description,
          placeholder: source.placeholder,
          fieldType: source.fieldType,
          fieldOrder: nextOrder,
          isRequired: source.isRequired,
          validationRules: source.validationRules,
          uiConfig: source.uiConfig,
          conditionalConfig: source.conditionalConfig,
          defaultValue: source.defaultValue,
        })
        .returning();

      if (!field)
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to duplicate field",
        });

      if (sourceWithOptions.options.length > 0) {
        await tx.insert(fieldOptions).values(
          sourceWithOptions.options.map((option) => ({
            fieldId: field.id,
            label: option.label,
            value: option.value,
            optionOrder: option.optionOrder,
          })),
        );
      }

      await this.touchForm(input.formId, tx);
      return this.getFieldByIdOrThrow(field.id, tx);
    });
  }

  async reorderFields(ownerId: string, payload: ReorderFieldsInput): Promise<FieldOutput[]> {
    const input = reorderFieldsInput.parse(payload);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);

      const fields = await tx
        .select({ id: formFields.id })
        .from(formFields)
        .where(eq(formFields.formId, input.formId));

      const existingIds = new Set(fields.map((field) => field.id));
      const requestedIds = new Set(input.orderedFieldIds);

      if (
        existingIds.size !== requestedIds.size ||
        fields.some((field) => !requestedIds.has(field.id))
      ) {
        throw badRequest("Reorder must include every field exactly once");
      }

      for (const [index, fieldId] of input.orderedFieldIds.entries()) {
        await tx
          .update(formFields)
          .set({ fieldOrder: index, updatedAt: new Date() })
          .where(and(eq(formFields.id, fieldId), eq(formFields.formId, input.formId)));
      }

      await this.touchForm(input.formId, tx);
      return this.listFields(ownerId, input);
    });
  }

  async bulkCreateFields(ownerId: string, payload: BulkCreateFieldsInput): Promise<FieldOutput[]> {
    const input = bulkCreateFieldsInput.parse(payload);

    return db.transaction(async (tx) => {
      await this.validateEditableForm(ownerId, input.formId, tx);
      const created: FieldOutput[] = [];

      for (const field of input.fields) {
        const createdField = await this.createField(ownerId, { ...field, formId: input.formId });
        created.push(createdField);
      }

      return created;
    });
  }

  async listFields(ownerId: string, payload: ListFieldsInput): Promise<FieldOutput[]> {
    const input = listFieldsInput.parse(payload);
    await this.validateOwnership(ownerId, input.formId);
    return this.getFieldsForForm(input.formId);
  }

  async validateFieldConfig(input: CreateFieldInput | UpdateFieldInput): Promise<void> {
    const fieldType = input.fieldType;
    const options = input.options ?? [];
    const validationRules = input.validationRules ?? {};

    if (
      fieldType &&
      OPTION_TYPES.has(fieldType) &&
      fieldType !== "checkbox" &&
      options.length < 2
    ) {
      throw badRequest("Select and dropdown fields require at least two options");
    }

    if (fieldType && !OPTION_TYPES.has(fieldType) && options.length > 0) {
      throw badRequest(`${fieldType} fields cannot define options`);
    }

    if (fieldType && !ANSWER_TYPES.has(fieldType) && input.isRequired) {
      throw badRequest("Layout fields cannot be required");
    }

    if (typeof validationRules.regex === "string") {
      try {
        new RegExp(validationRules.regex);
      } catch {
        throw badRequest("Invalid regex validation rule");
      }
    }

    if (
      validationRules.minLength !== undefined &&
      validationRules.maxLength !== undefined &&
      validationRules.minLength > validationRules.maxLength
    ) {
      throw badRequest("minLength cannot be greater than maxLength");
    }

    if (
      validationRules.min !== undefined &&
      validationRules.max !== undefined &&
      validationRules.min > validationRules.max
    ) {
      throw badRequest("min cannot be greater than max");
    }

    if (
      validationRules.minSelections !== undefined &&
      validationRules.maxSelections !== undefined &&
      validationRules.minSelections > validationRules.maxSelections
    ) {
      throw badRequest("minSelections cannot be greater than maxSelections");
    }

    if (
      validationRules.minDate !== undefined &&
      validationRules.maxDate !== undefined &&
      validationRules.minDate > validationRules.maxDate
    ) {
      throw badRequest("minDate cannot be greater than maxDate");
    }
  }

  async normalizeFieldData(
    ownerId: string,
    payload: CreateFieldInput,
  ): Promise<NormalizedFieldData> {
    const input = createFieldInput.parse(payload);
    await this.validateFieldConfig(input);

    const fieldKey = await this.generateUniqueFieldKey(
      input.formId,
      input.fieldKey ?? makeFieldKey(input.label),
    );

    const fieldOrder = input.fieldOrder ?? (await this.getNextFieldOrder(input.formId));
    const uiConfig = input.helperText
      ? { ...input.uiConfig, helperText: input.helperText }
      : input.uiConfig;

    await this.validateOwnership(ownerId, input.formId);

    return {
      ...input,
      fieldKey,
      fieldOrder,
      isRequired: ANSWER_TYPES.has(input.fieldType) ? input.isRequired : false,
      uiConfig,
      options: this.normalizeOptions(input.options),
    };
  }

  private normalizeOptions(options: CreateFieldInput["options"]) {
    const seen = new Set<string>();

    return options.map((option, index) => {
      const value = option.value ?? slugify(option.label);
      if (seen.has(value)) throw badRequest(`Duplicate option value: ${value}`);
      seen.add(value);

      return {
        ...option,
        value,
        optionOrder: option.optionOrder ?? index,
      };
    });
  }

  private async validateOwnership(
    ownerId: string,
    formId: string,
    executor: DbExecutor = db,
  ): Promise<void> {
    const [form] = await executor
      .select({
        id: forms.id,
        ownerId: forms.ownerId,
        deletedAt: forms.deletedAt,
      })
      .from(forms)
      .where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
      .limit(1);

    if (!form) throw notFound("Form not found");
    if (form.ownerId !== ownerId) {
      const [user] = await executor
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, ownerId))
        .limit(1);
      if (user?.role !== "admin") {
        throw forbidden("You do not have access to this form");
      }
    }
  }

  private async validateEditableForm(
    ownerId: string,
    formId: string,
    executor: DbExecutor = db,
  ): Promise<void> {
    const [form] = await executor
      .select({
        id: forms.id,
        ownerId: forms.ownerId,
        status: forms.status,
        archivedAt: forms.archivedAt,
        deletedAt: forms.deletedAt,
      })
      .from(forms)
      .where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
      .limit(1);

    if (!form) throw notFound("Form not found");
    if (form.ownerId !== ownerId) {
      const [user] = await executor
        .select({ role: users.role })
        .from(users)
        .where(eq(users.id, ownerId))
        .limit(1);
      if (user?.role !== "admin") {
        throw forbidden("You do not have access to this form");
      }
    }
    if (form.status === "suspended") throw forbidden("Suspended forms cannot be edited");
    if (form.status === "archived" || form.archivedAt)
      throw forbidden("Archived forms cannot be edited");

    if (form.status === "published") {
      await executor
        .update(forms)
        .set({
          status: "draft",
          publishedAt: null,
          updatedAt: new Date(),
        })
        .where(eq(forms.id, formId));
    }
  }

  private async getOwnedFieldOrThrow(
    ownerId: string,
    formId: string,
    fieldId: string,
    executor: DbExecutor = db,
  ): Promise<FormField> {
    await this.validateOwnership(ownerId, formId, executor);

    const [field] = await executor
      .select()
      .from(formFields)
      .where(and(eq(formFields.id, fieldId), eq(formFields.formId, formId)))
      .limit(1);

    if (!field) throw notFound("Field not found");
    return field;
  }

  private async getFieldByIdOrThrow(
    fieldId: string,
    executor: DbExecutor = db,
  ): Promise<FieldOutput> {
    const rows = await executor
      .select({ field: formFields, option: fieldOptions })
      .from(formFields)
      .leftJoin(fieldOptions, eq(fieldOptions.fieldId, formFields.id))
      .where(eq(formFields.id, fieldId))
      .orderBy(asc(fieldOptions.optionOrder));

    const field = this.groupFields(rows)[0];
    if (!field) throw notFound("Field not found");
    return this.serializeField(field);
  }

  private async getFieldsForForm(
    formId: string,
    executor: DbExecutor = db,
  ): Promise<FieldOutput[]> {
    const rows = await executor
      .select({ field: formFields, option: fieldOptions })
      .from(formFields)
      .leftJoin(fieldOptions, eq(fieldOptions.fieldId, formFields.id))
      .where(eq(formFields.formId, formId))
      .orderBy(asc(formFields.fieldOrder), asc(fieldOptions.optionOrder));

    return this.groupFields(rows).map((field) => this.serializeField(field));
  }

  private groupFields(
    rows: Array<{ field: FormField; option: FieldOption | null }>,
  ): FieldWithOptions[] {
    const grouped = new Map<string, FieldWithOptions>();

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

  private serializeField(field: FieldWithOptions): FieldOutput {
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
      validationRules: field.validationRules as Record<string, unknown> | null,
      uiConfig: field.uiConfig as Record<string, unknown> | null,
      conditionalConfig: field.conditionalConfig as Record<string, unknown> | null,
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

  private async getNextFieldOrder(formId: string, executor: DbExecutor = db): Promise<number> {
    const [result] = await executor
      .select({ nextOrder: sql<number>`coalesce(max(${formFields.fieldOrder}), -1) + 1` })
      .from(formFields)
      .where(eq(formFields.formId, formId));

    return result?.nextOrder ?? 0;
  }

  private async generateUniqueFieldKey(
    formId: string,
    requestedKey: string,
    executor: DbExecutor = db,
  ): Promise<string> {
    const baseKey = makeFieldKey(requestedKey);
    let candidate = baseKey;
    let suffix = 2;

    while (await this.fieldKeyExists(formId, candidate, executor)) {
      const suffixText = `_${suffix}`;
      candidate = `${baseKey.slice(0, 120 - suffixText.length)}${suffixText}`;
      suffix += 1;
    }

    return candidate;
  }

  private async fieldKeyExists(
    formId: string,
    fieldKey: string,
    executor: DbExecutor = db,
  ): Promise<boolean> {
    const conditions: SQL[] = [eq(formFields.formId, formId), eq(formFields.fieldKey, fieldKey)];
    const [existing] = await executor
      .select({ id: formFields.id })
      .from(formFields)
      .where(and(...conditions))
      .limit(1);

    return Boolean(existing);
  }

  private async compactFieldOrder(formId: string, executor: DbExecutor = db): Promise<void> {
    const rows = await executor
      .select({ id: formFields.id })
      .from(formFields)
      .where(eq(formFields.formId, formId))
      .orderBy(asc(formFields.fieldOrder));

    for (const [index, row] of rows.entries()) {
      await executor.update(formFields).set({ fieldOrder: index }).where(eq(formFields.id, row.id));
    }
  }

  private async touchForm(formId: string, executor: DbExecutor = db): Promise<void> {
    await executor.update(forms).set({ updatedAt: new Date() }).where(eq(forms.id, formId));
  }

  private toRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }

  private toConditionalConfig(value: unknown): CreateFieldInput["conditionalConfig"] {
    const record = this.toRecord(value);
    const rules = Array.isArray(record.rules) ? record.rules : [];
    const logic = record.logic === "any" ? "any" : "all";
    return { ...record, rules: rules as CreateFieldInput["conditionalConfig"]["rules"], logic };
  }
}

export const formFieldsService = new FormFieldsService();
export default FormFieldsService;
