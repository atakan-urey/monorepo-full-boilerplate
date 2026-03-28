import type { ThemeConfig, AppSettings } from '@boilerplate/types';

export const themeConfig: ThemeConfig = {
  // TODO: Replace 'AppName' with your application name
  templateName: 'AppName',
  homePageUrl: '/',
  settingsCookieName: 'app-settings',
  mode: 'system',
  skin: 'default',
  semiDark: false,
  layout: 'vertical',
  layoutPadding: 24,
  contentWidth: 'compact',
  compactContentWidth: 1440,
  navbar: { type: 'fixed', contentWidth: 'compact', floating: true, blur: true },
  footer: { type: 'static', contentWidth: 'compact' },
  disableRipple: false,
};

/** Default AppSettings derived from ThemeConfig */
export const defaultSettings: AppSettings = {
  mode: themeConfig.mode,
  skin: themeConfig.skin,
  semiDark: themeConfig.semiDark,
  layout: themeConfig.layout,
  contentWidth: themeConfig.contentWidth,
  navbarContentWidth: themeConfig.navbar.contentWidth,
  footerContentWidth: themeConfig.footer.contentWidth,
  primaryColor: '#7367F0',
  direction: 'ltr',
};
