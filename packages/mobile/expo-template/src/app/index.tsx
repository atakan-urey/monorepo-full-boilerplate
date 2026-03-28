import { Redirect } from 'expo-router';
import { useAuthStore } from '@boilerplate/shared-mobile/stores';

export default function IndexScreen() {
  const status = useAuthStore((s) => s.status);

  if (status === 'loading') {
    return null;
  }

  if (status === 'authenticated') {
    return <Redirect href="/(app)/(tabs)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
