export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'auth_access_token',
  REFRESH_TOKEN: 'auth_refresh_token',
  USER_DATA: 'auth_user_data',
  ABILITY_RULES: 'auth_ability_rules',
  THEME_MODE: 'app_theme_mode',
  LANGUAGE: 'app_language',
  ONBOARDING_COMPLETE: 'app_onboarding_complete',
  PUSH_TOKEN: 'push_notification_token',
  DEVICE_ID: 'device_installation_id',
  SESSION_ID: 'auth_session_id',
} as const;

export type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS] | (string & {});
