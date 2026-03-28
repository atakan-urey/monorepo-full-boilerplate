/**
 * Data Table Types
 * Shared types for the AppDataTable component system.
 */

/** Filter state for table pagination and sorting */
export interface TableFilterState {
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

/** Full persistence state stored in localStorage per tableId */
export interface TablePersistenceState {
  filters: TableFilterState;
  columnVisibility: Record<string, boolean>;
  columnWidths: Record<string, number>;
  customQueries: Record<string, unknown>;
}

/** Customizable text labels for i18n support */
export interface AppDataTableTexts {
  /** Search input placeholder. Default: "Search..." */
  search?: string;
  /** Empty state message. Default: "No results found" */
  noResults?: string;
  /** Total rows text pattern. Use {count} for interpolation. Default: "Total {count} rows" */
  totalRows?: string;
  /** Items per page label. Default: "Rows per page" */
  itemsPerPage?: string;
  /** Column visibility dropdown label. Default: "Columns" */
  columns?: string;
  /** Filter section label. Default: "Filters" */
  filters?: string;
  /** Clear filters button label. Default: "Clear filters" */
  clearFilters?: string;
}
