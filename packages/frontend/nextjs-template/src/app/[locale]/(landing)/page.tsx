'use client';

import { useTranslation } from 'react-i18next';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Typography from '@mui/material/Typography';

export default function LandingHomePage() {
  const { t } = useTranslation('home');
  const params = useParams();
  const locale = params['locale'] as string;

  return (
    <Container maxWidth="md">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          py: 12,
          minHeight: 'calc(100vh - 128px)',
        }}
      >
        <Typography
          variant="h2"
          component="h1"
          sx={{
            fontWeight: 800,
            color: 'var(--mui-palette-text-primary)',
            mb: 2,
          }}
        >
          {t('welcome')}{' '}
          <Box component="span" sx={{ color: 'var(--mui-palette-primary-main)' }}>
            {t('title')}
          </Box>
        </Typography>

        <Typography
          variant="h6"
          sx={{
            color: 'var(--mui-palette-text-secondary)',
            fontWeight: 400,
            maxWidth: 600,
            mb: 5,
          }}
        >
          {t('subtitle')}
        </Typography>

        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
          <Button
            component={Link}
            href={`/${locale}/dashboard`}
            variant="contained"
            size="large"
            sx={{ px: 4 }}
          >
            {t('getStarted', { ns: 'common' })}
          </Button>
          <Button
            component={Link}
            href={`/${locale}/docs`}
            variant="outlined"
            size="large"
            sx={{ px: 4 }}
          >
            {t('learnMore', { ns: 'common' })}
          </Button>
        </Box>
      </Box>
    </Container>
  );
}
