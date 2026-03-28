import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, createTheme } from '@mui/material/styles';

import { DebouncedInput } from '../data-table/DebouncedInput';
import { TablePaginationComponent } from '../data-table/TablePaginationComponent';

const theme = createTheme();

function MuiWrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

// ============================================
// DebouncedInput tests
// ============================================

describe('DebouncedInput', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should render with initial value', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="hello" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    const input = screen.getByLabelText('Search') as HTMLInputElement;
    expect(input.value).toBe('hello');
  });

  it('should update displayed value immediately on typing', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    const input = screen.getByLabelText('Search') as HTMLInputElement;

    // Simulate typing by firing a change event
    fireEvent.change(input, { target: { value: 'abc' } });

    // Input value should update immediately without waiting for debounce
    expect(input.value).toBe('abc');
  });

  it('should NOT call onChange immediately when typing', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    // Clear initial debounce effect (fires onChange for initial value "")
    act(() => {
      vi.advanceTimersByTime(500);
    });
    onChange.mockClear();

    const input = screen.getByLabelText('Search') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'x' } });

    // Right after typing, before debounce time passes, onChange should not have fired
    expect(onChange).not.toHaveBeenCalled();

    // Even after 499ms, still should not have fired
    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('should call onChange after debounce delay', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    // Clear initial debounce effect
    act(() => {
      vi.advanceTimersByTime(500);
    });
    onChange.mockClear();

    const input = screen.getByLabelText('Search') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'test' } });

    // Advance past the debounce delay
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // onChange should have been called with the typed value
    expect(onChange).toHaveBeenCalledWith('test');
  });

  it('should respect custom debounce prop', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="" onChange={onChange} label="Search" debounce={200} />
      </MuiWrapper>,
    );

    // Clear initial debounce effect (with custom 200ms)
    act(() => {
      vi.advanceTimersByTime(200);
    });
    onChange.mockClear();

    const input = screen.getByLabelText('Search') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'hi' } });

    // At 199ms, should NOT have fired
    act(() => {
      vi.advanceTimersByTime(199);
    });
    expect(onChange).not.toHaveBeenCalled();

    // At 200ms total, should have fired
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onChange).toHaveBeenCalledWith('hi');
  });

  it('should debounce multiple rapid changes and only fire once', () => {
    const onChange = vi.fn();

    render(
      <MuiWrapper>
        <DebouncedInput value="" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    // Clear initial debounce effect
    act(() => {
      vi.advanceTimersByTime(500);
    });
    onChange.mockClear();

    const input = screen.getByLabelText('Search') as HTMLInputElement;

    // Simulate rapid typing: each keystroke resets the debounce timer
    fireEvent.change(input, { target: { value: 't' } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: 'te' } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: 'tes' } });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    fireEvent.change(input, { target: { value: 'test' } });

    // onChange should NOT have been called during rapid typing
    expect(onChange).not.toHaveBeenCalled();

    // After the full debounce delay from the last change
    act(() => {
      vi.advanceTimersByTime(500);
    });

    // Should only fire once with the final value
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('test');
  });

  it('should sync when external value prop changes', () => {
    const onChange = vi.fn();

    const { rerender } = render(
      <MuiWrapper>
        <DebouncedInput value="initial" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    const input = screen.getByLabelText('Search') as HTMLInputElement;
    expect(input.value).toBe('initial');

    // Re-render with new external value
    rerender(
      <MuiWrapper>
        <DebouncedInput value="updated" onChange={onChange} label="Search" />
      </MuiWrapper>,
    );

    expect(input.value).toBe('updated');
  });
});

// ============================================
// TablePaginationComponent tests
// ============================================

describe('TablePaginationComponent', () => {
  it('should render correct showing text for first page', () => {
    const onPageChange = vi.fn();

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={100}
          pageSize={10}
          pageIndex={0}
          onPageChange={onPageChange}
        />
      </MuiWrapper>,
    );

    expect(screen.getByText('Showing 1 to 10 of 100 entries')).toBeInTheDocument();
  });

  it('should render correct showing text for middle page', () => {
    const onPageChange = vi.fn();

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={100}
          pageSize={10}
          pageIndex={2}
          onPageChange={onPageChange}
        />
      </MuiWrapper>,
    );

    // Page index 2 (zero-based) = page 3: items 21-30
    expect(screen.getByText('Showing 21 to 30 of 100 entries')).toBeInTheDocument();
  });

  it('should render correct showing text for last page with partial rows', () => {
    const onPageChange = vi.fn();

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={95}
          pageSize={10}
          pageIndex={9}
          onPageChange={onPageChange}
        />
      </MuiWrapper>,
    );

    // Page index 9 (last page): items 91-95
    expect(screen.getByText('Showing 91 to 95 of 95 entries')).toBeInTheDocument();
  });

  it('should show "Showing 0 to 0 of 0 entries" when totalRows is 0', () => {
    const onPageChange = vi.fn();

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={0}
          pageSize={10}
          pageIndex={0}
          onPageChange={onPageChange}
        />
      </MuiWrapper>,
    );

    expect(screen.getByText('Showing 0 to 0 of 0 entries')).toBeInTheDocument();
  });

  it('should call onPageChange with zero-based index when pagination is clicked', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={100}
          pageSize={10}
          pageIndex={0}
          onPageChange={onPageChange}
        />
      </MuiWrapper>,
    );

    // MUI Pagination renders buttons with aria-label "Go to page X"
    const page3Button = screen.getByRole('button', { name: 'Go to page 3' });
    await user.click(page3Button);

    // onPageChange should receive zero-based index: page 3 (1-based) -> 2 (0-based)
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('should use custom showingText function', () => {
    const onPageChange = vi.fn();
    const customShowingText = (from: number, to: number, total: number) =>
      `${from}-${to} / ${total}`;

    render(
      <MuiWrapper>
        <TablePaginationComponent
          totalRows={50}
          pageSize={10}
          pageIndex={1}
          onPageChange={onPageChange}
          showingText={customShowingText}
        />
      </MuiWrapper>,
    );

    // Page index 1: items 11-20
    expect(screen.getByText('11-20 / 50')).toBeInTheDocument();
  });
});
