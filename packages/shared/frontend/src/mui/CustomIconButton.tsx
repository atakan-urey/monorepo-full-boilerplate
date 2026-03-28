'use client';

import MuiButton from '@mui/material/Button';
import { styled } from '@mui/material/styles';

export type CustomIconButtonProps = React.ComponentProps<typeof MuiButton> & {
  /** Whether to disable ripple effect globally */
  disableGlobalRipple?: boolean;
};

const StyledIconButton = styled(MuiButton)<CustomIconButtonProps>(({ size, theme, variant }) => {
  return {
    minInlineSize: 0,
    transition: 'none',
    ...(size === 'small'
      ? {
          fontSize: '20px',
          padding: theme.spacing(variant === 'outlined' ? 1 : 1.25),
          '& i, & svg': { fontSize: 'inherit' },
        }
      : size === 'large'
        ? {
            fontSize: '24px',
            padding: theme.spacing(variant === 'outlined' ? 2.75 : 3),
            '& i, & svg': { fontSize: 'inherit' },
          }
        : {
            fontSize: '22px',
            padding: theme.spacing(variant === 'outlined' ? 1.75 : 2),
            '& i, & svg': { fontSize: 'inherit' },
          }),
  };
}) as typeof MuiButton;

export function CustomIconButton(props: CustomIconButtonProps) {
  const { disableGlobalRipple: _disableGlobalRipple, ...rest } = props;
  void _disableGlobalRipple;

  return <StyledIconButton {...rest} />;
}
