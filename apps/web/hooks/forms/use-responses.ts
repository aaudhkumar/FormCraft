"use client";

import { useEffect, useMemo, useState } from "react";
import { trpc } from "~/trpc/create-client";
import type { RouterOutputs } from "@repo/trpc/client";

export type ResponseItem = RouterOutputs["responses"]["list"]["items"][number];

const PAGE_SIZE = 20;

export function useResponses(formId: string, status?: string, sortBy?: "submitted_at" | "anonymous" | "email") {
  const [offset, setOffset] = useState(0);
  const [items, setItems] = useState<ResponseItem[]>([]);

  const query = trpc.responses.list.useQuery(
    { formId, limit: PAGE_SIZE, offset, includeAnswers: false, status: status as any, sortBy },
    { enabled: Boolean(formId) },
  );

  useEffect(() => {
    setOffset(0);
    setItems([]);
  }, [status, sortBy]);

  useEffect(() => {
    if (!query.data?.items) return;
    setItems((prev) => {
      const existing = new Set(prev.map((item) => item.id));
      const next = query.data.items.filter((item) => !existing.has(item.id));
      return offset === 0 ? query.data.items : [...prev, ...next];
    });
  }, [query.data?.items, offset]);

  const pagination = query.data?.pagination;
  const hasMore = pagination ? pagination.hasMore : false;

  const loadMore = () => {
    if (!hasMore || query.isFetching) return;
    setOffset((prev) => prev + PAGE_SIZE);
  };

  const refresh = () => {
    setOffset(0);
    setItems([]);
    query.refetch();
  };

  return {
    items,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    error: query.error,
    hasMore,
    loadMore,
    refresh,
    pagination,
  };
}
