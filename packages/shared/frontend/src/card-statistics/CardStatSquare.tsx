import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

import type { ThemeColor } from '@boilerplate/types';

import { CustomAvatar } from '../mui/CustomAvatar';

export interface CardStatSquareProps {
  /** Main stat value */
  stats: string;
  /** Stat title label */
  title: string;
  /** Icon element rendered inside the avatar */
  icon?: ReactNode;
  /** Avatar color theme */
  iconColor?: ThemeColor;
  /** Avatar skin variant */
  iconSkin?: 'filled' | 'light' | 'light-static';
  /** Avatar size in px */
  iconSize?: number;
  /** Avatar shape variant */
  avatarVariant?: 'rounded' | 'circular' | 'square';
  /** Additional sx for the root Card */
  sx?: SxProps<Theme>;
}

/**
 * Compact centered square card statistic with icon avatar + centered title + stats.
 * Fully prop-driven, no hardcoded text.
 */
export function CardStatSquare({
  stats,
  title,
  icon,
  iconColor = 'primary',
  iconSkin = 'light',
  iconSize = 42,
  avatarVariant = 'rounded',
  sx,
}: CardStatSquareProps) {
  return (
    <Card {...(sx !== undefined ? { sx } : {})}>
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1,
        }}
      >
        {icon !== undefined && (
          <CustomAvatar color={iconColor} skin={iconSkin} variant={avatarVariant} size={iconSize}>
            {icon}
          </CustomAvatar>
        )}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
          <Typography variant="h5">{stats}</Typography>
          <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>{title}</Typography>
        </Box>
      </CardContent>
    </Card>
  );
}
