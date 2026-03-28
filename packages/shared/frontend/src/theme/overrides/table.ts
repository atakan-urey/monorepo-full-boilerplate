// MUI Imports
import type { Theme } from '@mui/material/styles';

const table: Theme['components'] = {
  MuiTableContainer: {
    styleOverrides: {
      root: {
        color: 'var(--mui-palette-text-primary)',
      },
    },
  },
  MuiTableCell: {
    styleOverrides: {
      root: {
        color: 'var(--mui-palette-text-primary)',
        borderBottomColor: 'var(--mui-palette-TableCell-border, var(--mui-palette-divider))',
      },
      head: {
        fontWeight: 600,
        color: 'var(--mui-palette-text-secondary)',
        backgroundColor: 'var(--mui-palette-customColors-tableHeaderBg, inherit)',
      },
      stickyHeader: {
        backgroundColor:
          'var(--mui-palette-customColors-tableHeaderBg, var(--mui-palette-background-paper))',
      },
    },
  },
  MuiTableRow: {
    styleOverrides: {
      root: {
        '&.Mui-selected': {
          backgroundColor: 'var(--mui-palette-primary-lightOpacity)',
          '&:hover': {
            backgroundColor: 'var(--mui-palette-primary-mainOpacity)',
          },
        },
      },
    },
  },
  MuiTableSortLabel: {
    styleOverrides: {
      root: {
        color: 'var(--mui-palette-text-secondary)',
        '&.Mui-active': {
          color: 'var(--mui-palette-text-primary)',
        },
      },
    },
  },
};

export default table;
