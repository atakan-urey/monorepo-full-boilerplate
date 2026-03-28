import type { ComponentType } from 'react';

import { styled } from '@mui/material/styles';

type StyledTableComponent = ComponentType<
  React.DetailedHTMLProps<React.TableHTMLAttributes<HTMLTableElement>, HTMLTableElement> & {
    className?: string;
  }
>;

type StyledDivComponent = ComponentType<
  React.DetailedHTMLProps<React.HTMLAttributes<HTMLDivElement>, HTMLDivElement> & {
    className?: string;
  }
>;

/**
 * Styled table component that replicates the dashboard table styling.
 * Converts CSS module styles to MUI styled-components approach.
 *
 * Usage:
 * ```tsx
 * <StyledTable>
 *   <thead>
 *     <tr><th>Name</th><th>Age</th></tr>
 *   </thead>
 *   <tbody>
 *     <tr><td>John</td><td>30</td></tr>
 *   </tbody>
 * </StyledTable>
 * ```
 */
export const StyledTable: StyledTableComponent = styled('table')(({ theme }) => ({
  inlineSize: '100%',
  borderCollapse: 'collapse',
  fontSize: '0.8125rem',
  whiteSpace: 'nowrap',

  '[align="right"] > *': {
    textAlign: 'end',
  },
  '[align="center"] > *': {
    textAlign: 'center',
  },

  '& thead': {
    textTransform: 'uppercase',
    color: theme.palette.text.primary,
    borderBlockStart: `1px solid ${theme.palette.divider}`,

    '& th': {
      fontWeight: 500,
      fontSize: '0.8125rem',
      letterSpacing: '0.2px',
      lineHeight: 1.8462,
      textAlign: 'start' as const,
      blockSize: 56,

      '&:not(:first-of-type):not(:last-of-type)': {
        paddingBlock: '0.5rem',
        paddingInline: '1rem',
      },
      '&:first-of-type': {
        '&:not(:has(input[type="checkbox"]))': {
          paddingBlock: '0.5rem',
          paddingInline: '1.5rem 1rem',
        },
        '&:has(input[type="checkbox"])': {
          paddingInlineStart: '0.9375rem',
        },
      },
      '&:last-of-type': {
        paddingBlock: '0.5rem',
        paddingInline: '1rem 1.5rem',
      },
    },
  },

  '& tbody': {
    color: theme.palette.text.secondary,

    '& th, & td': {
      fontSize: '0.9375rem',
      lineHeight: 1.4667,
      blockSize: 50,

      '&:not(:first-of-type):not(:last-of-type)': {
        paddingBlock: '0.5rem',
        paddingInline: '1rem',
      },
      '&:first-of-type': {
        '&:not(:has(input[type="checkbox"]))': {
          paddingBlock: '0.5rem',
          paddingInline: '1.5rem 1rem',
        },
        '&:has(input[type="checkbox"])': {
          inlineSize: 51,
          paddingInlineStart: '0.9375rem',
        },
      },
      '&:last-of-type': {
        paddingBlock: '0.5rem',
        paddingInline: '1rem 1.5rem',
      },
    },

    '& tr:not(:last-child)': {
      borderBlockEnd: `1px solid ${theme.palette.divider}`,
    },
    '& tr': {
      borderBlockStart: `1px solid ${theme.palette.divider}`,
    },
  },
})) as StyledTableComponent;

/**
 * Styled wrapper for table cells that contain an editable input.
 */
export const StyledCellWithInput: StyledDivComponent = styled('div')(({ theme }) => ({
  '& input': {
    inlineSize: '100%',
    backgroundColor: 'transparent',
    fontSize: 'inherit',
    color: 'inherit',
    borderRadius: theme.shape.borderRadius,
    paddingBlock: 6,
    paddingInline: 10,
    marginInline: -10,
    border: 'none',
    outline: 'none',

    '&:focus-visible': {
      outline: `1px solid ${theme.palette.primary.main}`,
    },
  },
})) as StyledDivComponent;
