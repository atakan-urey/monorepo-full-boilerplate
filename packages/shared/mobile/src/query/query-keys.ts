// ============================================
// Query Key Factory
// ============================================

/**
 * Create type-safe query keys
 *
 * @example
 * ```typescript
 * const userKeys = createQueryKeys('users', {
 *   all: null,
 *   lists: null,
 *   list: (filters: UserFilters) => filters,
 *   details: null,
 *   detail: (id: string) => id,
 * });
 *
 * // Usage
 * userKeys.all // ['users']
 * userKeys.lists // ['users', 'list']
 * userKeys.list({ status: 'active' }) // ['users', 'list', { status: 'active' }]
 * userKeys.details // ['users', 'detail']
 * userKeys.detail('123') // ['users', 'detail', '123']
 * ```
 */
export function createQueryKeys<
  TScope extends string,
  TDefinitions extends Record<string, null | ((...args: unknown[]) => unknown)>,
>(scope: TScope, definitions: TDefinitions) {
  type Keys = {
    [K in keyof TDefinitions]: TDefinitions[K] extends null
      ? readonly [TScope, ...(K extends 'all' ? [] : [K])]
      : TDefinitions[K] extends (...args: infer A) => infer R
        ? (...args: A) => readonly [TScope, K, R]
        : never;
  };

  const keys = {} as Keys;

  for (const key in definitions) {
    const definition = definitions[key];

    if (definition === null) {
      if (key === 'all') {
        (keys as Record<string, unknown>)[key] = [scope] as const;
      } else {
        (keys as Record<string, unknown>)[key] = [scope, key] as const;
      }
    } else {
      (keys as Record<string, unknown>)[key] = (...args: unknown[]) =>
        [scope, key, (definition as (...args: unknown[]) => unknown)(...args)] as const;
    }
  }

  return keys;
}
