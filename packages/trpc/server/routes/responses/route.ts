import crypto from "crypto";
import { publicProcedure, protectedProcedure, rateLimit, router } from "../../trpc";
import { z } from "../../schema";
import { enqueueResponseJobs } from "@repo/services/queues";
import { responsesService } from "@repo/services/responses";
import {
  exportResponsesInput,
  listResponsesInput,
  responseIdInput,
  submitResponseRouteInput,
} from "./model";
import { extractIp } from "../../utils/ip";

function hashIp(ip?: string) {
  if (!ip) return null;
  return crypto.createHash("sha256").update(ip).digest("hex");
}

const responseAnswerOutput = z.object({
  responseId: z.string().uuid(),
  fieldId: z.string().uuid(),
  fieldKey: z.string(),
  fieldLabel: z.string(),
  fieldType: z.string(),
  value: z.unknown().nullable(),
  createdAt: z.date(),
});

const responseOutput = z.object({
  id: z.string().uuid(),
  formId: z.string().uuid(),
  formVersionId: z.string().uuid().nullable(),
  respondentEmail: z.string().nullable(),
  responseStatus: z.string(),
  submissionTimeMs: z.number().nullable(),
  ipHash: z.string().nullable(),
  country: z.string().nullable(),
  city: z.string().nullable(),
  userAgent: z.string().nullable(),
  submittedAt: z.date().nullable(),
  createdAt: z.date(),
  answers: z.array(responseAnswerOutput),
});

const listResponsesOutput = z.object({
  items: z.array(responseOutput),
  pagination: z.object({
    limit: z.number(),
    offset: z.number(),
    total: z.number(),
    hasMore: z.boolean(),
  }),
});

export const responsesRouter = router({
  submitResponse: publicProcedure
    .meta({ openapi: { method: "POST", path: "/responses" } })
    .use(rateLimit(10, 60 * 1000))
    .input(submitResponseRouteInput)
    .output(z.object({ success: z.boolean(), responseId: z.string().uuid() }))
    .mutation(async ({ input, ctx }) => {
      const ip = extractIp(ctx.req as any);
      const result = await responsesService.submitResponse(input, {
        ipHash: hashIp(ip) ?? undefined,
        userAgent: ctx.req.headers["user-agent"] ?? null,
      });
      enqueueResponseJobs(input.formId, result.responseId).catch((error) => {
        console.error("[responses.submitResponse] Failed to enqueue jobs", error);
      });
      return { success: true, responseId: result.responseId };
    }),

  list: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{formId}/responses" } })
    .input(listResponsesInput)
    .output(listResponsesOutput)
    .query(({ input, ctx }) => responsesService.listResponses(ctx.user.id, input)),

  getById: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/responses/{responseId}" } })
    .input(responseIdInput)
    .output(responseOutput)
    .query(({ input, ctx }) => responsesService.getResponse(ctx.user.id, input)),

  exportCsv: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{formId}/responses/export" } })
    .input(exportResponsesInput)
    .output(z.object({ filename: z.string(), csvBase64: z.string() }))
    .mutation(({ input, ctx }) => responsesService.exportResponses(ctx.user.id, input)),
});
