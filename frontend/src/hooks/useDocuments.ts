'use client';

import * as React from 'react';
import { useDocumentStore } from '@/stores/document.store';
import type { GetDocumentsParams, DocumentStatus } from '@/types/document.types';

// ── Default filters ──────────────────────────────────

const DEFAULT_FILTERS: GetDocumentsParams = {
  page: 1,
  limit: 12,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

// ── Hook ─────────────────────────────────────────────

export function useDocuments(initialFilters?: Partial<GetDocumentsParams>) {
  const documents = useDocumentStore((s) => s.documents);
  const total = useDocumentStore((s) => s.total);
  const page = useDocumentStore((s) => s.page);
  const limit = useDocumentStore((s) => s.limit);
  const isLoading = useDocumentStore((s) => s.isLoading);
  const error = useDocumentStore((s) => s.error);
  const fetchDocuments = useDocumentStore((s) => s.fetchDocuments);

  const [filters, setFiltersRaw] = React.useState<GetDocumentsParams>({
    ...DEFAULT_FILTERS,
    ...initialFilters,
  });

  // Debounced search value
  const [debouncedSearch, setDebouncedSearch] = React.useState(
    filters.search ?? '',
  );

  // Debounce search input (300ms)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search ?? '');
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.search]);

  // Fetch whenever filters or debounced search change
  React.useEffect(() => {
    const params: GetDocumentsParams = {
      ...filters,
      search: debouncedSearch || undefined,
    };
    fetchDocuments(params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.page,
    filters.limit,
    filters.mimeType,
    filters.status,
    filters.sortBy,
    filters.sortOrder,
    debouncedSearch,
    fetchDocuments,
  ]);

  // Pagination helpers
  const totalPages = Math.max(1, Math.ceil(total / (filters.limit ?? 12)));

  const goToPage = React.useCallback(
    (p: number) => {
      if (p < 1 || p > totalPages) return;
      setFiltersRaw((prev) => ({ ...prev, page: p }));
    },
    [totalPages],
  );

  const nextPage = React.useCallback(() => {
    goToPage((filters.page ?? 1) + 1);
  }, [filters.page, goToPage]);

  const prevPage = React.useCallback(() => {
    goToPage((filters.page ?? 1) - 1);
  }, [filters.page, goToPage]);

  // Set filters — reset to page 1 when non-page filter changes
  const setFilters = React.useCallback(
    (
      updater:
        | Partial<GetDocumentsParams>
        | ((prev: GetDocumentsParams) => GetDocumentsParams),
    ) => {
      setFiltersRaw((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };

        // Reset to page 1 when any filter except page changes
        const filtersChanged =
          next.search !== prev.search ||
          next.mimeType !== prev.mimeType ||
          next.status !== prev.status ||
          next.sortBy !== prev.sortBy ||
          next.sortOrder !== prev.sortOrder;

        return filtersChanged ? { ...next, page: 1 } : next;
      });
    },
    [],
  );

  const refetch = React.useCallback(() => {
    const params: GetDocumentsParams = {
      ...filters,
      search: debouncedSearch || undefined,
    };
    fetchDocuments(params);
  }, [filters, debouncedSearch, fetchDocuments]);

  // Convenience setters
  const setSearch = React.useCallback(
    (search: string) => setFilters({ search }),
    [setFilters],
  );

  const setStatus = React.useCallback(
    (status: DocumentStatus | undefined) => setFilters({ status }),
    [setFilters],
  );

  const setMimeType = React.useCallback(
    (mimeType: string | undefined) => setFilters({ mimeType }),
    [setFilters],
  );

  const setSortBy = React.useCallback(
    (sortBy: GetDocumentsParams['sortBy']) => setFilters({ sortBy }),
    [setFilters],
  );

  const setSortOrder = React.useCallback(
    (sortOrder: GetDocumentsParams['sortOrder']) => setFilters({ sortOrder }),
    [setFilters],
  );

  return {
    // Data
    documents,
    total,
    isLoading,
    error,

    // Filters
    filters,
    setFilters,
    setSearch,
    setStatus,
    setMimeType,
    setSortBy,
    setSortOrder,

    // Pagination
    page: filters.page ?? 1,
    totalPages,
    goToPage,
    nextPage,
    prevPage,

    // Actions
    refetch,
  } as const;
}
