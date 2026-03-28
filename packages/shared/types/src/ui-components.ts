/**
 * UI Component Shared Types
 * Pure data interfaces used across frontend and mobile platforms.
 */

import type { ThemeColor } from './theme';

/** Notification item for dropdown displays */
export interface NotificationDropdownItem {
  id: string;
  title: string;
  subtitle: string;
  time: string;
  read: boolean;
}

/** Shortcut item for quick-action grids */
export interface ShortcutItem {
  key: string;
  title: string;
  subtitle: string;
  url?: string;
}

/** User menu item for dropdown navigation */
export interface UserMenuItem {
  key: string;
  label: string;
  href?: string;
}

/** Language option for locale switching */
export interface LanguageOption {
  code: string;
  label: string;
}

/** Card statistics data (horizontal layout) */
export interface CardStatHorizontalData {
  title: string;
  stats: string;
  iconColor?: ThemeColor;
}

/** Card statistics data (vertical layout) */
export interface CardStatVerticalData {
  title: string;
  subtitle: string;
  stats: string;
  iconColor?: ThemeColor;
  chipText?: string;
  chipColor?: ThemeColor;
}
