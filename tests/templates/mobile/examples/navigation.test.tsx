/**
 * Example Navigation Test
 *
 * Shows how to test React Navigation with mocked navigation
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { render, fireEvent, screen } from '../setup/test-providers';
import { createMockNavigation, createMockRoute } from '../utils/test-utils';

// Mock navigation hook
const mockNavigate = jest.fn();
const mockGoBack = jest.fn();
const mockReset = jest.fn();

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    goBack: mockGoBack,
    reset: mockReset,
    canGoBack: jest.fn(() => true),
  }),
  useRoute: () => ({
    params: {},
    name: 'TestScreen',
  }),
  useFocusEffect: jest.fn((callback) => callback()),
  useIsFocused: () => true,
}));

// Example screen components
interface HomeScreenProps {
  navigation: ReturnType<typeof createMockNavigation>;
}

function HomeScreen({ navigation }: HomeScreenProps) {
  return (
    <View testID="home-screen">
      <Text>Home Screen</Text>
      <TouchableOpacity
        testID="go-to-profile"
        onPress={() => navigation.navigate('Profile', { userId: '123' })}
      >
        <Text>Go to Profile</Text>
      </TouchableOpacity>
      <TouchableOpacity testID="go-to-settings" onPress={() => navigation.navigate('Settings')}>
        <Text>Go to Settings</Text>
      </TouchableOpacity>
    </View>
  );
}

interface ProfileScreenProps {
  navigation: ReturnType<typeof createMockNavigation>;
  route: { params: { userId: string } };
}

function ProfileScreen({ navigation, route }: ProfileScreenProps) {
  const { userId } = route.params;

  return (
    <View testID="profile-screen">
      <Text>Profile: {userId}</Text>
      <TouchableOpacity testID="go-back" onPress={() => navigation.goBack()}>
        <Text>Go Back</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="edit-profile"
        onPress={() => navigation.navigate('EditProfile', { userId })}
      >
        <Text>Edit Profile</Text>
      </TouchableOpacity>
    </View>
  );
}

describe('Navigation Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('HomeScreen', () => {
    it('renders correctly', () => {
      const navigation = createMockNavigation();
      render(<HomeScreen navigation={navigation} />);

      expect(screen.getByTestId('home-screen')).toBeTruthy();
      expect(screen.getByText('Home Screen')).toBeTruthy();
    });

    it('navigates to Profile with params', () => {
      const navigation = createMockNavigation();
      render(<HomeScreen navigation={navigation} />);

      fireEvent.press(screen.getByTestId('go-to-profile'));

      expect(navigation.navigate).toHaveBeenCalledWith('Profile', {
        userId: '123',
      });
    });

    it('navigates to Settings', () => {
      const navigation = createMockNavigation();
      render(<HomeScreen navigation={navigation} />);

      fireEvent.press(screen.getByTestId('go-to-settings'));

      expect(navigation.navigate).toHaveBeenCalledWith('Settings');
    });
  });

  describe('ProfileScreen', () => {
    it('renders with route params', () => {
      const navigation = createMockNavigation();
      const route = createMockRoute({ userId: '456' });

      render(<ProfileScreen navigation={navigation} route={route} />);

      expect(screen.getByTestId('profile-screen')).toBeTruthy();
      expect(screen.getByText('Profile: 456')).toBeTruthy();
    });

    it('goes back on back button press', () => {
      const navigation = createMockNavigation();
      const route = createMockRoute({ userId: '456' });

      render(<ProfileScreen navigation={navigation} route={route} />);

      fireEvent.press(screen.getByTestId('go-back'));

      expect(navigation.goBack).toHaveBeenCalledTimes(1);
    });

    it('navigates to EditProfile with userId', () => {
      const navigation = createMockNavigation();
      const route = createMockRoute({ userId: '789' });

      render(<ProfileScreen navigation={navigation} route={route} />);

      fireEvent.press(screen.getByTestId('edit-profile'));

      expect(navigation.navigate).toHaveBeenCalledWith('EditProfile', {
        userId: '789',
      });
    });
  });
});

// Example: Testing navigation reset
function LogoutButton({ navigation }: { navigation: ReturnType<typeof createMockNavigation> }) {
  const handleLogout = () => {
    // Clear auth state...
    navigation.reset({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  };

  return (
    <TouchableOpacity testID="logout-button" onPress={handleLogout}>
      <Text>Logout</Text>
    </TouchableOpacity>
  );
}

describe('LogoutButton', () => {
  it('resets navigation stack on logout', () => {
    const navigation = createMockNavigation();
    render(<LogoutButton navigation={navigation} />);

    fireEvent.press(screen.getByTestId('logout-button'));

    expect(navigation.reset).toHaveBeenCalledWith({
      index: 0,
      routes: [{ name: 'Auth' }],
    });
  });
});
