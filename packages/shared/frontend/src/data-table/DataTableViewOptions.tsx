'use client';

import { useState } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';
import type { Table } from '@tanstack/react-table';
import type { AppDataTableTexts } from '@boilerplate/types';

export interface DataTableViewOptionsProps<TData> {
  /** TanStack Table instance */
  table: Table<TData>;
  /** i18n text overrides */
  texts?: Pick<AppDataTableTexts, 'columns'>;
}

export function DataTableViewOptions<TData>({ table, texts }: DataTableViewOptionsProps<TData>) {
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);

  const columns = table.getAllColumns().filter((column) => column.getCanHide());

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ textTransform: 'none' }}
      >
        {texts?.columns ?? 'Columns'}
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 200 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            {texts?.columns ?? 'Columns'}
          </Typography>
          {columns.map((column) => (
            <FormControlLabel
              key={column.id}
              control={
                <Checkbox
                  checked={column.getIsVisible()}
                  onChange={column.getToggleVisibilityHandler()}
                  size="small"
                />
              }
              label={
                <Typography variant="body2">
                  {typeof column.columnDef.header === 'string'
                    ? column.columnDef.header
                    : column.id}
                </Typography>
              }
            />
          ))}
        </Box>
      </Popover>
    </>
  );
}
