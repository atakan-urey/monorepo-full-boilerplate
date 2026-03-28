import { forwardRef, useState } from 'react';
import { View, Text, TextInput, type TextInputProps, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  isPassword?: boolean;
}

const Input = forwardRef<TextInput, InputProps>(
  ({ label, error, isPassword, secureTextEntry, ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <View className="w-full">
        {label && <Text className="mb-1 text-sm font-medium text-gray-700">{label}</Text>}
        <View className="relative">
          <TextInput
            ref={ref}
            className={`w-full rounded-lg border px-4 py-3 text-base text-gray-900 ${
              error ? 'border-red-500' : 'border-gray-300'
            } ${isPassword ? 'pr-12' : ''}`}
            placeholderTextColor="#9CA3AF"
            secureTextEntry={isPassword ? !showPassword : secureTextEntry}
            {...props}
          />
          {isPassword && (
            <Pressable
              className="absolute right-4 top-1/2 -translate-y-1/2"
              onPress={() => setShowPassword(!showPassword)}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color="#6B7280"
              />
            </Pressable>
          )}
        </View>
        {error && <Text className="mt-1 text-sm text-red-500">{error}</Text>}
      </View>
    );
  },
);

Input.displayName = 'Input';

export { Input, type InputProps };
