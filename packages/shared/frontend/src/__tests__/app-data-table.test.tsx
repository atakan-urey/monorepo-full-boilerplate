import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import type { ColumnDef } from '@tanstack/react-table';

import { AppDataTable } from '../data-table/AppDataTable';
import { useTablePersistence } from '../data-table/useTablePersistence';
import { renderHook, act as hookAct } from '@testing-library/react';

const theme = createTheme();

function MuiWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

// Test data
interface TestRow {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

const testData: TestRow[] = [
  { id: 1, name: 'Alice', email: 'alice@test.com', createdAt: '2024-01-01' },
  { id: 2, name: 'Bob', email: 'bob@test.com', createdAt: '2024-01-02' },
  { id: 3, name: 'Charlie', email: 'charlie@test.com', createdAt: '2024-01-03' },
  { id: 4, name: 'Diana', email: 'diana@test.com', createdAt: '2024-01-04' },
  { id: 5, name: 'Eve', email: 'eve@test.com', createdAt: '2024-01-05' },
];

const testColumns: ColumnDef<TestRow, unknown>[] = [
  { accessorKey: 'id', header: 'ID' },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'email', header: 'Email' },
];

// ============================================
// useTablePersistence hook tests
// ============================================

describe('useTablePersistence', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with default filters', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    expect(result.current.filters).toEqual({
      page: 0,
      pageSize: 10,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  });

  it('should initialize with custom default filters', () => {
    const { result } = renderHook(() =>
      useTablePersistence('test-table', {
        defaultFilters: { pageSize: 25, sortBy: 'name', sortOrder: 'asc' },
      }),
    );

    expect(result.current.filters.pageSize).toBe(25);
    expect(result.current.filters.sortBy).toBe('name');
    expect(result.current.filters.sortOrder).toBe('asc');
  });

  it('should update filters partially', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    hookAct(() => {
      result.current.setFilters({ page: 2 });
    });

    expect(result.current.filters.page).toBe(2);
    expect(result.current.filters.pageSize).toBe(10); // unchanged
  });

  it('should reset filters to defaults', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    hookAct(() => {
      result.current.setFilters({ page: 5, pageSize: 50 });
    });

    expect(result.current.filters.page).toBe(5);

    hookAct(() => {
      result.current.resetFilters();
    });

    expect(result.current.filters.page).toBe(0);
    expect(result.current.filters.pageSize).toBe(10);
  });

  it('should manage column visibility', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    expect(result.current.columnVisibility).toEqual({});

    hookAct(() => {
      result.current.setColumnVisibility({ name: false, email: true });
    });

    expect(result.current.columnVisibility).toEqual({ name: false, email: true });
  });

  it('should toggle a column', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    // First toggle: visible (default true) → hidden (false)
    hookAct(() => {
      result.current.toggleColumn('name');
    });

    expect(result.current.columnVisibility['name']).toBe(false);

    // Second toggle: hidden → visible
    hookAct(() => {
      result.current.toggleColumn('name');
    });

    expect(result.current.columnVisibility['name']).toBe(true);
  });

  it('should manage column widths', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    hookAct(() => {
      result.current.setColumnWidth('name', 200);
    });

    expect(result.current.columnWidths['name']).toBe(200);
  });

  it('should manage custom queries', () => {
    const { result } = renderHook(() => useTablePersistence('test-table'));

    hookAct(() => {
      result.current.setCustomQuery('status', 'active');
    });

    expect(result.current.getCustomQuery<string>('status')).toBe('active');
    expect(result.current.getCustomQuery<string>('nonexistent')).toBeUndefined();
  });

  it('should persist state to localStorage', () => {
    const { result } = renderHook(() => useTablePersistence('persist-test'));

    hookAct(() => {
      result.current.setFilters({ page: 3 });
    });

    const stored = JSON.parse(localStorage.getItem('table-state-persist-test') ?? '{}');
    expect(stored.filters.page).toBe(3);
  });

  it('should clear all state', () => {
    const { result } = renderHook(() => useTablePersistence('clear-test'));

    hookAct(() => {
      result.current.setFilters({ page: 5 });
      result.current.setColumnVisibility({ name: false });
    });

    hookAct(() => {
      result.current.clearAll();
    });

    // After clear, state resets to defaults
    expect(result.current.filters.page).toBe(0);
    expect(result.current.columnVisibility).toEqual({});
  });
});

