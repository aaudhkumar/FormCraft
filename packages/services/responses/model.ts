import { z } from "zod";

const uuidSchema = z.string().uuid();

const answerRecordInput = z.record(z.string().min(1), z.unknown());
const answerPairInput = z.object({
  fieldKey: z.string().min(1),
  value: z.unknown(),
});

export const submitResponseInput = z
  .object({
    formId: uuidSchema,
    respondentEmail: z.string().email().optional(),
    timeTakenMs: z.number().int().min(0).max(3_600_000).optional(),
    answers: z.array(z.union([answerPairInput, answerRecordInput])).max(500),
    password: z.string().max(256).optional(),
  })
  .strict();

export const responseStatusSchema = z.enum(["started", "submitted", "abandoned", "spam"]);

export const listResponsesInput = z
  .object({
    formId: uuidSchema,
    status: responseStatusSchema.optional(),
    limit: z.number().int().min(1).max(100).default(50),
    offset: z.number().int().min(0).default(0),
    includeAnswers: z.boolean().default(true),
    sortBy: z.enum(["submitted_at", "anonymous", "email"]).default("submitted_at"),
  })
  .strict();

export const responseIdInput = z
  .object({
    responseId: uuidSchema,
  })
  .strict();

export const exportResponsesInput = z
  .object({
    formId: uuidSchema,
  })
  .strict();

export type SubmitResponseInput = z.infer<typeof submitResponseInput>;
export type ListResponsesInput = z.infer<typeof listResponsesInput>;
export type ResponseStatus = z.infer<typeof responseStatusSchema>;
export type ResponseIdInput = z.infer<typeof responseIdInput>;
export type ExportResponsesInput = z.infer<typeof exportResponsesInput>;
export type AnswerRecordInput = z.infer<typeof answerRecordInput>;
export type AnswerPairInput = z.infer<typeof answerPairInput>;
