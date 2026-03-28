import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@boilerplate/shared-mobile/stores';

export default function AuthLayout() {
  const status = useAuthStore((s) => s.status);

  // Already authenticated, redirect to app
  if (status === 'authenticated') {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="login" />
    </Stack>
  );
}
