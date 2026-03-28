'use client';

import { useState, useEffect, useRef } from 'react';

import TextField from '@mui/material/TextField';
import type { TextFieldProps } from '@mui/material/TextField';

export type DebouncedInputProps = Omit<TextFieldProps, 'onChange' | 'value'> & {
  /** Current value */
  value: string | number;
  /** Callback with debounced value */
  onChange: (value: string | number) => void;
  /** Debounce delay in milliseconds */
  debounce?: number;
};

/**
 * MUI TextField with built-in debounce.
 * Useful for search inputs, filters, and any text field where you want to
 * delay the onChange callback until the user stops typing.
 */
export function DebouncedInput({
  value: initialValue,
  onChange,
  debounce = 500,
  ...rest
}: DebouncedInputProps) {
  const [value, setValue] = useState<string | number>(initialValue);

  // Stable ref for onChange to avoid resetting the debounce timer on every render
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Track the last value we emitted so we can skip no-op calls
  const lastEmittedRef = useRef<string | number>(initialValue);

  // Sync internal state when external value changes
  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  // Debounce the onChange callback — depends only on `value` and `debounce`,
  // NOT on onChange (which may change reference every render).
  useEffect(() => {
    if (value === lastEmittedRef.current) return; // Don't emit if value unchanged
    const handler = setTimeout(() => {
      lastEmittedRef.current = value;
      onChangeRef.current(value);
    }, debounce);

    return () => {
      clearTimeout(handler);
    };
  }, [value, debounce]);

  // Merge dark mode CSS variable colors with any external sx
  const { sx: externalSx, ...textFieldProps } = rest;
  const darkModeSx = {
    '& .MuiInputBase-root': { color: 'var(--mui-palette-text-primary)' },
    '& .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--mui-palette-customColors-inputBorder, var(--mui-palette-divider))',
    },
    '& .MuiInputBase-root:hover .MuiOutlinedInput-notchedOutline': {
      borderColor: 'var(--mui-palette-action-active, var(--mui-palette-text-secondary))',
    },
  };

  return (
    <TextField
      {...textFieldProps}
      value={value}
      onChange={(e) => {
        setValue(e.target.value);
      }}
      sx={[
        darkModeSx,
        ...(Array.isArray(externalSx) ? externalSx : externalSx ? [externalSx] : []),
      ]}
    />
  );
}
