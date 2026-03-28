# Maestro E2E Tests

Mobile E2E testing with [Maestro](https://maestro.mobile.dev/).

## Installation

```bash
# macOS
curl -Ls "https://get.maestro.mobile.dev" | bash

# Add to PATH
export PATH="$PATH":"$HOME/.maestro/bin"
```

## Running Tests

```bash
# Single flow
maestro test .maestro/flows/login-flow.yaml

# All flows
maestro test .maestro/flows/

# With specific app
maestro test --app-id com.yourapp.mobile .maestro/flows/
```

## Writing Tests

### Basic Structure

```yaml
appId: com.yourapp.mobile
---
- launchApp
- assertVisible: 'Welcome'
- tapOn: 'Login'
```

### Common Commands

| Command                      | Description                |
| ---------------------------- | -------------------------- |
| `launchApp`                  | Launch the app             |
| `tapOn: "text"`              | Tap element with text      |
| `inputText: "value"`         | Type text                  |
| `assertVisible: "text"`      | Assert text is visible     |
| `assertNotVisible: "text"`   | Assert text is not visible |
| `scroll`                     | Scroll down                |
| `scrollUntilVisible: "text"` | Scroll until text visible  |
| `back`                       | Go back                    |
| `hideKeyboard`               | Hide keyboard              |
| `wait: 2000`                 | Wait 2 seconds             |
| `takeScreenshot: "name"`     | Take screenshot            |

### Test IDs

Use `testID` in React Native for reliable element selection:

```tsx
<Button testID="login-button" title="Login" />
```

```yaml
- tapOn:
    id: 'login-button'
```

## CI Integration

### GitHub Actions

```yaml
- name: Run Maestro Tests
  uses: mobile-dev-inc/action-maestro-cloud@v1
  with:
    api-key: ${{ secrets.MAESTRO_CLOUD_API_KEY }}
    app-file: app.apk
    flows: .maestro/flows/
```

## Test Categories

- `flows/` - Main user flows
- `smoke/` - Quick smoke tests
- `regression/` - Full regression suite

## Best Practices

1. Use `testID` for stable selectors
2. Keep flows short and focused
3. Use sub-flows for reusable steps
4. Add waits for async operations
5. Take screenshots at key points
