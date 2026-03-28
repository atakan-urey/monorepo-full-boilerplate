import '../global.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState, useEffect, useMemo } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import * as Localization from 'expo-localization';

import { initI18n, initApiClient } from '@boilerplate/shared-mobile';
import { MobileQueryProvider } from '@boilerplate/shared-mobile/query';
import { ToastProvider, ToastContainer } from '@boilerplate/shared-mobile/notifications';
import { ErrorBoundary, DefaultErrorFallback } from '@boilerplate/shared-mobile/errors';
import { useAuthStore, useThemeStore } from '@boilerplate/shared-mobile/stores';

import { env } from '../config/env';

const API_BASE_URL = env.EXPO_PUBLIC_API_URL;

// Pre-i18n loading text
const LOADING_TEXT: Record<string, string> = {
  tr: 'Yükleniyor...',
  en: 'Loading...',
};

function AppBootstrap({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const hydrate = useAuthStore((s) => s.hydrate);
  const hydrateTheme = useThemeStore((s) => s.hydrate);

  // Get device locale for pre-i18n loading text
  const loadingText = useMemo(() => {
    const deviceLang = Localization.getLocales()[0]?.languageCode ?? 'tr';
    return LOADING_TEXT[deviceLang] ?? LOADING_TEXT['tr'];
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        // Initialize API client
        initApiClient({
          baseURL: API_BASE_URL,
          onAuthFailure: () => {
            useAuthStore.getState().logout();
          },
        });

        // Initialize i18n and hydrate stores in parallel
        await Promise.all([
          initI18n().catch((error) => {
            console.error('Failed to initialize i18n:', error);
          }),
          hydrate(),
          hydrateTheme(),
        ]);
      } catch (error) {
        console.error('Bootstrap failed:', error);
      } finally {
        setIsReady(true);
      }
    }

    bootstrap();
  }, [hydrate, hydrateTheme]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-white dark:bg-gray-900">
        <ActivityIndicator size="large" color="#6366f1" />
        <Text className="mt-4 text-gray-600 dark:text-gray-300">{loadingText}</Text>
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <ErrorBoundary FallbackComponent={DefaultErrorFallback}>
      <MobileQueryProvider>
        <ToastProvider>
          <AppBootstrap>
            <StatusBar style="auto" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="index" />
              <Stack.Screen name="(auth)" />
              <Stack.Screen name="(app)" />
            </Stack>
          </AppBootstrap>
          <ToastContainer />
        </ToastProvider>
      </MobileQueryProvider>
    </ErrorBoundary>
  );
}
