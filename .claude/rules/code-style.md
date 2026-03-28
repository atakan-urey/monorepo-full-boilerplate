# Code Style

TypeScript 5.8+ strict mode. camelCase variables/functions, PascalCase classes/types. Max 400 lines/file. Named exports only. No unused imports/variables.

Patterns: NestJS modules (@Module, @Controller, @Injectable), Base class inheritance (BaseService, NestBaseController), Guards for auth, Interceptors for logging/metrics, Pipes for validation, Filters for error handling. Singleton, Factory, Repository.

File Naming: Components PascalCase.tsx, Hooks use-kebab-case.ts, Utils kebab-case.ts, Types kebab-case.types.ts, Tests \*.test.ts.

Frontend: Zustand (global state), React Query (server state), React Hook Form + Zod. MUI: sx prop + CSS variables var(--mui-palette-...). Tailwind: cn() utility.

---

## TypeScript Strict Mode (CRITICAL)

exactOptionalPropertyTypes: true + full strict mode. To prevent build errors:

- Optional prop assignment — Wrong: { userId: val } (val may be undefined). Right: ...(val !== undefined && { userId: val })
- Object cleanup — Wrong: obj.prop = undefined. Right: delete (obj as { prop?: T }).prop
- Header/query/env access — Wrong: req.headers.authorization. Right: req.headers['authorization']
- Optional peer dep — Wrong: Normal import. Right: Dynamic import + @ts-expect-error
- Unused variable — Wrong: const x = val. Right: const \_x = val; void \_x;
- Generic flexibility — Wrong: Strict generics. Right: Record<string, Fn<any, any>> + eslint-disable
