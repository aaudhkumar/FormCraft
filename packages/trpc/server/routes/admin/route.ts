import { adminProcedure, router } from "../../trpc";
import { z } from "../../schema";
import { adminService } from "@repo/services/admin";

const adminOverviewOutput = z.object({
  totalUsers: z.number(),
  activeUsers: z.number(),
  suspendedUsers: z.number(),
  totalForms: z.number(),
  publishedForms: z.number(),
  publicForms: z.number(),
  totalResponses: z.number(),
});

const recentFormOutput = z.object({
  id: z.string().uuid(),
  title: z.string(),
  slug: z.string(),
  status: z.string(),
  visibility: z.string(),
  responseCount: z.number(),
  createdAt: z.date(),
});

const adminFormOutput = z.object({
  id: z.string().uuid(),
  title: z.string(),
  slug: z.string(),
  status: z.string(),
  visibility: z.string(),
  responseCount: z.number(),
  createdAt: z.date(),
  isTemplate: z.boolean(),
  owner: z.object({
    name: z.string().nullable(),
    email: z.string(),
  }).nullable(),
});

const listAllFormsOutput = z.object({
  items: z.array(adminFormOutput),
  total: z.number(),
});

const getUserDashboardOutput = z.object({
  user: z.object({
    id: z.string().uuid(),
    name: z.string(),
    email: z.string(),
    role: z.string(),
    isActive: z.boolean(),
    createdAt: z.date(),
  }),
  stats: z.object({
    totalForms: z.number(),
    publishedForms: z.number(),
    totalResponses: z.number(),
  }),
  forms: z.array(recentFormOutput),
});

export const adminRouter = router({
  getOverview: adminProcedure
    .meta({ openapi: { method: "GET", path: "/admin/overview" } })
    .output(adminOverviewOutput)
    .query(async () => {
      return adminService.getOverview();
    }),

  listRecentForms: adminProcedure
    .meta({ openapi: { method: "GET", path: "/admin/forms/recent" } })
    .input(z.object({ limit: z.number().int().min(1).max(20).default(8) }))
    .output(z.array(recentFormOutput))
    .query(async ({ input }) => {
      return adminService.listRecentForms(input.limit);
    }),

   listAllForms: adminProcedure
    .meta({ openapi: { method: "GET", path: "/admin/forms" } })
    .input(
      z.object({
        limit: z.number().int().min(1).max(100).default(50),
        offset: z.number().int().min(0).default(0),
        search: z.string().optional(),
        visibility: z.enum(["all", "public", "unlisted", "private"]).optional(),
      })
    )
    .output(listAllFormsOutput)
    .query(async ({ input }) => {
      return adminService.listAllForms(input.limit, input.offset, input.search, input.visibility);
    }),

  listUsers: adminProcedure
    .meta({ openapi: { method: "GET", path: "/admin/users" } })
    .input(
      z.object({
        limit: z.number().int().min(1).max(50).default(20),
        offset: z.number().int().min(0).default(0),
        search: z.string().optional(),
        role: z.enum(["creator", "admin", "moderator"]).optional(),
      })
    )
    .output(
      z.object({
        items: z.array(
          z.object({
            id: z.string().uuid(),
            name: z.string(),
            email: z.string(),
            role: z.string(),
            isActive: z.boolean(),
            createdAt: z.date(),
            totalForms: z.number(),
          })
        ),
        total: z.number(),
      })
    )
    .query(async ({ input }) => {
      return adminService.listUsers(input.limit, input.offset, input.search, input.role);
    }),

  getUserDashboard: adminProcedure
    .meta({ openapi: { method: "GET", path: "/admin/users/{userId}/dashboard" } })
    .input(z.object({ userId: z.string().uuid() }))
    .output(getUserDashboardOutput)
    .query(async ({ input }) => {
      return adminService.getUserDashboard(input.userId);
    }),

  suspendUser: adminProcedure
    .meta({ openapi: { method: "POST", path: "/admin/users/{userId}/suspend" } })
    .input(z.object({ userId: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await adminService.suspendUser(ctx.user.id, input.userId);
      return { success: true };
    }),

  activateUser: adminProcedure
    .meta({ openapi: { method: "POST", path: "/admin/users/{userId}/activate" } })
    .input(z.object({ userId: z.string().uuid() }))
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await adminService.activateUser(ctx.user.id, input.userId);
      return { success: true };
    }),

  updateUserRole: adminProcedure
    .meta({ openapi: { method: "POST", path: "/admin/users/{userId}/role" } })
    .input(
      z.object({
        userId: z.string().uuid(),
        role: z.enum(["creator", "admin", "moderator"]),
      }),
    )
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await adminService.updateUserRole(ctx.user.id, input.userId, input.role);
      return { success: true };
    }),

  toggleFormTemplate: adminProcedure
    .meta({ openapi: { method: "POST", path: "/admin/forms/{formId}/template" } })
    .input(
      z.object({
        formId: z.string().uuid(),
        isTemplate: z.boolean(),
      }),
    )
    .output(z.object({ success: z.boolean() }))
    .mutation(async ({ input, ctx }) => {
      await adminService.toggleFormTemplate(ctx.user.id, input.formId, input.isTemplate);
      return { success: true };
    }),
});

export type AdminRouter = typeof adminRouter;
