'use client';

import { useState, useCallback } from 'react';
import type { ComponentType, MouseEvent } from 'react';

export interface OpenDialogOnElementClickProps<
  EP extends Record<string, unknown> = Record<string, unknown>,
  DP extends Record<string, unknown> = Record<string, unknown>,
> {
  /** The trigger element component. Receives an `onClick` prop. */
  element: ComponentType<EP & { onClick: (e: MouseEvent) => void }>;
  /** The dialog component. Receives `open` and `setOpen` props. */
  dialog: ComponentType<DP & { open: boolean; setOpen: (open: boolean) => void }>;
  /** Props forwarded to the trigger element (excluding onClick which is managed internally). */
  elementProps?: EP;
  /** Props forwarded to the dialog component (excluding open/setOpen which are managed internally). */
  dialogProps?: DP;
}

/**
 * Higher-order component that manages open/close state between a trigger element and a dialog.
 *
 * Renders the trigger element with an `onClick` handler that opens the dialog.
 * The dialog receives `open` and `setOpen` props for controlled visibility.
 *
 * @example
 * ```tsx
 * <OpenDialogOnElementClick
 *   element={Button}
 *   dialog={MyDialog}
 *   elementProps={{ variant: 'contained', children: 'Open' }}
 *   dialogProps={{ title: 'My Dialog' }}
 * />
 * ```
 */
export function OpenDialogOnElementClick<
  EP extends Record<string, unknown> = Record<string, unknown>,
  DP extends Record<string, unknown> = Record<string, unknown>,
>({
  element: Element,
  dialog: Dialog,
  elementProps,
  dialogProps,
}: OpenDialogOnElementClickProps<EP, DP>) {
  const [open, setOpen] = useState(false);

  const handleClick = useCallback(
    (e: MouseEvent) => {
      // Call original onClick if provided via elementProps
      if (
        elementProps &&
        'onClick' in elementProps &&
        typeof elementProps['onClick'] === 'function'
      ) {
        (elementProps['onClick'] as (e: MouseEvent) => void)(e);
      }

      setOpen(true);
    },
    [elementProps],
  );

  // Spread elementProps but exclude onClick since we handle it
  const filteredElementProps = elementProps
    ? (Object.fromEntries(Object.entries(elementProps).filter(([key]) => key !== 'onClick')) as EP)
    : ({} as EP);

  return (
    <>
      <Element onClick={handleClick} {...filteredElementProps} />
      <Dialog open={open} setOpen={setOpen} {...(dialogProps ?? ({} as DP))} />
    </>
  );
}
