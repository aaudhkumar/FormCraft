import { TRPCError } from "@trpc/server";
import * as argon2 from "argon2";
import { and, asc, count, desc, eq, inArray, isNull, sql, type SQL } from "@repo/database";
import { db } from "@repo/database";
import {
  fieldOptions,
  formFields,
  formLogicRules,
  formPublicStats,
  formResponses,
  forms,
  responseAnswers,
  users,
  type Form,
  type FormField,
  type FieldOption,
  type FormLogicRule,
} from "@repo/database/schema";
import { badRequest, forbidden, notFound } from "../utils/errors";
import { evaluateConditionalConfig } from "../utils/conditional";
import { createPaginationMeta } from "../utils/pagination";
import {
  exportResponsesInput,
  listResponsesInput,
  responseIdInput,
  submitResponseInput,
  type AnswerPairInput,
  type AnswerRecordInput,
  type ExportResponsesInput,
  type ListResponsesInput,
  type ResponseIdInput,
  type SubmitResponseInput,
} from "./model";

type AnswerValue = string | number | boolean | string[] | Record<string, unknown> | null;

type SerializedAnswer = {
  responseId: string;
  fieldId: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  value: AnswerValue | null;
  createdAt: Date;
};

type FieldWithOptions = FormField & { options: FieldOption[] };

export interface SubmitResponseMeta {
  ipHash?: string | null;
  userAgent?: string | null;
}

export class ResponsesService {
  async submitResponse(payload: SubmitResponseInput, meta: SubmitResponseMeta = {}) {
    const input = submitResponseInput.parse(payload);
    const form = await this.getFormForResponse(input.formId);

    if (form.passwordHash) {
      if (!input.password) throw forbidden("This form is password-protected");
      const valid = await argon2.verify(form.passwordHash, input.password);
      if (!valid) throw forbidden("Incorrect form password");
    }

    // Enforce allowMultipleSubmissions
    if (!form.allowMultipleSubmissions && meta.ipHash) {
      const [existing] = await db
        .select({ id: formResponses.id })
        .from(formResponses)
        .where(
          and(
            eq(formResponses.formId, form.id),
            eq(formResponses.ipHash, meta.ipHash),
            eq(formResponses.responseStatus, "submitted"),
          ),
        )
        .limit(1);

      if (existing) {
        throw forbidden("This form only allows one response per person");
      }
    }

    const fields = await this.getFieldsWithOptions(form.id);
    const rules = await db.select().from(formLogicRules).where(eq(formLogicRules.formId, form.id));

    const answers = this.normalizeAnswers(input.answers);
    const visibleFields = this.getVisibleFields(fields, rules, answers);

    if (answers.size > visibleFields.length + 5) {
      throw badRequest("Too many answers for this form");
    }

    const validationErrors = this.validateAnswers(visibleFields, answers);

    if (validationErrors.length > 0) {
      throw badRequest(validationErrors.map((e) => `${e.fieldKey}: ${e.message}`).join("; "));
    }

    // Spam guard: suspiciously fast submissions
    const isSpam = input.timeTakenMs !== undefined && input.timeTakenMs < 2000;

    const now = new Date();

    return db.transaction(async (tx) => {
      const [response] = await tx
        .insert(formResponses)
        .values({
          formId: form.id,
          formVersionId: form.currentVersionId,
          respondentEmail: input.respondentEmail ?? null,
          responseStatus: isSpam ? "spam" : "submitted",
          submissionTimeMs: input.timeTakenMs ?? null,
          ipHash: meta.ipHash ?? null,
          userAgent: meta.userAgent ?? null,
          submittedAt: now,
        })
        .returning();

      if (!response) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to record response",
        });
      }

      const answerRows = this.buildAnswerRows(fields, answers, response.id);
      if (answerRows.length > 0) {
        await tx.insert(responseAnswers).values(answerRows);
      }

      await tx
        .update(forms)
        .set({ responseCount: sql`${forms.responseCount} + 1`, updatedAt: now })
        .where(eq(forms.id, form.id));

