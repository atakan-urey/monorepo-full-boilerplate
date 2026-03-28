/**
 * Zustand-based Ability Store & Hook
 *
 * Provides reactive permission state for React Native apps.
 * Uses Zustand instead of React Context for better performance
 * and simpler integration with existing store patterns.
 */

import { create } from 'zustand';
import type { PermissionRule, PermissionAction, PermissionSubject } from './ability';
import {
  can as canCheck,
  cannot as cannotCheck,
  isSuperAdmin as isSuperAdminCheck,
} from './ability';

interface AbilityState {
  abilities: PermissionRule[];
}

interface AbilityActions {
  setAbilities: (abilities: PermissionRule[]) => void;
  clearAbilities: () => void;
}

export type AbilityStore = AbilityState & AbilityActions;

/**
 * Zustand store for permission rules
 *
 * @example
 * ```typescript
 * // Set abilities after login
 * useAbilityStore.getState().setAbilities(loginResponse.abilities);
 *
 * // Clear on logout
 * useAbilityStore.getState().clearAbilities();
 * ```
 */
export const useAbilityStore = create<AbilityStore>((set) => ({
  abilities: [],
  setAbilities: (abilities) => set({ abilities }),
  clearAbilities: () => set({ abilities: [] }),
}));

/**
 * Convenience hook for permission checking
 *
 * @example
 * ```typescript
 * function UserList() {
 *   const { can, isSuperAdmin } = useAbility();
 *
 *   if (!can('read', 'User')) {
 *     return <AccessDenied />;
 *   }
 *
 *   return (
 *     <View>
 *       {isSuperAdmin() && <AdminBadge />}
 *       <FlatList ... />
 *     </View>
 *   );
 * }
 * ```
 */
export function useAbility() {
  const abilities = useAbilityStore((s) => s.abilities);
  const setAbilities = useAbilityStore((s) => s.setAbilities);
  const clearAbilities = useAbilityStore((s) => s.clearAbilities);

  return {
    abilities,
    can: (action: PermissionAction, subject: PermissionSubject) =>
      canCheck(abilities, action, subject),
    cannot: (action: PermissionAction, subject: PermissionSubject) =>
      cannotCheck(abilities, action, subject),
    isSuperAdmin: () => isSuperAdminCheck(abilities),
    setAbilities,
    clearAbilities,
  };
}
