import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

import type { ThemeColor } from '@boilerplate/types';

import { CustomAvatar } from '../mui/CustomAvatar';

export interface CardStatVerticalProps {
  /** Main stat title */
  title: string;
  /** Subtitle / description */
  subtitle: string;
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
  /** Optional chip label text */
  chipText?: string;
  /** Chip color */
  chipColor?: ThemeColor;
  /** Chip variant */
  chipVariant?: 'filled' | 'outlined';
  /** Additional sx for the root Card */
  sx?: SxProps<Theme>;
}

/**
 * Vertical card statistic with icon avatar on top, title, stats, and optional chip.
 * Fully prop-driven, no hardcoded text.
 */
export function CardStatVertical({
  title,
  subtitle,
  stats,
  icon,
  iconColor = 'primary',
  iconSkin = 'light',
  iconSize = 42,
  chipText,
  chipColor = 'primary',
  chipVariant = 'filled',
  sx,
}: CardStatVerticalProps) {
  return (
    <Card {...(sx !== undefined ? { sx } : {})}>
      <CardContent
        sx={{
          display: 'flex',
          flexDirection: 'column',
          gap: 1.5,
          alignItems: 'flex-start',
        }}
      >
        {icon !== undefined && (
          <CustomAvatar variant="rounded" skin={iconSkin} size={iconSize} color={iconColor}>
            {icon}
          </CustomAvatar>
        )}
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography variant="h5">{title}</Typography>
          <Typography sx={{ color: 'var(--mui-palette-text-disabled)' }}>{subtitle}</Typography>
          <Typography sx={{ color: 'var(--mui-palette-text-primary)' }}>{stats}</Typography>
        </Box>
        {chipText !== undefined && (
          <Chip label={chipText} color={chipColor} variant={chipVariant} size="small" />
        )}
      </CardContent>
    </Card>
  );
}
