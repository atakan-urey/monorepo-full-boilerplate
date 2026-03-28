import { View, Text } from 'react-native';
import { SafeAreaView } from '@/components/ui/SafeAreaView';

export default function LoginScreen() {
  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-gray-900">
      <View className="flex-1 items-center justify-center px-6">
        <Text className="text-2xl font-bold text-gray-900 dark:text-white">Login</Text>
        <Text className="mt-2 text-center text-gray-500 dark:text-gray-400">
          Replace this placeholder with your login form.
        </Text>
      </View>
    </SafeAreaView>
  );
}
