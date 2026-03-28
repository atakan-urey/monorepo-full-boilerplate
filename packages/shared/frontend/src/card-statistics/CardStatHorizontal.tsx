import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

import type { ThemeColor } from '@boilerplate/types';

import { CustomAvatar } from '../mui/CustomAvatar';

export interface CardStatHorizontalProps {
  /** Stat title label */
  title: string;
  /** Main stat value */
  stats: string;
  /** Icon element rendered inside the avatar */
  icon?: ReactNode;
  /** Avatar color theme */
  iconColor?: ThemeColor;
  /** Avatar skin variant */
  iconSkin?: 'filled' | 'light' | 'light-static';
  /** Avatar size in px */
  iconSize?: number;
  /** Additional sx for the root Card */
  sx?: SxProps<Theme>;
}

/**
 * Horizontal card statistic with icon avatar + title + stats in a row.
 * Fully prop-driven, no hardcoded text.
 */
export function CardStatHorizontal({
  title,
  stats,
  icon,
  iconColor = 'primary',
  iconSkin = 'light',
  iconSize = 42,
  sx,
}: CardStatHorizontalProps) {
  return (
    <Card sx={[{ height: '100%' }, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>
      <CardContent>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2,
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant="h5">{stats}</Typography>
            <Typography variant="subtitle1" sx={{ color: 'var(--mui-palette-text-secondary)' }}>
              {title}
            </Typography>
          </Box>
          {icon !== undefined && (
            <CustomAvatar variant="rounded" color={iconColor} skin={iconSkin} size={iconSize}>
              {icon}
            </CustomAvatar>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
