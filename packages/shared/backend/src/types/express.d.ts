// Express Request augmentations are declared in their respective source files:
// - user?: AuthUser → middlewares/authenticate.ts
// - locale, localeSource, t → i18n/i18n.middleware.ts
// This ensures the augmentations are included in compiled output (tsup).
export {};
