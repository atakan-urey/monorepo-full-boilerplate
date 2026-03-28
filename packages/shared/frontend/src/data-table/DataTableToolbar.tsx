'use client';

import { useState } from 'react';
import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import type { SxProps, Theme } from '@mui/material/styles';
import type { AppDataTableTexts } from '@boilerplate/types';

import { DebouncedInput } from './DebouncedInput';

// Simple inline SVG icons (no icon library dependency)
const SearchIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const FilterIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

const ColumnsIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" />
    <line x1="9" y1="3" x2="9" y2="21" />
    <line x1="15" y1="3" x2="15" y2="21" />
  </svg>
);

export interface DataTableToolbarProps {
  /** Enable search input. Default: true */
  searchable?: boolean;
  /** Current search value */
  searchValue?: string;
  /** Callback when search value changes */
  onSearchChange?: (value: string) => void;
  /** Search input debounce delay in ms. Default: 300 */
  searchDebounce?: number;
  /** Enable filter toggle button. Default: false */
  filterable?: boolean;
  /** Controlled filter open state */
  filterOpen?: boolean;
  /** Callback when filter toggle is clicked */
  onFilterToggle?: () => void;
  /** Enable column filter toggle button. Default: false */
  columnFilterable?: boolean;
  /** Controlled column filter open state */
  columnFilterOpen?: boolean;
  /** Callback when column filter toggle is clicked */
  onColumnFilterToggle?: () => void;
  /** Render custom filter area content */
  renderFilterArea?: () => ReactNode;
  /** Render custom column filter content */
  renderColumnFilter?: () => ReactNode;
  /** Render custom toolbar action buttons */
  renderActions?: () => ReactNode;
  /** i18n text overrides */
  texts?: Pick<AppDataTableTexts, 'search' | 'filters' | 'columns' | 'clearFilters'>;
  /** Root container sx */
  sx?: SxProps<Theme>;
}

export function DataTableToolbar({
  searchable = true,
  searchValue = '',
  onSearchChange,
  searchDebounce = 300,
  filterable = false,
  filterOpen: filterOpenProp,
  onFilterToggle: onFilterToggleProp,
  columnFilterable = false,
  columnFilterOpen: columnFilterOpenProp,
  onColumnFilterToggle: onColumnFilterToggleProp,
  renderFilterArea,
  renderColumnFilter,
  renderActions,
  texts,
  sx,
}: DataTableToolbarProps) {
  // Internal open state if not controlled
  const [internalFilterOpen, setInternalFilterOpen] = useState(false);
  const [internalColumnFilterOpen, setInternalColumnFilterOpen] = useState(false);

  const filterOpen = filterOpenProp ?? internalFilterOpen;
  const columnFilterOpen = columnFilterOpenProp ?? internalColumnFilterOpen;

  const handleFilterToggle = () => {
    if (onFilterToggleProp) {
      onFilterToggleProp();
    } else {
      setInternalFilterOpen((prev) => !prev);
    }
  };

  const handleColumnFilterToggle = () => {
    if (onColumnFilterToggleProp) {
      onColumnFilterToggleProp();
    } else {
      setInternalColumnFilterOpen((prev) => !prev);
    }
  };

  return (
    <Box {...(sx !== undefined ? { sx } : {})}>
      {/* Top row: Search + Actions + Toggle buttons */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          px: 3,
          py: 2,
          flexWrap: 'wrap',
        }}
      >
        {/* Search */}
        {searchable && (
          <DebouncedInput
            value={searchValue}
            onChange={(val) => onSearchChange?.(String(val))}
            debounce={searchDebounce}
            placeholder={texts?.search ?? 'Search...'}
            size="small"
            slotProps={{
              input: {
                startAdornment: (
                  <Box sx={{ display: 'flex', mr: 1, color: 'var(--mui-palette-text-disabled)' }}>
                    <SearchIcon />
                  </Box>
                ),
              },
            }}
            sx={{ maxWidth: 300 }}
          />
        )}

        <Box sx={{ flex: 1 }} />

        {/* Action buttons */}
        {renderActions?.()}

        {/* Toggle buttons */}
        {filterable && (
          <Tooltip title={texts?.filters ?? 'Filters'}>
            <IconButton
              onClick={handleFilterToggle}
              color={filterOpen ? 'primary' : 'default'}
              size="small"
              aria-label={texts?.filters ?? 'Filters'}
              aria-expanded={filterOpen}
            >
              <FilterIcon />
            </IconButton>
          </Tooltip>
        )}

        {columnFilterable && (
          <Tooltip title={texts?.columns ?? 'Columns'}>
            <IconButton
              onClick={handleColumnFilterToggle}
              color={columnFilterOpen ? 'primary' : 'default'}
              size="small"
              aria-label={texts?.columns ?? 'Columns'}
              aria-expanded={columnFilterOpen}
            >
              <ColumnsIcon />
            </IconButton>
          </Tooltip>
        )}
      </Box>

      {/* Filter area (collapsible) */}
      {filterable && renderFilterArea && (
        <Collapse in={filterOpen}>
          <Divider />
          <Box sx={{ px: 3, py: 2 }}>{renderFilterArea()}</Box>
        </Collapse>
      )}

      {/* Column filter area (collapsible) */}
      {columnFilterable && renderColumnFilter && (
        <Collapse in={columnFilterOpen}>
          <Divider />
          <Box sx={{ px: 3, py: 2 }}>{renderColumnFilter()}</Box>
        </Collapse>
      )}
    </Box>
  );
}
