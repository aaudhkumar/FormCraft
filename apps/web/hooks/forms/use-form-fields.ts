"use client";

import { toast } from "sonner";
import { trpc } from "~/trpc/create-client";
import type { RouterInputs, RouterOutputs } from "@repo/trpc/client";

export type BuilderField = RouterOutputs["formFields"]["list"][number];
export type FieldType = BuilderField["fieldType"];
export type CreateFieldInput = RouterInputs["formFields"]["create"];
export type UpdateFieldInput = RouterInputs["formFields"]["update"];

export function useFormFields(formId: string | null | undefined) {
  return trpc.formFields.list.useQuery({ formId: formId ?? "" }, { enabled: Boolean(formId) });
}

export function useFieldActions(formId: string) {
  const utils = trpc.useUtils();

  const invalidateFields = async () => {
    await Promise.all([
      utils.formFields.list.invalidate({ formId }),
      utils.forms.getById.invalidate({ id: formId }),
      utils.forms.preview.invalidate({ id: formId }),
    ]);
  };

  const create = trpc.formFields.create.useMutation({
    onSuccess: async () => {
      toast.success("Field added");
      await invalidateFields();
    },
    onError: (error) => toast.error(error.message),
  });

  const update = trpc.formFields.update.useMutation({
    onMutate: async (nextField) => {
      await utils.formFields.list.cancel({ formId });
      const previous = utils.formFields.list.getData({ formId });
      if (previous) {
        utils.formFields.list.setData({ formId }, (fields) =>
          fields?.map((field) =>
            field.id === nextField.id ? ({ ...field, ...nextField } as BuilderField) : field,
          ),
        );
      }
      return { previous };
    },
    onError: (error, _input, context) => {
      toast.error(error.message);
      if (context?.previous) utils.formFields.list.setData({ formId }, context.previous);
    },
    onSettled: invalidateFields,
  });

  const remove = trpc.formFields.delete.useMutation({
    onSuccess: async () => {
      toast.success("Field removed");
      await invalidateFields();
    },
    onError: (error) => toast.error(error.message),
  });

  const duplicate = trpc.formFields.duplicate.useMutation({
    onSuccess: async () => {
      toast.success("Field duplicated");
      await invalidateFields();
    },
    onError: (error) => toast.error(error.message),
  });

  const reorder = trpc.formFields.reorder.useMutation({
    onMutate: async ({ orderedFieldIds }) => {
      await utils.formFields.list.cancel({ formId });
      const previous = utils.formFields.list.getData({ formId });
      if (previous) {
        const byId = new Map(previous.map((field) => [field.id, field]));
        utils.formFields.list.setData(
          { formId },
          orderedFieldIds
            .map((id, index) => {
              const field = byId.get(id);
              return field ? { ...field, fieldOrder: index } : null;
            })
            .filter(Boolean) as BuilderField[],
        );
      }
      return { previous };
    },
    onError: (error, _input, context) => {
      toast.error(error.message);
      if (context?.previous) utils.formFields.list.setData({ formId }, context.previous);
    },
    onSettled: invalidateFields,
  });

  return {
    create,
    update,
    delete: remove,
    duplicate,
    reorder,
    invalidateFields,
    isMutating:
      create.isPending ||
      update.isPending ||
      remove.isPending ||
      duplicate.isPending ||
      reorder.isPending,
  };
}
