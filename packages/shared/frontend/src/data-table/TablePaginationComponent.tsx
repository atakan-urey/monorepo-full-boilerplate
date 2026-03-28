import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Pagination from '@mui/material/Pagination';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

export interface TablePaginationComponentProps {
  /** Total number of rows in the data set */
  totalRows: number;
  /** Number of rows per page */
  pageSize: number;
  /** Current zero-based page index */
  pageIndex: number;
  /** Callback when page changes (receives zero-based page index) */
  onPageChange: (pageIndex: number) => void;
  /** Page size options for dropdown. If provided, shows page size selector */
  pageSizeOptions?: number[];
  /** Callback when page size changes */
  onPageSizeChange?: (pageSize: number) => void;
  /** Custom total text builder. Receives total count */
  totalText?: (total: number) => string;
  /** Custom "showing X to Y of Z" text builder (backward compat) */
  showingText?: (from: number, to: number, total: number) => string;
  /** Additional sx for the root container */
  sx?: SxProps<Theme>;
}

function defaultShowingText(from: number, to: number, total: number): string {
  return `Showing ${from} to ${to} of ${total} entries`;
}

/**
 * Generic table pagination component using MUI Pagination.
 * Three-column layout: [Page Size Selector] [Pagination] [Total Text]
 * NOT tied to TanStack Table - accepts generic props for any table implementation.
 */
export function TablePaginationComponent({
  totalRows,
  pageSize,
  pageIndex,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  totalText,
  showingText,
  sx,
}: TablePaginationComponentProps) {
  const totalPages = Math.ceil(totalRows / pageSize);
  const from = totalRows === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, totalRows);

  // Build the right-side text
  const rightText = totalText
    ? totalText(totalRows)
    : showingText
      ? showingText(from, to, totalRows)
      : defaultShowingText(from, to, totalRows);

  return (
    <Box
      sx={[
        {
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          px: 3,
          py: 1.5,
          borderTop: 1,
          borderColor: 'var(--mui-palette-divider)',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {/* Left: Page size selector */}
      {pageSizeOptions && onPageSizeChange ? (
        <FormControl size="small" variant="outlined">
          <Select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
            }}
            size="small"
            sx={{
              minWidth: 70,
              color: 'var(--mui-palette-text-primary)',
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor:
                  'var(--mui-palette-customColors-inputBorder, var(--mui-palette-divider))',
              },
            }}
          >
            {pageSizeOptions.map((size) => (
              <MenuItem key={size} value={size}>
                {size}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      ) : (
        <Box />
      )}

      {/* Center: Pagination */}
      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <Pagination
          shape="rounded"
          color="primary"
          variant="outlined"
          count={totalPages}
          page={pageIndex + 1}
          onChange={(_, page) => {
            onPageChange(page - 1);
          }}
          showFirstButton
          showLastButton
          siblingCount={2}
          sx={{
            '& .MuiPaginationItem-root': {
              color: 'var(--mui-palette-text-primary)',
              borderColor:
                'var(--mui-palette-customColors-inputBorder, var(--mui-palette-divider))',
            },
            '& .MuiPaginationItem-root.Mui-selected': {
              color: 'var(--mui-palette-primary-contrastText)',
              backgroundColor: 'var(--mui-palette-primary-main)',
              borderColor: 'var(--mui-palette-primary-main)',
            },
            '& .MuiPaginationItem-root.Mui-disabled': {
              color: 'var(--mui-palette-text-disabled)',
              borderColor: 'var(--mui-palette-divider)',
            },
          }}
        />
      </Box>

      {/* Right: Total text */}
      <Typography
        variant="body2"
        sx={{ color: 'var(--mui-palette-text-disabled)', whiteSpace: 'nowrap' }}
      >
        {rightText}
      </Typography>
    </Box>
  );
}
