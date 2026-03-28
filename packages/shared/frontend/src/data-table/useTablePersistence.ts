'use client';

import type { TableFilterState, TablePersistenceState } from '@boilerplate/types';

import { useLocalStorage } from '../hooks/useLocalStorage';

const DEFAULT_FILTERS: TableFilterState = {
  page: 0,
  pageSize: 10,
  sortBy: 'createdAt',
  sortOrder: 'desc',
};

export interface UseTablePersistenceOptions {
  defaultFilters?: Partial<TableFilterState>;
  persist?: boolean;
}

export function useTablePersistence(tableId: string, options?: UseTablePersistenceOptions) {
  const defaultFilters = options?.defaultFilters;
  const _persist = options?.persist ?? true;
  void _persist;

  const mergedDefaults: TableFilterState = {
    ...DEFAULT_FILTERS,
    ...(defaultFilters !== undefined ? defaultFilters : {}),
  };

  const initialState: TablePersistenceState = {
    filters: mergedDefaults,
    columnVisibility: {},
    columnWidths: {},
    customQueries: {},
  };

  const [state, setState, clearState] = useLocalStorage<TablePersistenceState>(
    `table-state-${tableId}`,
    initialState,
  );

  const setFilters = (update: Partial<TableFilterState>) => {
    setState((prev) => {
      const newFilters = { ...prev.filters, ...update };
      // Bail out if nothing changed — return same ref so React skips re-render
      const changed = Object.keys(update).some(
        (k) =>
          prev.filters[k as keyof TableFilterState] !== newFilters[k as keyof TableFilterState],
      );
      if (!changed) return prev;
      return { ...prev, filters: newFilters };
    });
  };

  const resetFilters = () => {
    setState((prev) => ({
      ...prev,
      filters: mergedDefaults,
    }));
  };

  const setColumnVisibility = (visibility: Record<string, boolean>) => {
    setState((prev) => ({ ...prev, columnVisibility: visibility }));
  };

  const toggleColumn = (columnId: string) => {
    setState((prev) => ({
      ...prev,
      columnVisibility: {
        ...prev.columnVisibility,
        [columnId]: !(prev.columnVisibility[columnId] ?? true),
      },
    }));
  };

  const setColumnWidth = (columnId: string, width: number) => {
    setState((prev) => ({
      ...prev,
      columnWidths: { ...prev.columnWidths, [columnId]: width },
    }));
  };

  const setCustomQuery = (key: string, value: unknown) => {
    setState((prev) => ({
      ...prev,
      customQueries: { ...prev.customQueries, [key]: value },
    }));
  };

  const getCustomQuery = <T>(key: string): T | undefined => {
    return state.customQueries[key] as T | undefined;
  };

  return {
    filters: state.filters,
    setFilters,
    resetFilters,
    columnVisibility: state.columnVisibility,
    setColumnVisibility,
    toggleColumn,
    columnWidths: state.columnWidths,
    setColumnWidth,
    customQueries: state.customQueries,
    setCustomQuery,
    getCustomQuery,
    clearAll: clearState,
  };
}
