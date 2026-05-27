import { db, eq } from "../index";
import {
  formPublicStats,
  formResponses,
  responseAnswers,
  forms,
  type FormResponse,
} from "../schema";

type SeedForm = {
  id: string;
  slug: string;
  fields: Array<{ id: string; fieldKey: string; fieldType: string }>;
};

const SAMPLE_TEXT = [
  "Loved it!",
  "Could be better.",
  "Super helpful and clear.",
  "The design is awesome.",
  "Would recommend to friends.",
  "A solid experience overall.",
  "Loved the questions and flow.",
  "Great pace and super intuitive.",
  "Helpful, but I want more customization.",
  "The form felt smooth and modern.",
];

const SAMPLE_NAMES = [
  "Avery",
  "Jordan",
  "Taylor",
  "Riley",
  "Casey",
  "Morgan",
  "Skyler",
  "Reese",
  "Cameron",
  "Logan",
  "Quinn",
  "Dakota",
  "Emery",
  "Parker",
  "Rowan",
  "Ari",
  "Harper",
  "Blake",
  "Jamie",
  "Sawyer",
];

function pick<T>(items: T[], index: number) {
  return items[index % items.length];
}

function buildAnswer(fieldType: string, idx: number) {
  switch (fieldType) {
    case "number":
      return { answerNumber: (idx % 10) + 1 };
    case "rating":
      return { answerNumber: (idx % 5) + 1 };
    case "email":
      return { answerText: `respondent${idx}@example.com` };
    case "single_select":
      return { answerText: `option_${(idx % 3) + 1}` };
    case "multi_select":
    case "checkbox":
      return { answerJson: [`option_${(idx % 3) + 1}`] };
    case "long_text":
      return { answerText: pick(SAMPLE_TEXT, idx) };
    default:
      return { answerText: pick(SAMPLE_NAMES, idx) };
  }
}

async function seedUnevenDailyResponses(form: SeedForm, days = 30) {
  const existing = await db.select().from(formResponses).where(eq(formResponses.formId, form.id));
  if (existing.length > 0) return;

  const dailyCounts = [
    2, 0, 5, 1, 7, 3, 0, 4, 9, 2, 6, 1, 0, 8, 3, 5, 2, 0, 7, 4, 1, 6, 0, 3, 8, 2, 5, 1, 4, 9,
  ];

  const baseDate = new Date();
  baseDate.setHours(9, 0, 0, 0);
  baseDate.setDate(baseDate.getDate() - (days - 1));

  const responses: FormResponse[] = [];
  for (let day = 0; day < days; day += 1) {
    const count = dailyCounts[day] ?? 0;
    for (let i = 0; i < count; i += 1) {
      const submittedAt = new Date(baseDate.getTime() + day * 86400000 + i * 600000);
      const [created] = await db
        .insert(formResponses)
        .values({
          formId: form.id,
          respondentEmail: i % 2 === 0 ? `daily${day}_${i}@example.com` : null,
          responseStatus: "submitted",
          submissionTimeMs: 20000 + (i + day) * 1200,
          submittedAt,
        })
        .returning();

      if (!created) continue;
      responses.push(created);

      await db.insert(responseAnswers).values(
        form.fields.map((field, idx) => ({
          responseId: created.id,
          fieldId: field.id,
          ...buildAnswer(field.fieldType, day + i + idx),
        })),
      );
    }
  }

  const totalSubmissions = responses.length;
  const avgCompletionTimeMs = responses.length
    ? Math.round(
        responses.reduce((sum, r) => sum + (r.submissionTimeMs ?? 0), 0) / responses.length,
      )
    : 0;

  await db.update(forms).set({ responseCount: totalSubmissions }).where(eq(forms.id, form.id));

  const lastSubmissionAt = responses[responses.length - 1]?.submittedAt ?? null;

  await db
    .update(formPublicStats)
    .set({
      totalSubmissions,
      totalStarts: totalSubmissions,
      completionRate: "100",
      bounceRate: "0",
      avgCompletionTimeMs,
      lastSubmissionAt,
      updatedAt: new Date(),
    })
    .where(eq(formPublicStats.formId, form.id));
}

export async function seedResponses(formsToSeed: SeedForm[], perForm = 20) {
  for (const form of formsToSeed) {
    if (form.slug === "daily-traffic-pulse") {
      await seedUnevenDailyResponses(form, 30);
      continue;
    }

    const existing = await db.select().from(formResponses).where(eq(formResponses.formId, form.id));

    if (existing.length > 0) continue;

    const responses: FormResponse[] = [];
    for (let i = 0; i < perForm; i += 1) {
      const [created] = await db
        .insert(formResponses)
        .values({
          formId: form.id,
          respondentEmail: i % 2 === 0 ? `respondent${i}@example.com` : null,
          responseStatus: "submitted",
          submissionTimeMs: 30000 + i * 1000,
          submittedAt: new Date(Date.now() - i * 3600 * 1000),
        })
        .returning();

      if (!created) continue;
      responses.push(created);

      await db.insert(responseAnswers).values(
        form.fields.map((field, idx) => ({
          responseId: created.id,
          fieldId: field.id,
          ...buildAnswer(field.fieldType, i + idx),
        })),
      );
    }

    const totalSubmissions = responses.length;
    const avgCompletionTimeMs = responses.length
      ? Math.round(
          responses.reduce((sum, r) => sum + (r.submissionTimeMs ?? 0), 0) / responses.length,
        )
      : 0;

    await db.update(forms).set({ responseCount: totalSubmissions }).where(eq(forms.id, form.id));

    await db
      .update(formPublicStats)
      .set({
        totalSubmissions,
        totalStarts: totalSubmissions,
        completionRate: "100",
        bounceRate: "0",
        avgCompletionTimeMs,
        lastSubmissionAt: responses[0]?.submittedAt ?? null,
        updatedAt: new Date(),
      })
      .where(eq(formPublicStats.formId, form.id));
  }
}
