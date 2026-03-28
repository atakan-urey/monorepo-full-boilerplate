import { create } from 'zustand';
import type { User } from '@boilerplate/types';
import { secureStorage } from '../storage/secure-storage';
import { STORAGE_KEYS } from '../storage/storage-keys';

export type AuthStatus = 'idle' | 'loading' | 'authenticated' | 'unauthenticated' | 'otp_required';

export interface OtpState {
  isPending: boolean;
  resendCountdown: number;
  sentTo: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  status: AuthStatus;
  otpState: OtpState;
  _hydrated: boolean;
}

export interface AuthActions {
  hydrate: () => Promise<void>;
  login: (tokens: AuthTokens, user: User) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<void>;
  setOtpRequired: (sentTo: string) => void;
  clearOtp: () => void;
  setStatus: (status: AuthStatus) => void;
  updateTokens: (tokens: AuthTokens) => Promise<void>;
}

export type AuthStore = AuthState & AuthActions;

const DEFAULT_OTP_STATE: OtpState = {
  isPending: false,
  resendCountdown: 0,
  sentTo: '',
};

const DEFAULT_AUTH_STATE: AuthState = {
  user: null,
  status: 'idle',
  otpState: DEFAULT_OTP_STATE,
  _hydrated: false,
};

export const useAuthStore = create<AuthStore>((set, get) => ({
  ...DEFAULT_AUTH_STATE,

  hydrate: async () => {
    try {
      const [accessToken, userData] = await Promise.all([
        secureStorage.get<string>(STORAGE_KEYS.ACCESS_TOKEN),
        secureStorage.get<User>(STORAGE_KEYS.USER_DATA),
      ]);

      if (accessToken && userData) {
        set({
          user: userData,
          status: 'authenticated',
          _hydrated: true,
        });
      } else if (accessToken) {
        // Token exists but no user data - app should fetch /me
        set({
          status: 'loading',
          _hydrated: true,
        });
      } else {
        set({
          status: 'unauthenticated',
          _hydrated: true,
        });
      }
    } catch {
      set({
        status: 'unauthenticated',
        _hydrated: true,
      });
    }
  },

  login: async (tokens: AuthTokens, user: User) => {
    await Promise.all([
      secureStorage.set(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
      secureStorage.set(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
      secureStorage.set(STORAGE_KEYS.USER_DATA, user),
    ]);

    set({
      user,
      status: 'authenticated',
      otpState: DEFAULT_OTP_STATE,
    });
  },

  logout: async () => {
    await secureStorage.clearAll([
      STORAGE_KEYS.ACCESS_TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER_DATA,
      STORAGE_KEYS.ABILITY_RULES,
      STORAGE_KEYS.SESSION_ID,
    ]);

    set({
      ...DEFAULT_AUTH_STATE,
      status: 'unauthenticated',
      _hydrated: true,
    });
  },

  updateUser: async (updates: Partial<User>) => {
    const { user } = get();
    if (!user) return;

    const updatedUser: User = { ...user, ...updates };
    await secureStorage.set(STORAGE_KEYS.USER_DATA, updatedUser);

    set({ user: updatedUser });
  },

  setOtpRequired: (sentTo: string) => {
    set({
      status: 'otp_required',
      otpState: {
        isPending: true,
        resendCountdown: 60,
        sentTo,
      },
    });
  },

  clearOtp: () => {
    set({ otpState: DEFAULT_OTP_STATE });
  },

  setStatus: (status: AuthStatus) => {
    set({ status });
  },

  updateTokens: async (tokens: AuthTokens) => {
    await Promise.all([
      secureStorage.set(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
      secureStorage.set(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
    ]);
  },
}));
