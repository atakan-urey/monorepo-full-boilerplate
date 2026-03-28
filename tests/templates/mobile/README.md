# Mobile Test Templates

Comprehensive testing setup for React Native / Expo applications.

## Structure

```
mobile/
├── jest.config.js              # Jest configuration
├── setup/
│   ├── jest.setup.ts           # Global test setup & mocks
│   └── test-providers.tsx      # Provider wrapper for tests
├── utils/
│   └── test-utils.ts           # Testing utilities
├── __mocks__/
│   ├── fileMock.js             # Asset mocks
│   └── svgMock.js              # SVG mocks
├── examples/
│   ├── component.test.tsx      # Component testing examples
│   ├── hook.test.ts            # Hook testing examples
│   ├── service.test.ts         # API service testing examples
│   └── navigation.test.tsx     # Navigation testing examples
└── e2e/
    └── .maestro/               # Maestro E2E tests
        ├── README.md
        ├── flows/              # Main user flows
        │   ├── login-flow.yaml
        │   ├── registration-flow.yaml
        │   ├── navigation-flow.yaml
        │   ├── profile-update-flow.yaml
        │   ├── otp-verification-flow.yaml
        │   └── subflows/
        │       └── login-subflow.yaml
        └── smoke/              # Smoke tests
            └── app-smoke.yaml
```

## Quick Start

### 1. Install Dependencies

```bash
# Testing libraries
pnpm add -D jest @testing-library/react-native @testing-library/jest-native

# Additional mocks
pnpm add -D @react-native-async-storage/async-storage

# React Query (if using)
pnpm add @tanstack/react-query
```

### 2. Configure Jest

Copy `jest.config.js` to your project root and adjust paths:

```javascript
module.exports = {
  ...require('./tests/templates/mobile/jest.config.js'),
  rootDir: '.',
};
```

### 3. Run Tests

```bash
# Unit tests
pnpm test

# Watch mode
pnpm test --watch

# Coverage
pnpm test --coverage
```

## Testing Patterns

### Component Testing

```typescript
import { render, fireEvent, screen } from "../setup/test-providers";

describe("MyComponent", () => {
  it("renders and handles press", () => {
    const onPress = jest.fn();
    render(<MyButton onPress={onPress} />);

    fireEvent.press(screen.getByTestId("my-button"));
    expect(onPress).toHaveBeenCalled();
  });
});
```

### Hook Testing

```typescript
import { renderHook, act } from '@testing-library/react-native';

describe('useMyHook', () => {
  it('updates state correctly', () => {
    const { result } = renderHook(() => useMyHook());

    act(() => {
      result.current.doSomething();
    });

    expect(result.current.value).toBe(expected);
  });
});
```

### API Service Testing

```typescript
import { mockFetch } from '../utils/test-utils';

describe('UserService', () => {
  it('fetches user data', async () => {
    global.fetch = mockFetch({
      '/api/users/1': { data: { id: '1', name: 'Test' } },
    });

    const user = await service.getUser('1');
    expect(user.name).toBe('Test');
  });
});
```

## Maestro E2E Tests

### Installation

```bash
curl -Ls "https://get.maestro.mobile.dev" | bash
export PATH="$PATH":"$HOME/.maestro/bin"
```

### Running E2E Tests

```bash
# Single flow
maestro test .maestro/flows/login-flow.yaml

# All flows
maestro test .maestro/flows/

# With environment variables
APP_ID=com.myapp maestro test .maestro/flows/
```

### Writing Flows

```yaml
appId: ${APP_ID}
---
- launchApp:
    clearState: true
- assertVisible: 'Welcome'
- tapOn:
    id: 'login-button'
- inputText: 'test@example.com'
- tapOn: 'Submit'
- assertVisible: 'Home'
```

## Test IDs Best Practices

Always use `testID` for reliable element selection:

```tsx
// Component
<TouchableOpacity testID="submit-button">
  <Text>Submit</Text>
</TouchableOpacity>

// Jest test
screen.getByTestId("submit-button")

// Maestro test
- tapOn:
    id: "submit-button"
```

## Coverage Requirements

| Type        | Target | Description                    |
| ----------- | ------ | ------------------------------ |
| Unit        | 80%    | Components, hooks, utils       |
| Integration | 70%    | API services, state management |
| E2E         | 100%   | Critical user flows            |

## CI Integration

### GitHub Actions

```yaml
- name: Run Unit Tests
  run: pnpm test --coverage

- name: Run Maestro Tests
  uses: mobile-dev-inc/action-maestro-cloud@v1
  with:
    api-key: ${{ secrets.MAESTRO_CLOUD_API_KEY }}
    app-file: android/app/build/outputs/apk/release/app-release.apk
    flows: .maestro/flows/
```

## Tips

1. **Mock External Dependencies:** Always mock native modules, async storage, etc.
2. **Use Test IDs:** Prefer `testID` over text matching for stability
3. **Keep Tests Fast:** Mock network calls, use fake timers
4. **Test User Behavior:** Focus on what users do, not implementation details
5. **Parallel Maestro Flows:** Use sub-flows for reusable login steps
