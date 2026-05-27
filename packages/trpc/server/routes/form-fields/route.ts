import { formFieldsService } from "@repo/services/form-fields";
import {
  createFieldInput,
  duplicateFieldInput,
  fieldIdInput,
  fieldOutput,
  listFieldsInput,
  reorderFieldsInput,
  updateFieldInput,
} from "@repo/services/form-fields/model";
import { z } from "../../schema";
import { protectedProcedure, router } from "../../trpc";

export const formFieldsRouter = router({
  create: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{formId}/fields" } })
    .input(createFieldInput)
    .output(fieldOutput)
    .mutation(({ input, ctx }) => formFieldsService.createField(ctx.user.id, input)),

  update: protectedProcedure
    .meta({ openapi: { method: "PATCH", path: "/forms/{formId}/fields/{id}" } })
    .input(updateFieldInput)
    .output(fieldOutput)
    .mutation(({ input, ctx }) => formFieldsService.updateField(ctx.user.id, input)),

  delete: protectedProcedure
    .meta({ openapi: { method: "DELETE", path: "/forms/{formId}/fields/{id}" } })
    .input(fieldIdInput)
    .output(z.object({ success: z.literal(true) }))
    .mutation(({ input, ctx }) => formFieldsService.deleteField(ctx.user.id, input)),

  duplicate: protectedProcedure
    .meta({ openapi: { method: "POST", path: "/forms/{formId}/fields/{id}/duplicate" } })
    .input(duplicateFieldInput)
    .output(fieldOutput)
    .mutation(({ input, ctx }) => formFieldsService.duplicateField(ctx.user.id, input)),

  reorder: protectedProcedure
    .meta({ openapi: { method: "PUT", path: "/forms/{formId}/fields/reorder" } })
    .input(reorderFieldsInput)
    .output(z.array(fieldOutput))
    .mutation(({ input, ctx }) => formFieldsService.reorderFields(ctx.user.id, input)),

  list: protectedProcedure
    .meta({ openapi: { method: "GET", path: "/forms/{formId}/fields" } })
    .input(listFieldsInput)
    .output(z.array(fieldOutput))
    .query(({ input, ctx }) => formFieldsService.listFields(ctx.user.id, input)),
});

export type FormFieldsRouter = typeof formFieldsRouter;
