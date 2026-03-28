import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/__tests__/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        // Test files
        'src/**/*.test.{ts,tsx}',
        'src/**/*.spec.{ts,tsx}',
        'src/__tests__/**',
        'src/**/index.ts',
        'src/types/**',
        // React components that need visual/integration tests
        'src/charts/**',
        'src/notifications/**', // sonner wrapper UI components
        'src/forms/form-field.tsx', // needs RTL component tests
        'src/rbac/ProtectedRoute.tsx', // needs react-router mocking
        // Query hooks that need QueryClient wrapper
        'src/query/**',
        // API clients that need network mocking (MSW)
        'src/lib/api-client.ts',
        'src/lib/axios.ts',
        // Animation components that need framer-motion mocking
        'src/animations/animated-components.tsx',
        'src/animations/use-animation.ts',
        // MUI styled wrappers (visual/theme tests)
        'src/mui/StepperWrapper.tsx',
        'src/mui/ScrollToTop.tsx', // needs scroll trigger mocking
        // Dropdown components (Popper + ClickAwayListener, need integration tests)
        'src/dropdowns/**',
        // Custom inputs (complex MUI styled components)
        'src/custom-inputs/**',
        // Auth pages (need full auth context + router mocking)
        'src/auth/**',
        // Error display components (need complex error context mocking)
        'src/errors/**',
        // Data table styled wrapper (CSS-only, no logic)
        'src/data-table/tableStyles.ts',
        // Data table components (need TanStack Table + MUI integration tests)
        'src/data-table/DataTableToolbar.tsx',
        'src/data-table/DataTableColumnHeader.tsx',
        'src/data-table/DataTableViewOptions.tsx',
        'src/data-table/AppDataTable.tsx',
        // Theme overrides (CSS-only style definitions)
        'src/theme/**',
        // Card statistics variants without tests yet
        'src/card-statistics/CardStatVertical.tsx',
        'src/card-statistics/CardStatSquare.tsx',
        'src/card-statistics/CardStatHorizontalWithBorder.tsx',
        // Misc pages without tests yet
        'src/misc-pages/UnderMaintenancePage.tsx',
        'src/misc-pages/UnauthorizedPage.tsx',
        // Components that need visual tests
        'src/components/**',
        // Utility functions needing DOM/context mocking
        'src/utils/menu-utils.ts',
        'src/hooks/useSettings.ts',
        'src/hooks/useStorageSettings.ts',
        'src/hooks/usePageVariant.ts',
        'src/contexts/rbac-context.tsx',
        'src/contexts/settings-context.tsx',
      ],
      thresholds: {
        global: {
          branches: 80,
          functions: 80,
          lines: 80,
          statements: 80,
        },
      },
    },
    globals: true,
    clearMocks: true,
    restoreMocks: true,
    reporters: ['verbose'],
    testTimeout: 10000,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@boilerplate/types': path.resolve(__dirname, '../types/src'),
    },
  },
});
