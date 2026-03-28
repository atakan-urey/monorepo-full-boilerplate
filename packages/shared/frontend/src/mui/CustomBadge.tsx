import MuiBadge from '@mui/material/Badge';
import { styled } from '@mui/material/styles';
import type { BadgeProps } from '@mui/material/Badge';

export type CustomBadgeProps = BadgeProps & {
  tonal?: boolean;
};

const StyledBadge = styled(MuiBadge, {
  shouldForwardProp: (prop) => prop !== 'tonal',
})<CustomBadgeProps>(({ tonal, color }) => ({
  ...(tonal && {
    '& .MuiBadge-badge.MuiBadge-standard': {
      color: `var(--mui-palette-${color}-main)`,
      backgroundColor: `var(--mui-palette-${color}-lightOpacity)`,
    },
  }),
}));

export function CustomBadge(props: CustomBadgeProps) {
  return <StyledBadge {...props} />;
}
