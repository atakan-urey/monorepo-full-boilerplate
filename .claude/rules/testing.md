# Testing (CRITICAL)

Core Rule: No code ships without tests. No developer is exempt, including Claude. User should never have to remind.

## Required Levels

- Unit (\*.test.ts) — Every function/service/hook/controller/middleware. Mock: DB, Redis, external API. Happy path + error + edge cases.
- Integration (\*.integration.test.ts) — CRUD, auth, form, data table flows. Backend: Testcontainers. Frontend: real DOM. Mobile: real store + navigation.
- E2E — Frontend: Chrome DevTools MCP. Backend: curl. Mobile: Maestro.

## Test Matrix

- Backend — Unit REQUIRED, Integration REQUIRED, E2E REQUIRED
- Frontend — Unit REQUIRED, Integration REQUIRED, E2E REQUIRED
- Mobile — Unit REQUIRED, Integration REQUIRED, E2E RECOMMENDED
- Shared — Unit REQUIRED, Integration REQUIRED
- Utility — Unit REQUIRED

## Mock Rules

Unit mocks DB, Redis, external/platform APIs. Integration uses real DB (Testcontainers), real DOM, real store. NEVER mock: the function under test, pure utilities.

## E2E Rule

Python Playwright FORBIDDEN. Use Chrome DevTools MCP: navigate_page, take_snapshot, click, fill, fill_form, list_console_messages, list_network_requests, wait_for.

## Config

Backend jest.config.js (unit), jest.config.integration.js (integration). Frontend vitest.config.ts. Mobile jest.config.js. Templates: tests/templates/.

## Coverage

Unit 80%, Integration 70%, E2E critical paths 100%.
