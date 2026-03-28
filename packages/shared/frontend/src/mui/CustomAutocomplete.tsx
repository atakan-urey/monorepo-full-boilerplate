'use client';

import { forwardRef } from 'react';
import type { ElementType } from 'react';

import Paper from '@mui/material/Paper';
import MuiAutocomplete from '@mui/material/Autocomplete';
import type { AutocompleteProps } from '@mui/material/Autocomplete';

export const CustomAutocomplete = forwardRef(
  <
    T,
    Multiple extends boolean | undefined,
    DisableClearable extends boolean | undefined,
    FreeSolo extends boolean | undefined,
    ChipComponent extends ElementType,
  >(
    props: AutocompleteProps<T, Multiple, DisableClearable, FreeSolo, ChipComponent>,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ref: any,
  ) => {
    return (
      <MuiAutocomplete
        {...props}
        ref={ref}
        slots={{
          paper: (paperProps) => <Paper {...paperProps} />,
          ...props.slots,
        }}
      />
    );
  },
) as typeof MuiAutocomplete;
