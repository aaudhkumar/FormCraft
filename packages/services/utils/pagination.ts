export interface PaginationInput {
  limit: number;
  offset: number;
}

export function createPaginationMeta(input: PaginationInput, total: number) {
  return {
    limit: input.limit,
    offset: input.offset,
    total,
    hasMore: input.offset + input.limit < total,
  };
}
