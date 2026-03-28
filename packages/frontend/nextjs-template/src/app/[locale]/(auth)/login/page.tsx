'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';

import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

import { useZodForm } from '@boilerplate/shared-frontend/forms';
import { loginSchema } from '@boilerplate/shared-validation';

import { api, setAuthTokens } from '@/lib/axios';

interface LoginTokens {
  accessToken: string;
  refreshToken: string;
}

export default function LoginPage() {
  const { t } = useTranslation('auth');
  const params = useParams();
  const locale = params['locale'] as string;
  const router = useRouter();

  const form = useZodForm({
    schema: loginSchema,
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { register, handleSubmit, formState, setFieldError } = form;
  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async (data) => {
    try {
      const res = await api.post<{ data: LoginTokens }>('/auth/login', data);
      const tokens = res.data.data;
      setAuthTokens(tokens.accessToken, tokens.refreshToken);
      router.push(`/${locale}`);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message =
        error.response?.data?.message ||
        t('loginError', { defaultValue: 'Invalid email or password' });
      setFieldError('email', message);
    }
  });

  return (
    <Card sx={{ width: '100%', maxWidth: 440, mx: 2 }} elevation={4}>
      <CardContent sx={{ p: 4 }}>
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="h5"
            component="h1"
            sx={{ fontWeight: 700, color: 'var(--mui-palette-text-primary)', mb: 1 }}
          >
            {t('login', { defaultValue: 'Login' })}
          </Typography>
          <Typography sx={{ color: 'var(--mui-palette-text-secondary)' }}>
            {t('loginSubtitle', { defaultValue: 'Sign in to your account to continue' })}
          </Typography>
        </Box>

        <Box
          component="form"
          onSubmit={onSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}
        >
          <TextField
            label={t('email', { defaultValue: 'Email' })}
            type="email"
            fullWidth
            autoComplete="email"
            disabled={isSubmitting}
            error={!!errors.email}
            helperText={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label={t('password', { defaultValue: 'Password' })}
            type="password"
            fullWidth
            autoComplete="current-password"
            disabled={isSubmitting}
            error={!!errors.password}
            helperText={errors.password?.message}
            {...register('password')}
          />
          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={isSubmitting}
            sx={{ mt: 1 }}
          >
            {isSubmitting ? (
              <CircularProgress size={24} color="inherit" />
            ) : (
              t('login', { defaultValue: 'Login' })
            )}
          </Button>
        </Box>

        <Typography
          variant="body2"
          sx={{ textAlign: 'center', mt: 3, color: 'var(--mui-palette-text-secondary)' }}
        >
          {t('noAccount', { defaultValue: "Don't have an account?" })}{' '}
          <Box
            component={Link}
            href={`/${locale}/register`}
            sx={{
              color: 'var(--mui-palette-primary-main)',
              textDecoration: 'none',
              fontWeight: 500,
            }}
          >
            {t('register', { defaultValue: 'Register' })}
          </Box>
        </Typography>
      </CardContent>
    </Card>
  );
}
