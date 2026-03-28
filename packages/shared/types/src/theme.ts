/**
 * Theme Types
 *
 * Shared theme types for Frontend and Mobile
 */

/**
 * Theme mode preference
 */
export type ThemeMode = 'light' | 'dark' | 'system';

/**
 * MUI-compatible theme color palette names
 */
export type ThemeColor = 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success';

/**
 * Resolved theme (actual applied theme)
 */
export type ResolvedTheme = 'light' | 'dark';

/**
 * Theme color palette
 */
export interface ThemeColors {
  // Primary
  primary: string;
  primaryForeground: string;
  // Secondary
  secondary: string;
  secondaryForeground: string;
  // Background
  background: string;
  foreground: string;
  // Card
  card: string;
  cardForeground: string;
  // Muted
  muted: string;
  mutedForeground: string;
  // Border
  border: string;
  // Input
  input: string;
  ring: string;
  // Destructive
  destructive: string;
  destructiveForeground: string;
  // Success
  success: string;
  successForeground: string;
  // Warning
  warning: string;
  warningForeground: string;
}

/**
 * Complete theme object
 */
export interface Theme {
  mode: ResolvedTheme;
  colors: ThemeColors;
}

/**
 * Theme context state
 */
export interface ThemeContextState {
  theme: Theme;
  themeMode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
}

/**
 * Theme context actions
 */
export interface ThemeContextActions {
  setThemeMode: (mode: ThemeMode) => void;
}

/**
 * Full theme context type
 */
export type ThemeContextType = ThemeContextState & ThemeContextActions;

// --- App Settings & Layout Types ---

/**
 * UI skin variant
 */
export type Skin = 'default' | 'bordered';

/**
 * Layout type for sidebar/navigation
 */
export type LayoutType = 'vertical' | 'collapsed' | 'horizontal';

/**
 * Content width constraint
 */
export type ContentWidth = 'compact' | 'wide';

/**
 * Text direction
 */
export type Direction = 'ltr' | 'rtl';

/**
 * Theme persistence strategy
 */
export type ThemePersistence = 'cookie' | 'localStorage';

/**
 * Application-wide UI settings (persisted in cookie for SSR compatibility)
 */
export interface AppSettings {
  mode: ThemeMode;
  skin: Skin;
  semiDark: boolean;
  layout: LayoutType;
  contentWidth: ContentWidth;
  navbarContentWidth: ContentWidth;
  footerContentWidth: ContentWidth;
  primaryColor?: string;
  direction: Direction;
}

// --- Theme Configuration ---

/**
 * Navbar configuration
 */
export interface NavbarConfig {
  type: 'fixed' | 'static';
  contentWidth: ContentWidth;
  floating: boolean;
  blur: boolean;
}

/**
 * Footer configuration
 */
export interface FooterConfig {
  type: 'fixed' | 'static';
  contentWidth: ContentWidth;
}

/**
 * Application-wide theme configuration (template defaults)
 */
export interface ThemeConfig {
  templateName: string;
  homePageUrl: string;
  settingsCookieName: string;
  mode: ThemeMode;
  skin: Skin;
  semiDark: boolean;
  layout: LayoutType;
  layoutPadding: number;
  contentWidth: ContentWidth;
  compactContentWidth: number;
  navbar: NavbarConfig;
  footer: FooterConfig;
  disableRipple: boolean;
}

/**
 * Primary color preset for theme customizer
 */
export interface PrimaryColorConfig {
  name: string;
  light?: string;
  main: string;
  dark?: string;
}
