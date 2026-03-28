import type { ElementType, ReactNode } from 'react';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';

export interface UnauthorizedPageProps {
  /** Page title */
  title?: string;
  /** Page description */
  description?: string;
  /** Action button text */
  actionText?: string;
  /** URL for the home/back button */
  homeUrl?: string;
  /** Callback for go-home action (alternative to homeUrl) */
  onGoHome?: () => void;
  /** Illustration element displayed below the content */
  illustration?: ReactNode;
  /** Link component for navigation (e.g. Next.js Link) */
  LinkComponent?: ElementType;
  /** Additional sx for the root container */
  sx?: SxProps<Theme>;
}

/**
 * Full-page 401 "Unauthorized" component.
 * Fully prop-driven, no hardcoded text, no framework dependencies.
 */
export function UnauthorizedPage({
  title = 'You are not authorized!',
  description = 'You do not have permission to access this page. Please contact your administrator.',
  actionText = 'Back To Home',
  homeUrl = '/',
  onGoHome,
  illustration,
  LinkComponent = 'a',
  sx,
}: UnauthorizedPageProps) {
  const buttonProps = onGoHome !== undefined
    ? { onClick: onGoHome }
    : { component: LinkComponent, href: homeUrl };

  return (
    <Box
      sx={[
        {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100dvh',
          position: 'relative',
          p: 3,
          overflowX: 'hidden',
        },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          flexDirection: 'column',
          textAlign: 'center',
        }}
      >
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 3 }}>
          <Typography variant="h4">{title}</Typography>
          <Typography>{description}</Typography>
        </Box>
        <Button variant="contained" {...buttonProps}>
          {actionText}
        </Button>
        {illustration !== undefined && (
          <Box sx={{ mt: { xs: 5, md: 7, lg: 10 }, maxWidth: '100%' }}>{illustration}</Box>
        )}
      </Box>
    </Box>
  );
}