      await tx.insert(formPublicStats).values({ formId: form.id }).onConflictDoNothing();
      await tx
        .update(formPublicStats)
        .set({
          totalSubmissions: sql`${formPublicStats.totalSubmissions} + 1`,
          totalStarts: sql`${formPublicStats.totalStarts} + 1`,
          lastSubmissionAt: now,
          updatedAt: now,
        })
        .where(eq(formPublicStats.formId, form.id));

      return { responseId: response.id };
    });
  }

  async listResponses(ownerId: string, payload: ListResponsesInput) {
    const input = listResponsesInput.parse(payload);
    await this.validateOwnership(ownerId, input.formId);

    const conditions: SQL[] = [eq(formResponses.formId, input.formId)];
    if (input.status) conditions.push(eq(formResponses.responseStatus, input.status));

    const [totalRow] = await db
      .select({ total: count() })
      .from(formResponses)
      .where(and(...conditions));

    let orderBy: SQL;
    if (input.sortBy === "anonymous") {
      orderBy = sql`case when ${formResponses.respondentEmail} is null then 0 else 1 end asc, coalesce(${formResponses.submittedAt}, ${formResponses.createdAt}) desc`;
    } else if (input.sortBy === "email") {
      orderBy = sql`case when ${formResponses.respondentEmail} is not null then 0 else 1 end asc, coalesce(${formResponses.submittedAt}, ${formResponses.createdAt}) desc`;
    } else {
      orderBy = sql`coalesce(${formResponses.submittedAt}, ${formResponses.createdAt}) desc`;
    }

    const items = await db
      .select()
      .from(formResponses)
      .where(and(...conditions))
      .orderBy(orderBy)
      .limit(input.limit)
      .offset(input.offset);

    const responseIds = items.map((response) => response.id);
    const answers =
      input.includeAnswers && responseIds.length > 0
        ? await this.getAnswersForResponses(responseIds)
        : new Map<string, SerializedAnswer[]>();

    return {
      items: items.map((response) => ({
        ...response,
        answers: answers.get(response.id) ?? [],
      })),
      pagination: createPaginationMeta(input, totalRow?.total ?? 0),
    };
  }

  async getResponse(ownerId: string, payload: ResponseIdInput) {
    const input = responseIdInput.parse(payload);
    const [response] = await db
      .select({
        response: formResponses,
        formOwnerId: forms.ownerId,
      })
      .from(formResponses)
      .innerJoin(forms, eq(formResponses.formId, forms.id))
      .where(eq(formResponses.id, input.responseId))
      .limit(1);

    if (!response) throw notFound("Response not found");
    if (response.formOwnerId !== ownerId)
      throw forbidden("You do not have access to this response");

    const answers = await this.getAnswersForResponses([response.response.id]);

    return {
      ...response.response,
      answers: answers.get(response.response.id) ?? [],
    };
  }

  async exportResponses(ownerId: string, payload: ExportResponsesInput) {
    const input = exportResponsesInput.parse(payload);
    await this.validateOwnership(ownerId, input.formId);

    const [form] = await db.select().from(forms).where(eq(forms.id, input.formId)).limit(1);
    if (!form) throw notFound("Form not found");

    const fields = await this.getFieldsWithOptions(form.id);
    const responses = await db
      .select()
      .from(formResponses)
      .where(eq(formResponses.formId, form.id))
      .orderBy(desc(formResponses.submittedAt))
      .limit(10000);

    const answersByResponse =
      responses.length > 0
        ? await this.getAnswersForResponses(responses.map((response) => response.id))
        : new Map<string, SerializedAnswer[]>();

    const headers = [
      "Submitted At",
      "Email",
      "Time Taken (s)",
      ...fields.map((field) => field.label),
    ];
    const rows = responses.map((response) => {
      const answers = (answersByResponse.get(response.id) ?? []) as SerializedAnswer[];
      const answerMap = new Map<string, AnswerValue | null>();
      for (const answer of answers) {
        answerMap.set(answer.fieldId, answer.value ?? null);
      }

      const base: Record<string, string> = {
        "Submitted At": response.submittedAt ? response.submittedAt.toISOString() : "",
        Email: response.respondentEmail ?? "",
        "Time Taken (s)": response.submissionTimeMs
          ? String(Math.round(response.submissionTimeMs / 1000))
          : "",
      };

      for (const field of fields) {
        const value = answerMap.get(field.id) ?? null;
        base[field.label] = this.formatAnswer(value);
      }

      return base;
    });

    const csv = this.serializeCsv(headers, rows);
    const filename = `${form.slug}-responses.csv`;
    return {
      filename,
      csvBase64: Buffer.from(csv, "utf8").toString("base64"),
    };
  }

  private async validateOwnership(ownerId: string, formId: string): Promise<void> {
    const [form] = await db
      .select({ id: forms.id, ownerId: forms.ownerId, deletedAt: forms.deletedAt })
      .from(forms)
      .where(and(eq(forms.id, formId), isNull(forms.deletedAt)))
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
  }

  private async getFormForResponse(formId: string): Promise<Form> {
    const [form] = await db.select().from(forms).where(eq(forms.id, formId)).limit(1);
    if (!form) throw notFound("Form not found");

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

    return form;
  }

  private async getFieldsWithOptions(formId: string): Promise<FieldWithOptions[]> {
    const fields = await db
      .select()
      .from(formFields)
      .where(eq(formFields.formId, formId))
      .orderBy(asc(formFields.fieldOrder));

    if (fields.length === 0) return [];

    const options = await db
      .select()
      .from(fieldOptions)
      .where(
        inArray(
          fieldOptions.fieldId,
          fields.map((field) => field.id),
        ),
      )
      .orderBy(asc(fieldOptions.optionOrder));

    const optionsByField = new Map<string, FieldOption[]>();
    for (const option of options) {
      const bucket = optionsByField.get(option.fieldId) ?? [];
      bucket.push(option);
      optionsByField.set(option.fieldId, bucket);
    }

    return fields.map((field) => ({
      ...field,
      options: optionsByField.get(field.id) ?? [],
    }));
  }

  private normalizeAnswers(inputs: Array<AnswerPairInput | AnswerRecordInput>) {
    const answers = new Map<string, AnswerValue>();

    for (const entry of inputs) {
      if ("fieldKey" in entry && "value" in entry) {
        const pair = entry as AnswerPairInput;
        answers.set(pair.fieldKey, pair.value as AnswerValue);
        continue;
      }

      for (const [key, value] of Object.entries(entry)) {
        answers.set(key, value as AnswerValue);
      }
    }

    return answers;
  }

  private validateAnswers(fields: FieldWithOptions[], answers: Map<string, AnswerValue>) {
    const errors: Array<{ fieldKey: string; message: string }> = [];
    const fieldsById = new Map<string, FieldWithOptions>();
    for (const f of fields) fieldsById.set(f.id, f);

    for (const field of fields) {
      if (["heading", "divider", "description"].includes(field.fieldType)) continue;

      const value = answers.get(field.fieldKey);
      const isEmpty = this.isEmptyValue(value);

      if (field.isRequired && isEmpty) {
        // Safe check: if a required field is conditionally hidden, do not require it
        const isVisible = evaluateConditionalConfig(field.conditionalConfig, fields, answers);
        if (!isVisible) {
          continue; // Skip validation since field is conditionally hidden
        }

        errors.push({ fieldKey: field.fieldKey, message: `${field.label} is required` });
        continue;
      }

      if (isEmpty) continue;

      const rules = (field.validationRules ?? {}) as Record<string, unknown>;

      if (["single_select", "dropdown"].includes(field.fieldType)) {
        if (typeof value !== "string") {
          errors.push({ fieldKey: field.fieldKey, message: `${field.label} must be a selection` });
          continue;
        }
        const valid = field.options.some((option) => option.value === value);
        if (!valid)
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} has an invalid selection`,
          });
      }

      if (["multi_select", "checkbox"].includes(field.fieldType)) {
        if (!Array.isArray(value)) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be a list of selections`,
          });
          continue;
        }

        const optionSet = new Set(field.options.map((option) => option.value));
        const invalidValue = value.find(
          (entry) => typeof entry !== "string" || !optionSet.has(entry),
        );
        if (invalidValue) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} has an invalid selection`,
          });
        }

        const minSelections =
          typeof rules.minSelections === "number" ? rules.minSelections : undefined;
        const maxSelections =
          typeof rules.maxSelections === "number" ? rules.maxSelections : undefined;
        if (minSelections !== undefined && value.length < minSelections) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} requires at least ${minSelections} selections`,
          });
        }
        if (maxSelections !== undefined && value.length > maxSelections) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} allows at most ${maxSelections} selections`,
          });
        }
      }

      if (["number", "rating"].includes(field.fieldType)) {
        if (typeof value !== "number" || Number.isNaN(value)) {
          errors.push({ fieldKey: field.fieldKey, message: `${field.label} must be a number` });
          continue;
        }

        const min = typeof rules.min === "number" ? rules.min : undefined;
        const max = typeof rules.max === "number" ? rules.max : undefined;
        if (min !== undefined && value < min)
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be at least ${min}`,
          });
        if (max !== undefined && value > max)
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be at most ${max}`,
          });

        if (field.fieldType === "rating") {
          const scale = typeof rules.ratingScale === "number" ? rules.ratingScale : undefined;
          if (scale !== undefined && value > scale) {
            errors.push({
              fieldKey: field.fieldKey,
              message: `${field.label} exceeds the rating scale`,
            });
          }
        }
      }

      if (
        ["short_text", "long_text", "email", "url", "phone", "password"].includes(field.fieldType)
      ) {
        if (typeof value !== "string") {
          errors.push({ fieldKey: field.fieldKey, message: `${field.label} must be text` });
          continue;
        }

        const minLength = typeof rules.minLength === "number" ? rules.minLength : undefined;
        const maxLength = typeof rules.maxLength === "number" ? rules.maxLength : undefined;
        if (minLength !== undefined && value.length < minLength) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be at least ${minLength} characters`,
          });
        }
        if (maxLength !== undefined && value.length > maxLength) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be at most ${maxLength} characters`,
          });
        }

        if (field.fieldType === "email" && !/^\S+@\S+\.\S+$/.test(value)) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be a valid email`,
          });
        }

        if (field.fieldType === "url" && !/^https?:\/\//i.test(value)) {
          errors.push({ fieldKey: field.fieldKey, message: `${field.label} must be a valid URL` });
        }

        if (field.fieldType === "phone" && !/^[+()\d\s.-]{6,}$/.test(value)) {
          errors.push({
            fieldKey: field.fieldKey,
            message: `${field.label} must be a valid phone number`,
          });
        }

        if (typeof rules.regex === "string") {
          try {
            const regex = new RegExp(rules.regex);
            if (!regex.test(value)) {
              const message =
                typeof rules.regexMessage === "string" ? rules.regexMessage : "Invalid format";
              errors.push({ fieldKey: field.fieldKey, message: message });
            }
          } catch {
            errors.push({
              fieldKey: field.fieldKey,
              message: `${field.label} has an invalid validation rule`,
            });
          }
        }
      }

      if (field.fieldType === "date") {
        if (typeof value !== "string") {
          errors.push({ fieldKey: field.fieldKey, message: `${field.label} must be a date` });
        }
      }
    }

    return errors;
  }

  private buildAnswerRows(
    fields: FieldWithOptions[],
    answers: Map<string, AnswerValue>,
    responseId: string,
  ) {
    const rows: Array<typeof responseAnswers.$inferInsert> = [];

    for (const field of fields) {
      if (["heading", "divider", "description"].includes(field.fieldType)) continue;
      const value = answers.get(field.fieldKey);
      if (this.isEmptyValue(value)) continue;

      const normalized = this.normalizeAnswerValue(value ?? null);
      rows.push({
        responseId,
        fieldId: field.id,
        answerText: normalized.answerText,
        answerNumber: normalized.answerNumber,
        answerBoolean: normalized.answerBoolean,
        answerJson: normalized.answerJson,
      });
    }

    return rows;
  }

  private normalizeAnswerValue(value: AnswerValue) {
    if (typeof value === "string") {
      return { answerText: value, answerNumber: null, answerBoolean: null, answerJson: null };
    }

    if (typeof value === "number") {
      return {
        answerText: null,
        answerNumber: String(value),
        answerBoolean: null,
        answerJson: null,
      };
    }

    if (typeof value === "boolean") {
      return { answerText: null, answerNumber: null, answerBoolean: value, answerJson: null };
    }

    return { answerText: null, answerNumber: null, answerBoolean: null, answerJson: value };
  }

  private isEmptyValue(value: AnswerValue | undefined): boolean {
    if (value === null || value === undefined) return true;
    if (typeof value === "string") return value.trim().length === 0;
    if (Array.isArray(value)) return value.length === 0;
    return false;
  }

  private async getAnswersForResponses(responseIds: string[]) {
    if (responseIds.length === 0) return new Map();

    const rows = await db
      .select({
        responseId: responseAnswers.responseId,
        fieldId: responseAnswers.fieldId,
        fieldKey: formFields.fieldKey,
        fieldLabel: formFields.label,
        fieldType: formFields.fieldType,
        answerText: responseAnswers.answerText,
        answerNumber: responseAnswers.answerNumber,
        answerBoolean: responseAnswers.answerBoolean,
        answerJson: responseAnswers.answerJson,
        createdAt: responseAnswers.createdAt,
      })
      .from(responseAnswers)
      .innerJoin(formFields, eq(responseAnswers.fieldId, formFields.id))
      .where(inArray(responseAnswers.responseId, responseIds));

    // Fetch options for these fields to map option values to labels
    const fieldIds = Array.from(new Set(rows.map((row) => row.fieldId)));
    const options = fieldIds.length > 0
      ? await db.select().from(fieldOptions).where(inArray(fieldOptions.fieldId, fieldIds))
      : [];

    const optionsByField = new Map<string, FieldOption[]>();
    for (const option of options) {
      const bucket = optionsByField.get(option.fieldId) ?? [];
      bucket.push(option);
      optionsByField.set(option.fieldId, bucket);
    }

    const grouped = new Map<string, SerializedAnswer[]>();
    for (const row of rows) {
      const entry = this.serializeAnswer(row, optionsByField);
      const bucket = grouped.get(row.responseId) ?? [];
      bucket.push(entry);
      grouped.set(row.responseId, bucket);
    }

    return grouped;
  }

  private serializeAnswer(
    row: {
      responseId: string;
      fieldId: string;
      fieldKey: string;
      fieldLabel: string;
      fieldType: string;
      answerText: string | null;
      answerNumber: string | number | null;
      answerBoolean: boolean | null;
      answerJson: unknown;
      createdAt: Date;
    },
    optionsByField: Map<string, FieldOption[]>,
  ): SerializedAnswer {
    const rawValue = this.pickAnswerValue(row);
    const fieldOptionsList = optionsByField.get(row.fieldId) ?? [];

    const mapSingleValue = (val: any) => {
      if (val === null || val === undefined) return val;

      const option = fieldOptionsList.find(
        (opt) => String(opt.value).toLowerCase() === String(val).toLowerCase(),
      );
      if (option) return option.label;

      // Fallback for seeded values like 'option_1', 'option_2'
      const valStr = String(val);
      if (valStr.toLowerCase().startsWith("option_")) {
        const index = parseInt(valStr.toLowerCase().replace("option_", ""), 10) - 1;
        if (index >= 0 && index < fieldOptionsList.length) {
          const opt = fieldOptionsList[index];
          if (opt) {
            return opt.label;
          }
        }
      }
      return val;
    };

    let displayValue = rawValue;
    if (["single_select", "dropdown"].includes(row.fieldType)) {
      displayValue = mapSingleValue(rawValue);
    } else if (["multi_select", "checkbox"].includes(row.fieldType) && Array.isArray(rawValue)) {
      displayValue = rawValue.map((v) => mapSingleValue(v));
    }

    return {
      responseId: row.responseId,
      fieldId: row.fieldId,
      fieldKey: row.fieldKey,
      fieldLabel: row.fieldLabel,
      fieldType: row.fieldType,
      value: displayValue,
      createdAt: row.createdAt,
    };
  }

  private pickAnswerValue(row: {
    answerText: string | null;
    answerNumber: string | number | null;
    answerBoolean: boolean | null;
    answerJson: unknown;
  }): AnswerValue | null {
    if (row.answerText !== null) return row.answerText;
    if (row.answerNumber !== null)
      return typeof row.answerNumber === "string" ? Number(row.answerNumber) : row.answerNumber;
    if (row.answerBoolean !== null) return row.answerBoolean;
    return row.answerJson as AnswerValue | null;
  }

  private formatAnswer(value: AnswerValue) {
    if (value === null || value === undefined) return "";
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }

  private serializeCsv(headers: string[], rows: Array<Record<string, string>>) {
    const escapeCell = (value: string) => {
      if (value.includes('"')) value = value.replace(/\"/g, '""');
      if (/[\n\r,\"]/.test(value)) return `"${value}"`;
      return value;
    };

    const lines = [headers.map(escapeCell).join(",")];
    for (const row of rows) {
      const line = headers.map((header) => escapeCell(row[header] ?? "")).join(",");
      lines.push(line);
    }

    return `${lines.join("\n")}\n`;
  }

  private getVisibleFields(
    fields: FieldWithOptions[],
    rules: FormLogicRule[],
    answers: Map<string, AnswerValue>,
  ): FieldWithOptions[] {
    const fieldsById = new Map<string, FieldWithOptions>();
    for (const f of fields) fieldsById.set(f.id, f);

    const rulesByTarget = new Map<string, FormLogicRule[]>();
    for (const r of rules) {
      if (!r.targetFieldId) continue;
      const bucket = rulesByTarget.get(r.targetFieldId) ?? [];
      bucket.push(r);
      rulesByTarget.set(r.targetFieldId, bucket);
    }

    const visibleFields: FieldWithOptions[] = [];

    for (const field of fields) {
      const isConfigVisible = evaluateConditionalConfig(field.conditionalConfig, fields, answers);
      if (!isConfigVisible) {
        continue;
      }

      const fieldRules = rulesByTarget.get(field.id);
      if (!fieldRules || fieldRules.length === 0) {
        visibleFields.push(field);
        continue;
      }

      let isVisible = true;
      let hasShowRule = false;
      let showRuleMatched = false;

      for (const rule of fieldRules) {
        const matched = this.evaluateLogicRule(rule, answers, fieldsById);
        if (rule.actionType === "show") {
          hasShowRule = true;
          if (matched) showRuleMatched = true;
        } else if (rule.actionType === "hide") {
          if (matched) isVisible = false;
        }
      }

      if (hasShowRule && !showRuleMatched) {
        isVisible = false;
      }

      if (isVisible) {
        visibleFields.push(field);
      }
    }

    return visibleFields;
  }

  private evaluateLogicRule(
    rule: FormLogicRule,
    answers: Map<string, AnswerValue>,
    fieldsById: Map<string, FieldWithOptions>,
  ): boolean {
    let sourceField = fieldsById.get(rule.sourceFieldId);
    if (!sourceField) {
      sourceField = Array.from(fieldsById.values()).find((f) => f.fieldKey === rule.sourceFieldId);
    }
    if (!sourceField) return false;

    const actual = answers.get(sourceField.fieldKey);
    if (this.isEmptyValue(actual)) return false;

    const expected = rule.comparisonValue;

    switch (rule.operator) {
      case "equals":
        return String(actual).toLowerCase() === String(expected).toLowerCase();
      case "not_equals":
        return String(actual).toLowerCase() !== String(expected).toLowerCase();
      case "contains":
        if (Array.isArray(actual)) return actual.includes(String(expected));
        if (typeof actual === "string")
          return actual.toLowerCase().includes(String(expected).toLowerCase());
        return false;
      case "greater_than":
        return Number(actual) > Number(expected);
      case "less_than":
        return Number(actual) < Number(expected);
      default:
        return false;
    }
  }
}

export const responsesService = new ResponsesService();
export default ResponsesService;
