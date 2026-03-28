/**
 * Shared Mobile Package
 *
 * @module @boilerplate/shared-mobile
 *
 * Available submodules:
 * - @boilerplate/shared-mobile/forms - Form hook (useZodForm) with Zod validation
 * - @boilerplate/shared-mobile/query - TanStack Query configuration and hooks
 * - @boilerplate/shared-mobile/notifications - Toast notifications
 * - @boilerplate/shared-mobile/animations - Reanimated utilities
 * - @boilerplate/shared-mobile/errors - Error boundary, screen, and crash reporting
 *
 * @example
 * ```typescript
 * // Forms
 * import { useZodForm } from '@boilerplate/shared-mobile/forms';
 *
 * // Query
 * import { MobileQueryProvider, useApiQuery } from '@boilerplate/shared-mobile/query';
 *
 * // Notifications
 * import { ToastProvider, useToast, ToastContainer } from '@boilerplate/shared-mobile/notifications';
 *
 * // Animations
 * import { AnimatedFadeIn, useScale } from '@boilerplate/shared-mobile/animations';
 *
 * // Errors
 * import { ErrorBoundary, ErrorScreen, initCrashReporter } from '@boilerplate/shared-mobile/errors';
 *
 * // Lib utilities
 * import { cn, createApiClient } from '@boilerplate/shared-mobile';
 * ```
 *
 * Note: Auth context and UI components are template-specific.
 * Use the implementations from @boilerplate/expo-template.
 */

// Lib (utilities, axios)
export * from './lib';

// Note: For tree-shaking, import specific modules directly:
// import { useZodForm } from '@boilerplate/shared-mobile/forms';
// import { useToast } from '@boilerplate/shared-mobile/notifications';
// import { AnimatedFadeIn } from '@boilerplate/shared-mobile/animations';
