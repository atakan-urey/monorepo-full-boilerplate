import type { ReactNode } from 'react';

import { useTheme } from '@mui/material/styles';

export interface DirectionalIconProps {
  ltrIcon: ReactNode;
  rtlIcon: ReactNode;
  className?: string;
}

export function DirectionalIcon({ ltrIcon, rtlIcon, className }: DirectionalIconProps) {
  const theme = useTheme();

  const icon = theme.direction === 'rtl' ? rtlIcon : ltrIcon;

  if (className) {
    return <span className={className}>{icon}</span>;
  }

  return <>{icon}</>;
}
