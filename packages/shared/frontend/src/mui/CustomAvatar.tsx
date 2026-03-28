import { forwardRef } from 'react';

import MuiAvatar from '@mui/material/Avatar';
import { lighten, styled } from '@mui/material/styles';
import type { AvatarProps } from '@mui/material/Avatar';

import type { ThemeColor } from '@boilerplate/types';

export type CustomAvatarProps = AvatarProps & {
  color?: ThemeColor;
  skin?: 'filled' | 'light' | 'light-static';
  size?: number;
};

const StyledAvatar = styled(MuiAvatar, {
  shouldForwardProp: (prop) => !(['color', 'skin', 'size'] as PropertyKey[]).includes(prop),
})<CustomAvatarProps>(({ skin, color, size, theme }) => ({
  ...(color &&
    skin === 'light' && {
      backgroundColor: `var(--mui-palette-${color}-lightOpacity)`,
      color: `var(--mui-palette-${color}-main)`,
    }),
  ...(color &&
    skin === 'light-static' && {
      backgroundColor: lighten(theme.palette[color].main, 0.84),
      color: `var(--mui-palette-${color}-main)`,
    }),
  ...(color &&
    skin === 'filled' && {
      backgroundColor: `var(--mui-palette-${color}-main)`,
      color: `var(--mui-palette-${color}-contrastText)`,
    }),
  ...(size && {
    height: size,
    width: size,
  }),
}));

export const CustomAvatar = forwardRef<HTMLDivElement, CustomAvatarProps>((props, ref) => {
  const { color, skin = 'filled', size, ...rest } = props;

  return (
    <StyledAvatar
      skin={skin}
      ref={ref}
      {...(color !== undefined ? { color } : {})}
      {...(size !== undefined ? { size } : {})}
      {...rest}
    />
  );
});

CustomAvatar.displayName = 'CustomAvatar';
