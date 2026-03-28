# Shared Types Policy (CRITICAL)

ALL type definitions must be in @boilerplate/types. Local type definitions FORBIDDEN.

Submodules: /api, /auth, /error, /form, /notification, /media, /navigation, /realtime, /email, /search, /ai, /data-table, /theme, /ui-components

New type: Create in packages/shared/types/src/, export from index.ts, add export path to package.json, run pnpm --filter @boilerplate/types build.
