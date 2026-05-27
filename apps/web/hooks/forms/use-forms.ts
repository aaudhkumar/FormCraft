"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { trpc } from "~/trpc/create-client";
import type { RouterInputs, RouterOutputs } from "@repo/trpc/client";

export type FormSummary = RouterOutputs["forms"]["list"]["items"][number];
export type FormDetail = RouterOutputs["forms"]["getById"];
export type PublicFormDetail = RouterOutputs["forms"]["getBySlug"];
export type FormFilters = RouterInputs["forms"]["list"];

const defaultFilters: FormFilters = {
  limit: 20,
  offset: 0,
  sortBy: "updatedAt",
  sortDirection: "desc",
  includeArchived: false,
  includeDeleted: false,
};

export function useForms(filters: Partial<FormFilters> = {}) {
  const input = useMemo<FormFilters>(
    () => ({ ...defaultFilters, ...filters }),
    [
      filters.limit,
      filters.offset,
      filters.status,
      filters.visibility,
      filters.search,
      filters.includeArchived,
      filters.includeDeleted,
      filters.sortBy,
      filters.sortDirection,
    ],
  );

  return trpc.forms.list.useQuery(input);
}

export function useSearchForms(input: RouterInputs["forms"]["search"]) {
  return trpc.forms.search.useQuery(input, {
    enabled: input.search.trim().length > 0,
  });
}

export function usePublicForms(input: Partial<RouterInputs["forms"]["listPublic"]> = {}) {
  return trpc.forms.listPublic.useQuery({
    limit: 24,
    offset: 0,
    sortBy: "publishedAt",
    sortDirection: "desc",
    ...input,
  });
}

export function useFormById(id: string | null | undefined) {
  return trpc.forms.getById.useQuery({ id: id ?? "" }, { enabled: Boolean(id) });
}

export function useFormPreview(id: string | null | undefined) {
  return trpc.forms.preview.useQuery({ id: id ?? "" }, { enabled: Boolean(id) });
}

export function usePublicForm(slug: string | null | undefined, password?: string) {
  return trpc.forms.getBySlug.useQuery(
    { slug: slug ?? "missing-form", password },
    {
      enabled: Boolean(slug),
      retry: false,
    },
  );
}

export function useFormActions() {
  const utils = trpc.useUtils();

  const invalidateForms = async (formId?: string) => {
    await Promise.all([
      utils.forms.list.invalidate(),
      utils.forms.search.invalidate(),
      utils.forms.listPublic.invalidate(),
      formId ? utils.forms.getById.invalidate({ id: formId }) : Promise.resolve(),
      formId ? utils.forms.preview.invalidate({ id: formId }) : Promise.resolve(),
    ]);
  };

  const create = trpc.forms.create.useMutation({
    onSuccess: async () => {
      toast.success("Form created");
      await invalidateForms();
    },
    onError: (error) => toast.error(error.message),
  });

  const update = trpc.forms.update.useMutation({
    onSuccess: async (form) => {
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  const publish = trpc.forms.publish.useMutation({
    onSuccess: async (form) => {
      toast.success("Form published");
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  const unpublish = trpc.forms.unpublish.useMutation({
    onSuccess: async (form) => {
      toast.success("Form unpublished");
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  const archive = trpc.forms.archive.useMutation({
    onSuccess: async (form) => {
      toast.success("Form archived");
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  const clone = trpc.forms.clone.useMutation({
    onSuccess: async () => {
      toast.success("Form duplicated");
      await invalidateForms();
    },
    onError: (error) => toast.error(error.message),
  });

  const remove = trpc.forms.delete.useMutation({
    onSuccess: async () => {
      toast.success("Form moved to trash");
      await invalidateForms();
    },
    onError: (error) => toast.error(error.message),
  });

  const restore = trpc.forms.restore.useMutation({
    onSuccess: async (form) => {
      toast.success("Form restored");
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  const updateVisibility = trpc.forms.updateVisibility.useMutation({
    onSuccess: async (form) => {
      toast.success("Visibility updated");
      await invalidateForms(form.id);
    },
    onError: (error) => toast.error(error.message),
  });

  return {
    create,
    update,
    publish,
    unpublish,
    archive,
    clone,
    delete: remove,
    restore,
    updateVisibility,
    invalidateForms,
    isMutating:
      create.isPending ||
      update.isPending ||
      publish.isPending ||
      unpublish.isPending ||
      archive.isPending ||
      clone.isPending ||
      remove.isPending ||
      restore.isPending ||
      updateVisibility.isPending,
  };
}
