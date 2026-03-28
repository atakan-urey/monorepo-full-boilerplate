'use client';

/**
 * CASL Ability Context for React
 *
 * Provides ability context throughout the app.
 */

import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import type {
  PermissionAction,
  PermissionSubject,
  PermissionRule,
  AdministratorDto,
} from './ability.types';
import {
  can as canCheck,
  cannot as cannotCheck,
  isSuperAdmin as isSuperAdminCheck,
} from './ability.types';

/**
 * Ability context value
 */
interface AbilityContextValue {
  /** Current administrator */
  administrator: AdministratorDto | null;
  /** Current abilities */
  abilities: PermissionRule[];
  /** Check if user can perform action */
  can: (action: PermissionAction, subject: PermissionSubject) => boolean;
  /** Check if user cannot perform action */
  cannot: (action: PermissionAction, subject: PermissionSubject) => boolean;
  /** Check if user is SuperAdmin */
  isSuperAdmin: () => boolean;
  /** Set abilities from login response */
  setAbilities: (admin: AdministratorDto, abilities: PermissionRule[]) => void;
  /** Clear abilities on logout */
  clearAbilities: () => void;
  /** Check if user is authenticated */
  isAuthenticated: boolean;
}

/**
 * Create context with default values
 */
const AbilityContext = createContext<AbilityContextValue>({
  administrator: null,
  abilities: [],
  can: () => false,
  cannot: () => true,
  isSuperAdmin: () => false,
  setAbilities: () => {},
  clearAbilities: () => {},
  isAuthenticated: false,
});

/**
 * Provider props
 */
interface AbilityProviderProps {
  children: React.ReactNode;
  /** Initial administrator (from stored session) */
  initialAdministrator?: AdministratorDto | null;
  /** Initial abilities (from stored session) */
  initialAbilities?: PermissionRule[];
}

/**
 * Ability Provider Component
 *
 * @example
 * // In App.tsx
 * import { AbilityProvider } from "@boilerplate/shared-frontend/rbac";
 *
 * function App() {
 *   return (
 *     <AbilityProvider>
 *       <Router>
 *         <Routes />
 *       </Router>
 *     </AbilityProvider>
 *   );
 * }
 */
export function AbilityProvider({
  children,
  initialAdministrator = null,
  initialAbilities = [],
}: AbilityProviderProps) {
  const [administrator, setAdministrator] = useState<AdministratorDto | null>(initialAdministrator);
  const [abilities, setAbilitiesState] = useState<PermissionRule[]>(initialAbilities);

  const can = useCallback(
    (action: PermissionAction, subject: PermissionSubject) => {
      return canCheck(abilities, action, subject);
    },
    [abilities],
  );

  const cannot = useCallback(
    (action: PermissionAction, subject: PermissionSubject) => {
      return cannotCheck(abilities, action, subject);
    },
    [abilities],
  );

  const isSuperAdmin = useCallback(() => {
    return isSuperAdminCheck(abilities);
  }, [abilities]);

  const setAbilities = useCallback((admin: AdministratorDto, newAbilities: PermissionRule[]) => {
    setAdministrator(admin);
    setAbilitiesState(newAbilities);
  }, []);

  const clearAbilities = useCallback(() => {
    setAdministrator(null);
    setAbilitiesState([]);
  }, []);

  const value = useMemo(
    () => ({
      administrator,
      abilities,
      can,
      cannot,
      isSuperAdmin,
      setAbilities,
      clearAbilities,
      isAuthenticated: administrator !== null,
    }),
    [administrator, abilities, can, cannot, isSuperAdmin, setAbilities, clearAbilities],
  );

  return <AbilityContext.Provider value={value}>{children}</AbilityContext.Provider>;
}

/**
 * Hook to access ability context
 *
 * @example
 * function UserList() {
 *   const { can, administrator } = useAbility();
 *
 *   if (!can("read", "User")) {
 *     return <AccessDenied />;
 *   }
 *
 *   return <div>Users list...</div>;
 * }
 */
export function useAbility(): AbilityContextValue {
  const context = useContext(AbilityContext);

  if (!context) {
    throw new Error('useAbility must be used within AbilityProvider');
  }

  return context;
}
