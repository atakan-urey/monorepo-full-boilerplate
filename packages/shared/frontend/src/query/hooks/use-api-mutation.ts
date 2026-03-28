import {
  useMutation,
  UseMutationOptions,
  UseMutationResult,
  useQueryClient,
  QueryKey,
} from '@tanstack/react-query';

// ============================================
// Types
// ============================================

export interface ApiMutationOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown,
> extends UseMutationOptions<TData, TError, TVariables, TContext> {
  /** Query keys to invalidate on success */
  invalidateKeys?: QueryKey[];
  /** Query keys to invalidate on error */
  invalidateOnError?: QueryKey[];
}

// ============================================
// Hook
// ============================================

/**
 * Typed wrapper around useMutation with common patterns
 *
 * @example
 * ```tsx
 * import { useApiMutation } from '@boilerplate/shared-frontend/query';
 * import { createUser, CreateUserInput, User } from '../api/users';
 *
 * function CreateUserForm() {
 *   const mutation = useApiMutation({
 *     mutationFn: createUser,
 *     invalidateKeys: [['users']],
 *     onSuccess: (data) => {
 *       console.log('User created:', data.id);
 *     },
 *   });
 *
 *   const handleSubmit = (data: CreateUserInput) => {
 *     mutation.mutate(data);
 *   };
 *
 *   return (
 *     <form onSubmit={handleSubmit}>
 *       {mutation.isPending && <Spinner />}
 *       {mutation.error && <Error message={mutation.error.message} />}
 *       ...
 *     </form>
 *   );
 * }
 * ```
 */
export function useApiMutation<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TContext = unknown,
>({
  invalidateKeys,
  invalidateOnError,
  onSuccess,
  onError,
  ...options
}: ApiMutationOptions<TData, TError, TVariables, TContext>): UseMutationResult<
  TData,
  TError,
  TVariables,
  TContext
> {
  const queryClient = useQueryClient();

  return useMutation<TData, TError, TVariables, TContext>({
    onSuccess: async (...args) => {
      // Invalidate specified queries
      if (invalidateKeys?.length) {
        await Promise.all(
          invalidateKeys.map((key) => queryClient.invalidateQueries({ queryKey: key })),
        );
      }

      // Call original onSuccess
      await onSuccess?.(...args);
    },
    onError: async (...args) => {
      // Invalidate on error if specified
      if (invalidateOnError?.length) {
        await Promise.all(
          invalidateOnError.map((key) => queryClient.invalidateQueries({ queryKey: key })),
        );
      }

      // Call original onError
      await onError?.(...args);
    },
    ...options,
  });
}

// ============================================
// Optimistic Update Hook
// ============================================

export interface OptimisticMutationOptions<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TQueryData = unknown,
> extends Omit<ApiMutationOptions<TData, TError, TVariables, TQueryData>, 'onMutate'> {
  /** Query key to update optimistically */
  queryKey: QueryKey;
  /** Function to compute optimistic data */
  getOptimisticData: (variables: TVariables, currentData: TQueryData | undefined) => TQueryData;
}

/**
 * Mutation with built-in optimistic updates
 *
 * @example
 * ```tsx
 * const mutation = useOptimisticMutation({
 *   mutationFn: updateTodo,
 *   queryKey: ['todos'],
 *   getOptimisticData: (variables, todos) =>
 *     todos?.map(t => t.id === variables.id ? { ...t, ...variables } : t),
 * });
 * ```
 */
export function useOptimisticMutation<
  TData = unknown,
  TError = Error,
  TVariables = void,
  TQueryData = unknown,
>({
  queryKey,
  getOptimisticData,
  onError,
  onSettled,
  ...options
}: OptimisticMutationOptions<TData, TError, TVariables, TQueryData>) {
  const queryClient = useQueryClient();

  return useApiMutation<TData, TError, TVariables, TQueryData>({
    ...options,
    onMutate: async (variables) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey });

      // Snapshot current value
      const previousData = queryClient.getQueryData<TQueryData>(queryKey);

      // Optimistically update
      const optimisticData = getOptimisticData(variables, previousData);
      queryClient.setQueryData(queryKey, optimisticData);

      return previousData as TQueryData;
    },
    onError: (...args) => {
      const context = args[2];
      // Rollback on error
      if (context !== undefined) {
        queryClient.setQueryData(queryKey, context);
      }
      onError?.(...args);
    },
    onSettled: (...args) => {
      // Refetch after mutation
      queryClient.invalidateQueries({ queryKey });
      onSettled?.(...args);
    },
  });
}
