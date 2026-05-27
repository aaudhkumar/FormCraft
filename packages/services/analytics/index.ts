import { and, avg, count, desc, eq, gte, inArray, isNull, sql } from "@repo/database";
import { db } from "@repo/database";
import {
  fieldOptions,
  formFields,
  formPublicStats,
  formResponses,
  forms,
  responseAnswers,
  users,
  type FieldOption,
} from "@repo/database/schema";
import { forbidden, notFound } from "../utils/errors";

const SUBMITTED_STATUS = "submitted" as const;

export class AnalyticsService {
  async getMyOverview(ownerId: string) {
    const [formsRow] = await db
      .select({ total: count() })
      .from(forms)
      .where(and(eq(forms.ownerId, ownerId), isNull(forms.deletedAt)));

    const [responsesRow] = await db
      .select({ total: count() })
      .from(formResponses)
      .innerJoin(forms, eq(formResponses.formId, forms.id))
      .where(eq(forms.ownerId, ownerId));

    return {
      totalForms: formsRow?.total ?? 0,
      totalResponses: responsesRow?.total ?? 0,
    };
  }

  async getFormStats(ownerId: string, formId: string) {
    await this.validateOwnership(ownerId, formId);

    const [statsRow] = await db
      .select()
      .from(formPublicStats)
      .where(eq(formPublicStats.formId, formId))
      .limit(1);

    if (!statsRow) {
      return this.refreshFormStats(formId);
    }

    return statsRow;
  }

  async refreshFormStats(formId: string) {
    const [submittedRow] = await db
      .select({
        total: count(),
        avgTime: avg(formResponses.submissionTimeMs),
        lastSubmissionAt: sql<Date | null>`max(${formResponses.submittedAt})`,
      })
      .from(formResponses)
      .where(
        and(eq(formResponses.formId, formId), eq(formResponses.responseStatus, SUBMITTED_STATUS)),
      );

    const [startsRow] = await db
      .select({ total: count() })
      .from(formResponses)
      .where(eq(formResponses.formId, formId));

    const totalSubmissions = submittedRow?.total ?? 0;
    const totalStarts = startsRow?.total ?? 0;
    const completionRate = totalStarts > 0 ? (totalSubmissions / totalStarts) * 100 : 0;
    const bounceRate = totalStarts > 0 ? ((totalStarts - totalSubmissions) / totalStarts) * 100 : 0;

    const avgCompletionTimeMs = submittedRow?.avgTime ? Number(submittedRow.avgTime) : 0;

    const updatedAt = new Date();

    await db.insert(formPublicStats).values({ formId }).onConflictDoNothing();
    const [updated] = await db
      .update(formPublicStats)
      .set({
        totalSubmissions,
        totalStarts,
        completionRate: completionRate.toFixed(2),
        bounceRate: bounceRate.toFixed(2),
        avgCompletionTimeMs: Math.round(avgCompletionTimeMs),
        lastSubmissionAt: submittedRow?.lastSubmissionAt ?? null,
        updatedAt,
      })
      .where(eq(formPublicStats.formId, formId))
      .returning();

    if (!updated) throw notFound("Analytics row not found");
    return updated;
  }

  async getTimeline(ownerId: string, formId: string, days = 30) {
    await this.validateOwnership(ownerId, formId);

    const since = new Date();
    since.setDate(since.getDate() - days);

    const rows = await db
      .select({
        date: sql<string>`date(${formResponses.submittedAt})`,
        count: count(),
      })
      .from(formResponses)
      .where(
        and(
          eq(formResponses.formId, formId),
          eq(formResponses.responseStatus, SUBMITTED_STATUS),
          gte(formResponses.submittedAt, since),
        ),
      )
      .groupBy(sql`date(${formResponses.submittedAt})`)
      .orderBy(sql`date(${formResponses.submittedAt})`);

    const countsByDate = new Map<string, number>();
    for (const row of rows) {
      if (row.date) {
        let dateKey = "";
        const rawDate = row.date as unknown;
        if (rawDate instanceof Date) {
          const yyyy = rawDate.getFullYear();
          const mm = String(rawDate.getMonth() + 1).padStart(2, "0");
          const dd = String(rawDate.getDate()).padStart(2, "0");
          dateKey = `${yyyy}-${mm}-${dd}`;
        } else {
          const parts = String(rawDate).split(/[\sT]/);
          if (parts[0]) {
            dateKey = parts[0];
          }
        }
        if (dateKey) {
          countsByDate.set(dateKey, Number(row.count));
        }
      }
    }

    const result = [];
    const currentDate = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(currentDate.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const formattedDate = `${yyyy}-${mm}-${dd}`;
      const dbCount = countsByDate.get(formattedDate) ?? 0;
      result.push({ date: formattedDate, count: dbCount });
    }

    return result;
  }

