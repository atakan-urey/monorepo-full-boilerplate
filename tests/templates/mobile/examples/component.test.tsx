/**
 * Example Component Test
 *
 * Shows how to test React Native components with Testing Library
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { render, fireEvent, screen } from '../setup/test-providers';

// Example component to test
interface ButtonProps {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}

function Button({ title, onPress, disabled = false, testID }: ButtonProps) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={{ opacity: disabled ? 0.5 : 1 }}
    >
      <Text>{title}</Text>
    </TouchableOpacity>
  );
}

describe('Button Component', () => {
  it('renders correctly with title', () => {
    render(<Button title="Click Me" onPress={jest.fn()} />);

    expect(screen.getByText('Click Me')).toBeTruthy();
  });

  it('calls onPress when pressed', () => {
    const onPress = jest.fn();
    render(<Button title="Press" onPress={onPress} testID="test-button" />);

    fireEvent.press(screen.getByTestId('test-button'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not call onPress when disabled', () => {
    const onPress = jest.fn();
    render(<Button title="Disabled" onPress={onPress} disabled testID="disabled-btn" />);

    fireEvent.press(screen.getByTestId('disabled-btn'));

    expect(onPress).not.toHaveBeenCalled();
  });
});

// Example screen component
interface UserCardProps {
  name: string;
  email: string;
  onEdit: () => void;
}

function UserCard({ name, email, onEdit }: UserCardProps) {
  return (
    <View testID="user-card">
      <Text testID="user-name">{name}</Text>
      <Text testID="user-email">{email}</Text>
      <TouchableOpacity testID="edit-button" onPress={onEdit}>
        <Text>Edit</Text>
      </TouchableOpacity>
    </View>
  );
}

describe('UserCard Component', () => {
  const defaultProps = {
    name: 'John Doe',
    email: 'john@example.com',
    onEdit: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays user information', () => {
    render(<UserCard {...defaultProps} />);

    expect(screen.getByTestId('user-name')).toHaveTextContent('John Doe');
    expect(screen.getByTestId('user-email')).toHaveTextContent('john@example.com');
  });

  it('triggers edit callback on edit button press', () => {
    const onEdit = jest.fn();
    render(<UserCard {...defaultProps} onEdit={onEdit} />);

    fireEvent.press(screen.getByTestId('edit-button'));

    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});