// ============================================
// AppDataTable component tests
// ============================================

describe('AppDataTable', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it('should render table with data and columns', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="basic-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          manualPagination={false}
          manualSorting={false}
          manualFiltering={false}
        />
      </MuiWrapper>,
    );

    // Check column headers
    expect(screen.getByText('ID')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Email')).toBeInTheDocument();

    // Check data rows
    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();
    expect(screen.getByText('charlie@test.com')).toBeInTheDocument();
  });

  it('should show empty state when data is empty', () => {
    render(
      <MuiWrapper>
        <AppDataTable tableId="empty-test" data={[]} columns={testColumns} total={0} />
      </MuiWrapper>,
    );

    expect(screen.getByText('No results found')).toBeInTheDocument();
  });

  it('should show custom empty state text', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="custom-empty-test"
          data={[]}
          columns={testColumns}
          total={0}
          texts={{ noResults: 'Kayit bulunamadi' }}
        />
      </MuiWrapper>,
    );

    expect(screen.getByText('Kayit bulunamadi')).toBeInTheDocument();
  });

  it('should show loading indicator', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="loading-test"
          data={[]}
          columns={testColumns}
          total={0}
          loading={true}
        />
      </MuiWrapper>,
    );

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });

  it('should not show loading indicator when not loading', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="no-loading-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          loading={false}
        />
      </MuiWrapper>,
    );

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('should render search input when searchable', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="search-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          searchable={true}
        />
      </MuiWrapper>,
    );

    expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument();
  });

  it('should hide search input when searchable is false', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="no-search-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          searchable={false}
        />
      </MuiWrapper>,
    );

    expect(screen.queryByPlaceholderText('Search...')).not.toBeInTheDocument();
  });

  it('should call onFilterChange when filters change', () => {
    const onFilterChange = vi.fn();

    render(
      <MuiWrapper>
        <AppDataTable
          tableId="filter-change-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          onFilterChange={onFilterChange}
          searchable={true}
        />
      </MuiWrapper>,
    );

    // Initial render should trigger onFilterChange
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // onFilterChange should have been called with default filters
    expect(onFilterChange).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 0,
        pageSize: 10,
        search: '',
      }),
    );
  });

  it('should call onRowClick when a row is clicked', async () => {
    vi.useRealTimers(); // userEvent doesn't work well with fake timers
    const user = userEvent.setup();
    const onRowClick = vi.fn();

    render(
      <MuiWrapper>
        <AppDataTable
          tableId="row-click-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          onRowClick={onRowClick}
          manualPagination={false}
          searchable={false}
        />
      </MuiWrapper>,
    );

    // Click on "Alice" row
    await user.click(screen.getByText('Alice'));

    expect(onRowClick).toHaveBeenCalledWith(testData[0]);
  });

  it('should render page size options', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="pagesize-test"
          data={testData}
          columns={testColumns}
          total={100}
          pageSizeOptions={[5, 10, 20]}
        />
      </MuiWrapper>,
    );

    // Page size selector renders as a Select dropdown (no label text)
    // Verify the select combobox displays the default page size value
    const select = screen.getByRole('combobox');
    expect(select).toBeInTheDocument();
    expect(select).toHaveTextContent('10');
  });

  it('should render with custom texts', () => {
    render(
      <MuiWrapper>
        <AppDataTable
          tableId="i18n-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          texts={{
            search: 'Ara...',
          }}
        />
      </MuiWrapper>,
    );

    // Custom search placeholder text
    expect(screen.getByPlaceholderText('Ara...')).toBeInTheDocument();
  });

  it('should use outlined paper variant when specified', () => {
    const { container } = render(
      <MuiWrapper>
        <AppDataTable
          tableId="outlined-test"
          data={testData}
          columns={testColumns}
          total={testData.length}
          paperVariant="outlined"
        />
      </MuiWrapper>,
    );

    const paper = container.querySelector('.MuiPaper-outlined');
    expect(paper).toBeInTheDocument();
  });
});
