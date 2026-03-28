/**
 * OTP Input Component
 *
 * Multi-digit OTP input with auto-focus, paste handling,
 * and platform-specific autocomplete hints.
 */

import React, {
  useState,
  useRef,
  useCallback,
  useImperativeHandle,
  forwardRef,
  useEffect,
} from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  Platform,
  type ViewStyle,
  type TextStyle,
  type NativeSyntheticEvent,
  type TextInputKeyPressEventData,
} from 'react-native';

export interface OtpInputRef {
  focus: () => void;
  clear: () => void;
  setValue: (value: string) => void;
}

export interface OtpInputProps {
  /** Number of digits (default: 6) */
  length?: number;
  /** Called when all digits are entered */
  onComplete: (code: string) => void;
  /** Called on every change */
  onChange?: (code: string) => void;
  /** Auto-focus first input on mount (default: true) */
  autoFocus?: boolean;
  /** Disable all inputs */
  disabled?: boolean;
  /** Show error styling */
  error?: boolean;
  /** Mask input as dots (default: false) */
  secureTextEntry?: boolean;
  /** Container style override */
  containerStyle?: ViewStyle;
  /** Individual input style override */
  inputStyle?: TextStyle;
}

export const OtpInput = forwardRef<OtpInputRef, OtpInputProps>(function OtpInput(
  {
    length = 6,
    onComplete,
    onChange,
    autoFocus = true,
    disabled = false,
    error = false,
    secureTextEntry = false,
    containerStyle,
    inputStyle,
  },
  ref,
) {
  const [values, setValues] = useState<string[]>(Array(length).fill(''));
  const inputRefs = useRef<Array<TextInput | null>>([]);

  // Ref API
  useImperativeHandle(ref, () => ({
    focus: () => {
      inputRefs.current[0]?.focus();
    },
    clear: () => {
      setValues(Array(length).fill(''));
      inputRefs.current[0]?.focus();
    },
    setValue: (value: string) => {
      const digits = value.replace(/\D/g, '').slice(0, length).split('');
      const newValues = Array(length).fill('');
      digits.forEach((d, i) => {
        newValues[i] = d;
      });
      setValues(newValues);

      const code = newValues.join('');
      onChange?.(code);
      if (code.length === length) {
        onComplete(code);
      }
    },
  }));

  // Auto-focus on mount
  useEffect(() => {
    if (autoFocus && !disabled) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [autoFocus, disabled]);

  const handleChange = useCallback(
    (text: string, index: number) => {
      // Handle paste: distribute digits across inputs
      const digits = text.replace(/\D/g, '');
      if (digits.length > 1) {
        const newValues = [...values];
        for (let i = 0; i < digits.length && index + i < length; i++) {
          newValues[index + i] = digits[i] ?? '';
        }
        setValues(newValues);

        const code = newValues.join('');
        onChange?.(code);

        // Focus last filled or next empty
        const nextIndex = Math.min(index + digits.length, length - 1);
        inputRefs.current[nextIndex]?.focus();

        if (code.length === length && !code.includes('')) {
          onComplete(code);
        }
        return;
      }

      // Single digit
      const digit = digits[0] ?? '';
      const newValues = [...values];
      newValues[index] = digit;
      setValues(newValues);

      const code = newValues.join('');
      onChange?.(code);

      // Auto-focus next input
      if (digit && index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }

      // Check completion
      if (code.length === length && !newValues.includes('')) {
        onComplete(code);
      }
    },
    [values, length, onComplete, onChange],
  );

  const handleKeyPress = useCallback(
    (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
      if (e.nativeEvent.key === 'Backspace') {
        if (!values[index] && index > 0) {
          // Move to previous input on backspace when current is empty
          const newValues = [...values];
          newValues[index - 1] = '';
          setValues(newValues);
          inputRefs.current[index - 1]?.focus();

          const code = newValues.join('');
          onChange?.(code);
        }
      }
    },
    [values, onChange],
  );

  return (
    <View style={[styles.container, containerStyle]}>
      {Array.from({ length }, (_, index) => (
        <TextInput
          key={index}
          ref={(inputRef) => {
            inputRefs.current[index] = inputRef;
          }}
          style={[
            styles.input,
            error && styles.inputError,
            disabled && styles.inputDisabled,
            values[index] ? styles.inputFilled : undefined,
            inputStyle,
          ]}
          value={values[index]}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          keyboardType="number-pad"
          maxLength={Platform.OS === 'android' ? 1 : undefined}
          secureTextEntry={secureTextEntry}
          editable={!disabled}
          selectTextOnFocus
          textContentType={Platform.OS === 'ios' ? 'oneTimeCode' : undefined}
          autoComplete={Platform.OS === 'android' ? 'sms-otp' : undefined}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  input: {
    width: 48,
    height: 56,
    borderWidth: 1.5,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  inputFilled: {
    borderColor: '#6366F1',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  inputDisabled: {
    backgroundColor: '#F3F4F6',
    color: '#9CA3AF',
  },
});
