import type { ReactNode } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

import type { ThemeColor } from '@boilerplate/types';

import { CustomAvatar } from '../mui/CustomAvatar';

export interface CardStatHorizontalWithBorderProps {
  /** Stat title label */
  title: string;
  /** Main stat value */
  stats: string;
  /** Icon element rendered inside the avatar */
  icon?: ReactNode;
  /** Avatar / border color theme */
  iconColor?: ThemeColor;
  /** Trend indicator with value and direction */
  trend?: {
    /** Trend display value (e.g. "12.6%") */
    value: string;
    /** Whether trend is positive (up) or negative (down) */
    positive: boolean;
  };
  /** Trend description text (e.g. "than last week") */
  trendDescription?: string;
  /** Bottom border accent color. Falls back to iconColor if not provided */
  borderColor?: ThemeColor;
  /** Additional sx for the root Card */
  sx?: SxProps<Theme>;
}

function getBorderStyles(color: ThemeColor) {
  return {
    transition: 'border 0.3s ease-in-out, box-shadow 0.3s ease-in-out, margin 0.3s ease-in-out',
    borderBottomWidth: '2px',
    borderBottomColor: `var(--mui-palette-${color}-darkerOpacity)`,
    '&:hover': {
      borderBottomWidth: '3px',
      borderBottomColor: `var(--mui-palette-${color}-main) !important`,
      boxShadow: 'var(--mui-customShadows-lg)',
      marginBlockEnd: '-1px',
    },
  } as const;
}

/**
 * Horizontal card statistic with a colored bottom border and optional trend indicator.
 * Fully prop-driven, no hardcoded text.
 */
export function CardStatHorizontalWithBorder({
  title,
  stats,
  icon,
  iconColor = 'primary',
  trend,
  trendDescription = 'than last week',
  borderColor,
  sx,
}: CardStatHorizontalWithBorderProps) {
  const resolvedBorderColor = borderColor ?? iconColor ?? 'primary';

  return (
    <Card sx={[getBorderStyles(resolvedBorderColor), ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}>
      <CardContent sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {icon !== undefined && (
            <CustomAvatar color={iconColor} skin="light" variant="rounded">
              {icon}
            </CustomAvatar>
          )}
          <Typography variant="h4">{stats}</Typography>
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          <Typography>{title}</Typography>
          {trend !== undefined && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography sx={{ fontWeight: 500, color: 'var(--mui-palette-text-primary)' }}>
                {trend.positive ? '+' : ''}
                {trend.value}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--mui-palette-text-disabled)' }}>
                {trendDescription}
              </Typography>
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}
