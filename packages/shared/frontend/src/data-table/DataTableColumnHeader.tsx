'use client';

import Box from '@mui/material/Box';
import type { SxProps, Theme } from '@mui/material/styles';
import type { Header } from '@tanstack/react-table';

// Sort icons as inline SVGs
const SortAscIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 14l5-5 5 5H7z" />
  </svg>
);

const SortDescIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
    <path d="M7 10l5 5 5-5H7z" />
  </svg>
);

const SortNoneIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" opacity="0.3">
    <path d="M7 10l5-5 5 5H7zM7 14l5 5 5-5H7z" />
  </svg>
);

export interface DataTableColumnHeaderProps<TData, TValue> {
  /** TanStack Table header instance */
  header: Header<TData, TValue>;
  /** Display title for the column */
  title: string;
  /** Additional sx styles */
  sx?: SxProps<Theme>;
}

export function DataTableColumnHeader<TData, TValue>({
  header,
  title,
  sx,
}: DataTableColumnHeaderProps<TData, TValue>) {
  const canSort = header.column.getCanSort();
  const sorted = header.column.getIsSorted();

  if (!canSort) {
    return <Box {...(sx !== undefined ? { sx } : {})}>{title}</Box>;
  }

  return (
    <Box
      onClick={header.column.getToggleSortingHandler()}
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          gap: 0.5,
          cursor: 'pointer',
          userSelect: 'none',
          '&:hover': { color: 'var(--mui-palette-text-primary)' },
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {title}
      {sorted === 'asc' ? <SortAscIcon /> : sorted === 'desc' ? <SortDescIcon /> : <SortNoneIcon />}
    </Box>
  );
}