  async getFieldBreakdown(ownerId: string, formId: string) {
    await this.validateOwnership(ownerId, formId);

    const rows = await db
      .select({
        fieldId: responseAnswers.fieldId,
        fieldLabel: formFields.label,
        fieldType: formFields.fieldType,
        answerText: responseAnswers.answerText,
        answerNumber: responseAnswers.answerNumber,
        answerBoolean: responseAnswers.answerBoolean,
        answerJson: responseAnswers.answerJson,
        count: count(),
      })
      .from(responseAnswers)
      .innerJoin(formResponses, eq(responseAnswers.responseId, formResponses.id))
      .innerJoin(formFields, eq(responseAnswers.fieldId, formFields.id))
      .where(
        and(eq(formResponses.formId, formId), eq(formResponses.responseStatus, SUBMITTED_STATUS)),
      )
      .groupBy(
        responseAnswers.fieldId,
        formFields.label,
        formFields.fieldType,
        responseAnswers.answerText,
        responseAnswers.answerNumber,
        responseAnswers.answerBoolean,
        responseAnswers.answerJson,
      )
      .limit(10000);

    // Fetch all options for these fields to map option values to labels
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

    const grouped = new Map<
      string,
      {
        fieldId: string;
        fieldLabel: string;
        fieldType: string;
        entries: Map<string, { value: unknown; count: number }>;
      }
    >();

    for (const row of rows) {
      const entryKey = row.fieldId;
      const bucket = grouped.get(entryKey) ?? {
        fieldId: row.fieldId,
        fieldLabel: row.fieldLabel,
        fieldType: row.fieldType,
        entries: new Map<string, { value: unknown; count: number }>(),
      };

      const value = this.pickAnswerValue(row);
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

      let mappedValue = value;
      if (["single_select", "dropdown"].includes(row.fieldType)) {
        mappedValue = mapSingleValue(value);
      } else if (["multi_select", "checkbox"].includes(row.fieldType)) {
        if (Array.isArray(value)) {
          mappedValue = value.map((v) => mapSingleValue(v));
        } else {
          mappedValue = mapSingleValue(value);
        }
      }

      const serialized = typeof mappedValue === "string" ? mappedValue : JSON.stringify(mappedValue ?? null);
      const numCount = Number(row.count);

      const existing = bucket.entries.get(serialized);
      if (existing) {
        existing.count += numCount;
      } else {
        bucket.entries.set(serialized, { value: mappedValue, count: numCount });
      }

      grouped.set(entryKey, bucket);
    }

    return Array.from(grouped.values()).map((bucket) => ({
      fieldId: bucket.fieldId,
      fieldLabel: bucket.fieldLabel,
      fieldType: bucket.fieldType,
      entries: Array.from(bucket.entries.values()),
    }));
  }

  private pickAnswerValue(row: {
    answerText: string | null;
    answerNumber: string | number | null;
    answerBoolean: boolean | null;
    answerJson: unknown;
  }) {
    if (row.answerText !== null) return row.answerText;
    if (row.answerNumber !== null)
      return typeof row.answerNumber === "string" ? Number(row.answerNumber) : row.answerNumber;
    if (row.answerBoolean !== null) return row.answerBoolean;
    return row.answerJson;
  }

  private async validateOwnership(ownerId: string, formId: string) {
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

  async trackView(formId: string) {
    await db
      .insert(formPublicStats)
      .values({ formId, totalViews: 1 })
      .onConflictDoUpdate({
        target: formPublicStats.formId,
        set: {
          totalViews: sql`${formPublicStats.totalViews} + 1`,
          updatedAt: new Date(),
        },
      });
  }
}

export const analyticsService = new AnalyticsService();
export default AnalyticsService;
