import { formsService } from "@repo/services/forms";
import { fieldOutput } from "@repo/services/form-fields/model";
import { z } from "../../schema";
import { protectedProcedure, publicProcedure, rateLimit, router } from "../../trpc";
import {
  cloneFormInput,
  createFormInput,
  formIdInput,
  formOutput,
  formPageOutput,
  formSlugInput,
  listFormsOutput,
  listPublicFormsInput,
  listUserFormsInput,
  publishFormInput,
  searchFormsInput,
  updateFormInput,
  updateFormVisibilityInput,
} from "./model";

const formDetailOutput = z.object({
  form: formOutput,
  pages: z.array(formPageOutput),
  fields: z.array(
    fieldOutput
      .omit({
        options: true,
      })
      .extend({
        options: z.array(
          z.object({
            id: z.string().uuid(),
            fieldId: z.string().uuid(),
            label: z.string(),
            value: z.string(),
            optionOrder: z.number(),
            createdAt: z.date(),
          }),
        ),
      }),
  ),
});

export const formsRouter = router({
  create: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms" } })
    .input(createFormInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.createForm(ctx.user.id, input)),

  update: protectedProcedure
    .meta({ openapi: { method: "PATCH", path: "/forms/{id}" } })
    .input(updateFormInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.updateForm(ctx.user.id, input)),

  delete: protectedProcedure
    .meta({ openapi: { method: "DELETE", path: "/forms/{id}" } })
    .input(formIdInput)
    .output(z.object({ success: z.literal(true) }))
    .mutation(({ input, ctx }) => formsService.deleteForm(ctx.user.id, input)),

  restore: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{id}/restore" } })
    .input(formIdInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.restoreForm(ctx.user.id, input)),

  clone: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{id}/clone" } })
    .input(cloneFormInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.cloneForm(ctx.user.id, input)),

  publish: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{id}/publish" } })
    .input(publishFormInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.publishForm(ctx.user.id, input)),

  unpublish: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{id}/unpublish" } })
    .input(formIdInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.unpublishForm(ctx.user.id, input)),

  archive: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{id}/archive" } })
    .input(formIdInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.archiveForm(ctx.user.id, input)),

  updateVisibility: protectedProcedure
    .meta({ openapi: { method: "PATCH", path: "/forms/{id}/visibility" } })
    .input(updateFormVisibilityInput)
    .output(formOutput)
    .mutation(({ input, ctx }) => formsService.updateVisibility(ctx.user.id, input)),

  preview: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{id}/preview" } })
    .input(formIdInput)
    .output(formDetailOutput)
    .query(({ input, ctx }) => formsService.previewForm(ctx.user.id, input)),

  getById: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{id}" } })
    .input(formIdInput)
    .output(formDetailOutput)
    .query(({ input, ctx }) => formsService.getFormById(ctx.user.id, input)),

  getBySlug: publicProcedure
    .meta({ openapi: { method: "GET", path: "/public/forms/{slug}" } })
    .use(rateLimit(60, 60 * 1000))
    .input(formSlugInput)
    .output(formDetailOutput)
    .query(({ input }) => formsService.getFormBySlug(input)),

  list: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms" } })
    .input(listUserFormsInput)
    .output(listFormsOutput)
    .query(({ input, ctx }) => formsService.getUserForms(ctx.user.id, input)),

  listPublic: publicProcedure
    .meta({ openapi: { method: "GET", path: "/public/forms" } })
    .use(rateLimit(100, 60 * 1000))
    .input(listPublicFormsInput)
    .output(listFormsOutput)
    .query(({ input }) => formsService.listPublicForms(input)),

  search: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/search" } })
    .input(searchFormsInput)
    .output(listFormsOutput)
    .query(({ input, ctx }) => formsService.search(ctx.user.id, input)),
});

export type FormsRouter = typeof formsRouter;
