// Auth context & provider
export { AuthProvider, useAuth } from './AuthContext';
export type { AuthProviderProps, AuthContextType } from './AuthContext';

// Auth guard hooks
export { useAuthGuard } from './useAuthGuard';
export type { AuthGuardState } from './useAuthGuard';

export { useGuestGuard } from './useGuestGuard';
export type { GuestGuardState } from './useGuestGuard';

export { useReturnUrl } from './useReturnUrl';

// Auth pages (MUI-based, prop-driven)
export {
  AuthIllustrationWrapper,
  LoginPage,
  RegisterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
  VerifyEmailPage,
  TwoStepPage,
} from './pages';
export type {
  AuthIllustrationWrapperProps,
  LoginPageProps,
  SocialProvider,
  RegisterPageProps,
  ForgotPasswordPageProps,
  ResetPasswordPageProps,
  VerifyEmailPageProps,
  VerifyEmailStatus,
  TwoStepPageProps,
} from './pages';
