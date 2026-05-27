"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { RouterInputs } from "@repo/trpc/client";
import { trpc } from "~/trpc/create-client";
import {
  useFieldActions,
  useFormFields,
  type BuilderField,
  type FieldType,
} from "./use-form-fields";
import { useFormActions, useFormById } from "./use-forms";

export function useFormBuilder(formId: string) {
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const pendingFormPatch = useRef<RouterInputs["forms"]["update"] | null>(null);
  const pendingFieldPatches = useRef<Record<string, Partial<BuilderField>>>({});
  const formDebounceTimer = useRef<number | null>(null);
  const fieldDebounceTimers = useRef<Record<string, number>>({});

  const formQuery = useFormById(formId);
  const fieldsQuery = useFormFields(formId);
  const formActions = useFormActions();
  const fieldActions = useFieldActions(formId);
  const utils = trpc.useUtils();

  const fields = useMemo(
    () => [...(fieldsQuery.data ?? [])].sort((a, b) => a.fieldOrder - b.fieldOrder),
    [fieldsQuery.data],
  );

  const selectedField = useMemo(
    () => fields.find((field) => field.id === selectedFieldId) ?? fields[0] ?? null,
    [fields, selectedFieldId],
  );

  useEffect(() => {
    if (!selectedFieldId && fields[0]) setSelectedFieldId(fields[0].id);
  }, [fields, selectedFieldId]);

  // Clean up all debounce timers on unmount
  useEffect(() => {
    return () => {
      if (formDebounceTimer.current) {
        window.clearTimeout(formDebounceTimer.current);
      }
      Object.values(fieldDebounceTimers.current).forEach((timer) => {
        window.clearTimeout(timer);
      });
    };
  }, []);

  // 1. High-Performance Debounced Form Autosave (Optimistic UI & Buffer)
  const autosaveForm = useCallback(
    (patch: Omit<RouterInputs["forms"]["update"], "id">) => {
      // Update Next Query Cache instantly in local memory
      utils.forms.getById.setData({ id: formId }, (oldData) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          form: {
            ...oldData.form,
            ...patch,
          } as any,
        };
      });

      // Buffer patch
      pendingFormPatch.current = { id: formId, ...pendingFormPatch.current, ...patch };

      // Debounce saving to database
      if (formDebounceTimer.current) {
        window.clearTimeout(formDebounceTimer.current);
      }

      formDebounceTimer.current = window.setTimeout(() => {
        const finalPatch = pendingFormPatch.current;
        if (!finalPatch) return;

        pendingFormPatch.current = null;
        formDebounceTimer.current = null;

        formActions.update.mutate(finalPatch);
      }, 700);
    },
    [formId, formActions.update, utils],
  );

  const addField = useCallback(
    (fieldType: FieldType) => {
      const baseLabel = fieldType
        .split("_")
        .map((part) => part[0]?.toUpperCase() + part.slice(1))
        .join(" ");

      const options = ["single_select", "multi_select", "dropdown", "checkbox"].includes(fieldType)
        ? [
            { label: "Option 1", value: "option_1", optionOrder: 0 },
            { label: "Option 2", value: "option_2", optionOrder: 1 },
          ]
        : [];

      fieldActions.create.mutate(
        {
          formId,
          fieldType,
          label: baseLabel,
          fieldOrder: fields.length,
          isRequired: false,
          validationRules: {},
          uiConfig: {},
          conditionalConfig: { rules: [], logic: "all" },
          options,
        },
        { onSuccess: (field) => setSelectedFieldId(field.id) },
      );
    },
    [fieldActions.create, fields.length, formId],
  );

  // 2. High-Performance Debounced Field Autosave (Optimistic UI & Buffer)
  const updateField = useCallback(
    (fieldId: string, patch: Partial<BuilderField>) => {
      // Instantly update query cache to keep the input focus and state completely local & fluid
      utils.formFields.list.setData({ formId }, (oldFields) =>
        oldFields?.map((item) =>
          item.id === fieldId ? ({ ...item, ...patch } as BuilderField) : item,
        ),
      );

      // Buffer patch
      if (!pendingFieldPatches.current[fieldId]) {
        pendingFieldPatches.current[fieldId] = {};
      }
      pendingFieldPatches.current[fieldId] = {
        ...pendingFieldPatches.current[fieldId],
        ...patch,
      };

      // Debounce saving
      if (fieldDebounceTimers.current[fieldId]) {
        window.clearTimeout(fieldDebounceTimers.current[fieldId]);
      }

      fieldDebounceTimers.current[fieldId] = window.setTimeout(() => {
        const finalPatch = pendingFieldPatches.current[fieldId];
        if (!finalPatch) return;

        delete pendingFieldPatches.current[fieldId];
        delete fieldDebounceTimers.current[fieldId];

        const field = fields.find((item) => item.id === fieldId);
        if (!field) return;

        fieldActions.update.mutate({
          id: fieldId,
          formId,
          label: finalPatch.label !== undefined ? finalPatch.label : field.label,
          description:
            finalPatch.description !== undefined ? finalPatch.description : field.description,
          placeholder:
            finalPatch.placeholder !== undefined ? finalPatch.placeholder : field.placeholder,
          fieldType: finalPatch.fieldType !== undefined ? finalPatch.fieldType : field.fieldType,
          isRequired:
            finalPatch.isRequired !== undefined ? finalPatch.isRequired : field.isRequired,
          fieldOrder:
            finalPatch.fieldOrder !== undefined ? finalPatch.fieldOrder : field.fieldOrder,
          validationRules: (finalPatch.validationRules !== undefined
            ? finalPatch.validationRules
            : field.validationRules) as any,
          uiConfig: (finalPatch.uiConfig !== undefined
            ? finalPatch.uiConfig
            : field.uiConfig) as any,
          conditionalConfig: (finalPatch.conditionalConfig !== undefined
            ? finalPatch.conditionalConfig
            : field.conditionalConfig) as any,
          defaultValue:
            finalPatch.defaultValue !== undefined
              ? finalPatch.defaultValue
              : (field.defaultValue ?? undefined),
          options: (finalPatch.options !== undefined ? finalPatch.options : field.options)?.map(
            (option) => ({
              id: option.id,
              label: option.label,
              value: option.value,
              optionOrder: option.optionOrder,
            }),
          ),
        });
      }, 800);
    },
    [fieldActions.update, fields, formId, utils],
  );

  const moveField = useCallback(
    (fieldId: string, direction: "up" | "down") => {
      const index = fields.findIndex((field) => field.id === fieldId);
      if (index < 0) return;
      const nextIndex = direction === "up" ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= fields.length) return;

      const next = [...fields];
      const [field] = next.splice(index, 1);
      if (!field) return;
      next.splice(nextIndex, 0, field);
      fieldActions.reorder.mutate({ formId, orderedFieldIds: next.map((item) => item.id) });
    },
    [fieldActions.reorder, fields, formId],
  );

  return {
    form: formQuery.data?.form ?? null,
    pages: formQuery.data?.pages ?? [],
    fields,
    selectedField,
    selectedFieldId,
    setSelectedFieldId,
    isLoading: formQuery.isLoading || fieldsQuery.isLoading,
    error: formQuery.error ?? fieldsQuery.error,
    isSaving: formActions.update.isPending || fieldActions.isMutating,
    formActions,
    fieldActions,
    autosaveForm,
    addField,
    updateField,
    moveField,
  };
}
