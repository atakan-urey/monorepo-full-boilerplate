import { Link as RouterLink, useNavigate } from 'react-router-dom';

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

export function LoginPage() {
  const navigate = useNavigate();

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
      navigate('/dashboard');
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      const message = error.response?.data?.message || 'Invalid email or password';
      setFieldError('email', message);
    }
  });

  return (
    <Card sx={{ width: '100%', maxWidth: 400, mx: 2 }}>
      <CardContent sx={{ p: 4 }}>
        <Typography variant="h5" sx={{ mb: 1, fontWeight: 600, textAlign: 'center' }}>
          Login
        </Typography>
        <Typography
          variant="body2"
          sx={{ mb: 3, textAlign: 'center', color: 'var(--mui-palette-text-secondary)' }}
        >
          Sign in to your account
        </Typography>
        <Box
          component="form"
          onSubmit={onSubmit}
          sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
        >
          <TextField
            label="Email"
            type="email"
            fullWidth
            size="small"
            autoComplete="email"
            disabled={isSubmitting}
            error={!!errors.email}
            helperText={errors.email?.message}
            {...register('email')}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            size="small"
            autoComplete="current-password"
            disabled={isSubmitting}
            error={!!errors.password}
            helperText={errors.password?.message}
            {...register('password')}
          />
          <Button
            variant="contained"
            fullWidth
            type="submit"
            disabled={isSubmitting}
            sx={{ mt: 1 }}
          >
            {isSubmitting ? <CircularProgress size={20} color="inherit" /> : 'Sign In'}
          </Button>
          <Button
            component={RouterLink}
            to="/"
            variant="text"
            size="small"
            sx={{ textTransform: 'none' }}
          >
            Back to Home
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
