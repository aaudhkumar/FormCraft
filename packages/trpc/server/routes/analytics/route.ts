import { analyticsService } from "@repo/services/analytics";
import { protectedProcedure, publicProcedure, router } from "../../trpc";
import { z } from "../../schema";

export const analyticsRouter = router({
  getOverview: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/analytics/overview" } })
    .output(
      z.object({
        totalForms: z.number(),
        totalResponses: z.number(),
      }),
    )
    .query(({ ctx }) => analyticsService.getMyOverview(ctx.user.id)),

  getFormStats: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{formId}/analytics" } })
    .input(z.object({ formId: z.string().uuid() }))
    .output(
      z.object({
        formId: z.string().uuid(),
        totalViews: z.number(),
        totalStarts: z.number(),
        totalSubmissions: z.number(),
        completionRate: z.string(),
        avgCompletionTimeMs: z.number(),
        bounceRate: z.string(),
        lastSubmissionAt: z.date().nullable(),
        updatedAt: z.date(),
      }),
    )
    .query(({ input, ctx }) => analyticsService.getFormStats(ctx.user.id, input.formId)),

  getTimeline: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{formId}/analytics/timeline" } })
    .input(
      z.object({
        formId: z.string().uuid(),
        days: z.number().int().min(1).max(365).default(30),
      }),
    )
    .output(
      z.array(
        z.object({
          date: z.string(),
          count: z.number(),
        }),
      ),
    )
    .query(({ input, ctx }) => analyticsService.getTimeline(ctx.user.id, input.formId, input.days)),

  getFieldBreakdown: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{formId}/analytics/fields" } })
    .input(z.object({ formId: z.string().uuid() }))
    .output(
      z.array(
        z.object({
          fieldId: z.string().uuid(),
          fieldLabel: z.string(),
          fieldType: z.string(),
          entries: z.array(
            z.object({
              value: z.unknown().nullable(),
              count: z.number(),
            }),
          ),
        }),
      ),
    )
    .query(({ input, ctx }) => analyticsService.getFieldBreakdown(ctx.user.id, input.formId)),

  trackView: publicProcedure
    .meta({ openapi: { method: "POST", path: "/analytics/forms/{formId}/view" } })
    .input(z.object({ formId: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input }) => {
      await analyticsService.trackView(input.formId);
      return { success: true };
    }),
});
