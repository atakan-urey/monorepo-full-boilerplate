import type { ReactNode } from 'react';

import { styled } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';
import type { IconButtonProps } from '@mui/material/IconButton';

export type DialogCloseButtonProps = Omit<IconButtonProps, 'children'> & {
  /** Icon element to render inside the button. Defaults to an SVG X icon. */
  icon?: ReactNode;
};

const StyledIconButton = styled(IconButton)<IconButtonProps>({
  top: 0,
  right: 0,
  position: 'absolute',
  color: 'var(--mui-palette-text-disabled)',
  boxShadow: 'var(--mui-customShadows-xs)',
  transform: 'translate(9px, -10px)',
  borderRadius: 'var(--mui-shape-customBorderRadius-sm)',
  backgroundColor: 'var(--mui-palette-background-paper) !important',
  transition: 'transform 0.25s ease-in-out, box-shadow 0.25s ease-in-out',
  blockSize: 30,
  inlineSize: 30,
  minWidth: 0,
  padding: 0,
  '&:hover, &:active': {
    transform: 'translate(7px, -5px) !important',
  },
  '& i, & svg': {
    fontSize: '1.25rem',
  },
});

/** Default close icon (SVG X) used when no custom icon is provided. */
function DefaultCloseIcon() {
  return (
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
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

/**
 * Styled close button for dialogs.
 * Positioned absolute top-right with shadow and hover animation.
 *
 * @example
 * ```tsx
 * <Dialog open={open} onClose={onClose}>
 *   <DialogCloseButton onClick={onClose} />
 *   <DialogContent>...</DialogContent>
 * </Dialog>
 * ```
 */
export function DialogCloseButton({ icon, ...rest }: DialogCloseButtonProps) {
  return <StyledIconButton {...rest}>{icon ?? <DefaultCloseIcon />}</StyledIconButton>;
}
