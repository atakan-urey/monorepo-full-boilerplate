import { Redirect, Stack } from 'expo-router';
import { useAuthStore } from '@boilerplate/shared-mobile/stores';

export default function AppLayout() {
  const status = useAuthStore((s) => s.status);

  if (status === 'loading') {
    return null;
  }

  if (status === 'unauthenticated') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
