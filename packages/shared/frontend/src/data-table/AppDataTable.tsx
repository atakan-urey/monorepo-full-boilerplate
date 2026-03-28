'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';

// MUI Imports
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

// TanStack Table Imports
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  getExpandedRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnSizingState,
  type VisibilityState,
  type RowSelectionState,
  type ExpandedState,
  type OnChangeFn,
} from '@tanstack/react-table';

// Type Imports
import type { TableFilterState, AppDataTableTexts } from '@boilerplate/types';

// Internal Imports
import { useTablePersistence } from './useTablePersistence';
import { DataTableToolbar } from './DataTableToolbar';
import { DataTableColumnHeader } from './DataTableColumnHeader';
import { TablePaginationComponent } from './TablePaginationComponent';

// Expand icon as inline SVG
const ExpandIcon = ({ expanded }: { expanded: boolean }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    style={{
      transform: expanded ? 'rotate(90deg)' : 'rotate(0deg)',
      transition: 'transform 150ms ease',
    }}
  >
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export interface AppDataTableProps<TData> {
  /** Unique identifier for persistence */
  tableId: string;
  /** Table data rows */
  data: TData[];
  /** TanStack column definitions */
  columns: ColumnDef<TData, unknown>[];

  /** Total rows for server-side pagination */
  total?: number;
  /** Loading state */
  loading?: boolean;

  /** Called when any filter changes (pagination, sort, search) */
  onFilterChange?: (filters: TableFilterState & { search: string }) => void;
  /** Called when a row is clicked */
  onRowClick?: (row: TData) => void;
  /** Called when row selection changes */
  onSelectionChange?: (rows: TData[]) => void;

  /** Enable search input. Default: true */
  searchable?: boolean;
  /** Enable filter area. Default: false */
  filterable?: boolean;
  /** Enable column visibility toggle. Default: false */
  columnFilterable?: boolean;
  /** Persist filters to localStorage. Default: true */
  persistFilters?: boolean;
  /** Enable row hover highlight. Default: true */
  hover?: boolean;
  /** Dense table padding. Default: false */
  dense?: boolean;
  /** Sticky header. Default: false */
  stickyHeader?: boolean;

  /** Enable column sorting. Default: true */
  enableSorting?: boolean;
  /** Enable column resizing. Default: true */
  enableColumnResizing?: boolean;
  /** Enable row selection with checkboxes. Default: false */
  enableRowSelection?: boolean;
  /** Enable row expansion. Default: false */
  enableExpanding?: boolean;

  /** Server-side pagination. Default: true */
  manualPagination?: boolean;
  /** Server-side sorting. Default: true */
  manualSorting?: boolean;
  /** Server-side filtering. Default: true */
  manualFiltering?: boolean;

  /** Page size options. Default: [10, 25, 50] */
  pageSizeOptions?: number[];
  /** Default page size. Default: 10 */
  defaultPageSize?: number;
  /** Default sort column. Default: 'createdAt' */
  defaultSortBy?: string;
  /** Default sort direction. Default: 'desc' */
  defaultSortOrder?: 'asc' | 'desc';

  /** Custom filter area content */
  renderFilterArea?: () => ReactNode;
  /** Custom column filter content */
  renderColumnFilter?: () => ReactNode;
  /** Custom toolbar action buttons */
  renderToolbarActions?: () => ReactNode;
  /** Custom expanded row content */
  renderExpandedRow?: (row: TData) => ReactNode;

  /** i18n text overrides */
  texts?: AppDataTableTexts;

  /** Root paper sx */
  sx?: SxProps<Theme>;
  /** Paper variant. Default: 'elevation' */
  paperVariant?: 'elevation' | 'outlined';
}

export function AppDataTable<TData>({
  tableId,
  data,
  columns: columnsProp,
  total,
  loading = false,
  onFilterChange,
  onRowClick,
  onSelectionChange,
  searchable = true,
  filterable = false,
  columnFilterable = false,
  persistFilters = true,
  hover = true,
  dense = false,
  stickyHeader = false,
  enableSorting = true,
  enableColumnResizing = true,
  enableRowSelection = false,
  enableExpanding = false,
  manualPagination = true,
  manualSorting = true,
  manualFiltering = true,
  pageSizeOptions = [10, 25, 50],
  defaultPageSize = 10,
  defaultSortBy = 'createdAt',
  defaultSortOrder = 'desc',
  renderFilterArea,
  renderColumnFilter,
  renderToolbarActions,
  renderExpandedRow,
  texts,
  sx,
  paperVariant = 'elevation',
}: AppDataTableProps<TData>) {
  // Persistence
  const persistence = useTablePersistence(tableId, {
    persist: persistFilters,
    defaultFilters: {
      pageSize: defaultPageSize,
      sortBy: defaultSortBy,
      sortOrder: defaultSortOrder,
    },
  });

  // Search state (NOT persisted)
  const [search, setSearch] = useState('');

  // TanStack state derived from persistence
  const [sorting, setSorting] = useState<SortingState>(() => [
    { id: persistence.filters.sortBy, desc: persistence.filters.sortOrder === 'desc' },
  ]);

  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>(persistence.columnWidths);

  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
    persistence.columnVisibility,
  );

  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});

  // Build columns with optional selection/expand columns
  const columns = useMemo(() => {
    const cols: ColumnDef<TData, unknown>[] = [];

    // Selection column
    if (enableRowSelection) {
      cols.push({
        id: '_select',
        header: ({ table: tbl }) => (
          <Checkbox
            checked={tbl.getIsAllRowsSelected()}
            indeterminate={tbl.getIsSomeRowsSelected()}
            onChange={tbl.getToggleAllRowsSelectedHandler()}
            size="small"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            disabled={!row.getCanSelect()}
            onChange={row.getToggleSelectedHandler()}
            size="small"
          />
        ),
        size: 50,
        enableSorting: false,
        enableResizing: false,
        enableHiding: false,
      });
    }

    // Expand column
    if (enableExpanding) {
      cols.push({
        id: '_expand',
        header: () => null,
        cell: ({ row }) =>
          row.getCanExpand() ? (
            <IconButton size="small" onClick={row.getToggleExpandedHandler()}>
              <ExpandIcon expanded={row.getIsExpanded()} />
            </IconButton>
          ) : null,
        size: 50,
        enableSorting: false,
        enableResizing: false,
        enableHiding: false,
      });
    }

    cols.push(...columnsProp);
    return cols;
  }, [columnsProp, enableRowSelection, enableExpanding]);

  // Row count for pagination
  const rowCount = manualPagination ? (total ?? data.length) : data.length;

  // Create table instance
  const table = useReactTable({
    data,
    columns,
    rowCount,
    state: {
      sorting,
      columnSizing,
      columnVisibility,
      rowSelection,
      expanded,
      pagination: {
        pageIndex: persistence.filters.page,
        pageSize: persistence.filters.pageSize,
      },
      ...(!manualFiltering ? { globalFilter: search } : {}),
    },
    onSortingChange: setSorting,
    onColumnSizingChange: setColumnSizing,
    onColumnVisibilityChange: setColumnVisibility as OnChangeFn<VisibilityState>,
    onRowSelectionChange: setRowSelection,
    onExpandedChange: setExpanded,
    onPaginationChange: (updater) => {
      const currentPagination = {
        pageIndex: persistence.filters.page,
        pageSize: persistence.filters.pageSize,
      };
      const newPagination = typeof updater === 'function' ? updater(currentPagination) : updater;
      persistence.setFilters({
        page: newPagination.pageIndex,
        pageSize: newPagination.pageSize,
      });
    },
    getCoreRowModel: getCoreRowModel(),
    ...(enableSorting && !manualSorting ? { getSortedRowModel: getSortedRowModel() } : {}),
    ...(!manualPagination ? { getPaginationRowModel: getPaginationRowModel() } : {}),
    ...(!manualFiltering ? { getFilteredRowModel: getFilteredRowModel() } : {}),
    ...(enableExpanding ? { getExpandedRowModel: getExpandedRowModel() } : {}),
    manualPagination,
    manualSorting,
    manualFiltering,
    enableSorting,
    enableColumnResizing,
    columnResizeMode: 'onChange',
    enableRowSelection,
    enableExpanding,
    ...(enableExpanding ? { getRowCanExpand: () => true } : {}),
  });

  // Display row count: use filtered count for client-side filtering
  const displayRowCount = !manualFiltering ? table.getFilteredRowModel().rows.length : rowCount;

  // Stable refs for callbacks to avoid infinite loops
  const onFilterChangeRef = useRef(onFilterChange);
  onFilterChangeRef.current = onFilterChange;
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  const persistenceRef = useRef(persistence);
  persistenceRef.current = persistence;

  // Track mount to skip initial effect fires
  const isMounted = useRef(false);
  useEffect(() => {
    isMounted.current = true;
  }, []);

  // Sync sorting changes to persistence
  useEffect(() => {
    if (sorting.length > 0) {
      const sort = sorting[0];
      if (sort) {
        persistenceRef.current.setFilters({
          sortBy: sort.id,
          sortOrder: sort.desc ? 'desc' : 'asc',
        });
      }
    }
  }, [sorting]); // Only sync sorting changes to persistence

  // Sync column visibility to persistence (skip initial)
  useEffect(() => {
    if (isMounted.current) {
      persistenceRef.current.setColumnVisibility(columnVisibility);
    }
  }, [columnVisibility]); // Only sync column visibility changes

  // Sync column sizing to persistence (skip initial)
  useEffect(() => {
    if (isMounted.current && Object.keys(columnSizing).length > 0) {
      Object.entries(columnSizing).forEach(([colId, width]) => {
        persistenceRef.current.setColumnWidth(colId, width);
      });
    }
  }, [columnSizing]); // Only sync column sizing changes

  // Notify filter changes — use individual primitive deps to avoid object reference loops
  useEffect(() => {
    onFilterChangeRef.current?.({
      page: persistence.filters.page,
      pageSize: persistence.filters.pageSize,
      sortBy: persistence.filters.sortBy,
      sortOrder: persistence.filters.sortOrder,
      search,
    });
  }, [
    // Notify on individual filter primitive changes
    persistence.filters.page,
    persistence.filters.pageSize,
    persistence.filters.sortBy,
    persistence.filters.sortOrder,
    search,
  ]);

  // Track previous search value to only reset page when search ACTUALLY changes
  const prevSearchRef = useRef('');
  const handleSearchChange = useCallback((value: string) => {
    if (value !== prevSearchRef.current) {
      prevSearchRef.current = value;
      setSearch(value);
      persistenceRef.current.setFilters({ page: 0 });
    }
  }, []);

  // Auto-reset page if current page exceeds max
  useEffect(() => {
    if (total !== undefined && total > 0) {
      const maxPage = Math.ceil(total / persistence.filters.pageSize) - 1;
      if (persistence.filters.page > maxPage) {
        persistenceRef.current.setFilters({ page: 0 });
      }
    }
  }, [total, persistence.filters.pageSize]); // Auto-reset page when total/pageSize changes

  // Notify selection changes
  useEffect(() => {
    if (enableRowSelection && onSelectionChangeRef.current) {
      const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original);
      onSelectionChangeRef.current(selectedRows);
    }
  }, [rowSelection]); // Notify on row selection changes

  return (
    <Paper
      {...(paperVariant === 'outlined' ? { variant: 'outlined' as const } : {})}
      {...(sx !== undefined ? { sx } : {})}
    >
      {/* Toolbar */}
      <DataTableToolbar
        searchable={searchable}
        searchValue={search}
        onSearchChange={handleSearchChange}
        filterable={filterable}
        columnFilterable={columnFilterable}
        {...(renderFilterArea !== undefined ? { renderFilterArea } : {})}
        {...(renderColumnFilter !== undefined ? { renderColumnFilter } : {})}
        {...(renderToolbarActions !== undefined ? { renderActions: renderToolbarActions } : {})}
        {...(texts !== undefined ? { texts } : {})}
      />

      {/* Loading indicator */}
      {loading && <LinearProgress />}

      {/* Table */}
      <TableContainer sx={{ color: 'var(--mui-palette-text-primary)' }}>
        <Table size={dense ? 'small' : 'medium'} stickyHeader={stickyHeader} sx={{ minWidth: 650 }}>
          <TableHead>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableCell
                    key={header.id}
                    sx={{
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      fontSize: '0.8125rem',
                      letterSpacing: '0.2px',
                      whiteSpace: 'nowrap',
                      color: 'var(--mui-palette-text-secondary)',
                      borderBottomColor: 'var(--mui-palette-divider)',
                      ...(header.column.getCanResize()
                        ? {
                            width: header.getSize(),
                            position: 'relative' as const,
                          }
                        : {}),
                    }}
                  >
                    {header.isPlaceholder ? null : (
                      <DataTableColumnHeader
                        header={header}
                        title={
                          typeof header.column.columnDef.header === 'string'
                            ? header.column.columnDef.header
                            : header.column.id
                        }
                      />
                    )}
                    {/* Resize handle */}
                    {header.column.getCanResize() && (
                      <Box
                        onMouseDown={header.getResizeHandler()}
                        onTouchStart={header.getResizeHandler()}
                        sx={{
                          position: 'absolute',
                          right: 0,
                          top: 0,
                          height: '100%',
                          width: 4,
                          cursor: 'col-resize',
                          '&:hover': {
                            backgroundColor: 'var(--mui-palette-primary-main)',
                          },
                          ...(header.column.getIsResizing()
                            ? { backgroundColor: 'var(--mui-palette-primary-main)' }
                            : {}),
                        }}
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {table.getRowModel().rows.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  sx={{
                    textAlign: 'center',
                    py: 6,
                    color: 'var(--mui-palette-text-primary)',
                    borderBottomColor: 'var(--mui-palette-divider)',
                  }}
                >
                  <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
                    {texts?.noResults ?? 'No results found'}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <React.Fragment key={row.id}>
                  <TableRow
                    hover={hover}
                    selected={row.getIsSelected()}
                    onClick={() => onRowClick?.(row.original)}
                    sx={{
                      ...(onRowClick ? { cursor: 'pointer' } : {}),
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        sx={{
                          color: 'var(--mui-palette-text-primary)',
                          borderBottomColor: 'var(--mui-palette-divider)',
                          ...(cell.column.getCanResize() ? { width: cell.column.getSize() } : {}),
                        }}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                  {/* Expanded row */}
                  {enableExpanding && row.getIsExpanded() && renderExpandedRow && (
                    <TableRow>
                      <TableCell
                        colSpan={row.getVisibleCells().length}
                        sx={{
                          py: 0,
                          backgroundColor: 'var(--mui-palette-action-hover)',
                          color: 'var(--mui-palette-text-primary)',
                          borderBottomColor: 'var(--mui-palette-divider)',
                        }}
                      >
                        <Collapse in={row.getIsExpanded()} timeout="auto" unmountOnExit>
                          <Box sx={{ py: 2, px: 3 }}>{renderExpandedRow(row.original)}</Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      <TablePaginationComponent
        totalRows={displayRowCount}
        pageSize={persistence.filters.pageSize}
        pageIndex={persistence.filters.page}
        onPageChange={(pageIndex) => persistence.setFilters({ page: pageIndex })}
        pageSizeOptions={pageSizeOptions}
        onPageSizeChange={(newPageSize) =>
          persistence.setFilters({ pageSize: newPageSize, page: 0 })
        }
        {...(texts?.totalRows !== undefined
          ? { totalText: (total_: number) => texts.totalRows!.replace('{count}', String(total_)) }
          : {})}
      />
    </Paper>
  );
}
