# Boilerplate Recommendations

Bu dosya, boilerplate kullanılarak proje geliştirme sırasında tespit edilen eksiklikler, iyileştirme önerileri ve geliştirme notlarını içerir.

**Nasıl çalışır:** Claude, proje geliştirme sürecinde boilerplate'te bir eksiklik, tutarsızlık veya iyileştirme fırsatı tespit ettiğinde bu dosyaya yeni bir kayıt ekler. Proje sahibi bu tavsiyeleri takip ederek gelecek projelerde daha stabil bir başlangıç noktası sağlar.

---

## Kayıt Formatı

Her kayıt aşağıdaki formatta eklenir:

```
### [Tarih] Başlık

- **Kategori:** Bug Fix | Enhancement | Missing Feature | DX Improvement | Performance | Security
- **Etkilenen Paket(ler):** packages/...
- **Öncelik:** Critical | High | Medium | Low
- **Proje:** Hangi proje geliştirmesinde tespit edildi

**Sorun/Eksiklik:**
Kısa açıklama.

**Önerilen Çözüm:**
Nasıl düzeltilmesi/eklenmesi gerektiği.

**Workaround (varsa):**
Proje tarafında uygulanan geçici çözüm.
```

---

## Tavsiyeler

### ~~[2026-02-13] Shared paketlerde optional peer dependency'ler DTS build'i kırıyor~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/shared/backend, packages/shared/frontend, packages/shared/mobile
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-16)

**Sorun/Eksiklik:**
`tsup` ile DTS (declaration) build yapılırken, source code'da import edilen optional peer dependency'ler `devDependencies`'de bulunmadığı için `TS2307: Cannot find module` hatası veriyor. CJS ve ESM build başarılı oluyor ancak DTS build başarısız. Etkilenen paketler: prom-client, typeorm, redis, @aws-sdk/s3-request-presigner, stylis-plugin-rtl, react-i18next, react-native, react-native-reanimated, expo-application, expo-device, @react-native-async-storage/async-storage, @react-navigation/native, @react-native-community/netinfo.

**Uygulanan Çözüm:**
Tüm optional peer dependency'ler ilgili paketlerin `devDependencies`'ine eklendi:

- **shared-backend:** 32 optional peer (tümü zaten devDep'teydi)
- **shared-frontend:** `i18next`, `react-i18next`, `stylis-plugin-rtl` eklendi
- **shared-mobile:** `react`, `react-native`, `react-native-reanimated`, `@react-native-async-storage/async-storage`, `@react-native-community/netinfo`, `@react-navigation/native`, `expo-application`, `expo-device`, `expo-linking`, `expo-notifications` eklendi

Ek olarak artık gereksiz hale gelen `@ts-expect-error` direktifleri temizlendi ve yanlış type tanımları (`setBadgeCountAsync: Promise<void>` → `Promise<boolean>`) düzeltildi.

### ~~[2026-02-16] Mongoose model top-level registration boilerplate'te schema override'ı engelliyor~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/shared/backend/src/rbac/mongoose/
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
Boilerplate'in RBAC schema dosyalarında (administrator, role, permission, role-permission) `model()` çağrısı modül import sırasında (top-level) çalışıyor. Proje tarafında farklı bir schema kullanmak istediğinizde, `mongoose.models` registy'sinde boilerplate modeli zaten kayıtlı olduğu için kendi schema'nız register edilemiyor.

**Uygulanan Çözüm:**
Schema dosyalarında `model()` çağrıları `getXxxModel()` factory fonksiyonlarına dönüştürüldü. Factory `mongoose.models` registry'sini kontrol eder — proje kendi modelini önceden register edebilir. Schema'lar export edilir (RoleSchema, PermissionSchema, RolePermissionSchema). Backward-compat için `AdministratorModel` vb. `@deprecated` alias'lar korundu.

### ~~[2026-02-18] expo-template Expo 54 ile uyumsuz versiyon pin'leri~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/mobile/expo-template, packages/shared/mobile
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
expo-template'de react-native 0.83.1, react ^19.2.4, reanimated ~4.2.1 pin'lenmiş ancak Expo SDK 54 farklı versiyonlar bekliyor. shared-mobile'da react-native 0.79.5 ve reanimated 3.17.6 ile major uyumsuzluk var.

**Uygulanan Çözüm:**
expo-template versiyonları Expo SDK 54 uyumlu hale getirildi (react 19.1.0, react-native 0.81.5, reanimated ~4.1.1, screens ~4.16.0, async-storage 2.2.0). shared-mobile devDependencies da aynı şekilde güncellendi.

### ~~[2026-02-18] expo-template'de ekran dosyaları eksik~~ RESOLVED

- **Kategori:** Missing Feature
- **Etkilenen Paket(ler):** packages/mobile/expo-template
- **Öncelik:** High
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
expo-template'de sadece layout dosyaları var, actual ekran dosyaları (login.tsx, index.tsx, profile.tsx) eksik. Auth layout'ta register, forgot-password, verify-otp referansları var ama dosyalar yok.

**Uygulanan Çözüm:**
Minimal placeholder ekranlar eklendi: login.tsx, (tabs)/index.tsx, (tabs)/profile.tsx. Auth layout'tan mevcut olmayan ekran referansları (register, forgot-password, verify-otp) kaldırıldı.

### ~~[2026-02-18] expo-template'de babel.config.js eksik (NativeWind 4)~~ RESOLVED

- **Kategori:** Missing Feature
- **Etkilenen Paket(ler):** packages/mobile/expo-template
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
NativeWind 4, `babel-preset-expo`'nun `jsxImportSource: 'nativewind'` seçeneğiyle yapılandırılmasını zorunlu kılar. babel.config.js dosyası yoktu.

**Uygulanan Çözüm:**
`babel.config.js` oluşturuldu: `jsxImportSource: 'nativewind'` preset config + `react-native-reanimated/plugin`.

### ~~[2026-02-18] Metro singleton resolver'da axios ve koşullu export'lu paketler kırılıyor~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/mobile/expo-template
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
Catch-all singleton resolver, Node.js koşullu export'ları olan paketleri (axios) kırıyor.

**Uygulanan Çözüm:**
metro.config.js'e whitelist tabanlı singleton resolver eklendi. Sadece React/RN ecosystem paketleri (react, react-native, reanimated, safe-area-context, screens, @react-navigation/native, expo, expo-router) whitelist'te. watchFolders ve nodeModulesPaths ile monorepo desteği eklendi.

### ~~[2026-02-18] shared-backend storage subpath tsup entry ve package.json export eksik~~ RESOLVED

- **Kategori:** Missing Feature
- **Etkilenen Paket(ler):** packages/shared/backend
- **Öncelik:** High
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
`@boilerplate/shared-backend/storage` subpath tsup entry ve package.json exports'ta tanımlı değildi.

**Uygulanan Çözüm:**
tsup.config.ts'e `'storage/index': 'src/storage/index.ts'` entry'si, package.json'a `"./storage"` export path'i eklendi. Express de devDependencies'e eklendi (DTS build için).

### ~~[2026-02-18] dashboard-template'de çoklu @types/react versiyonları build kırıyor~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/frontend/dashboard-template
- **Öncelik:** Critical
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
Birden fazla `@types/react` versiyonu SubMenu.tsx ve Link.tsx dosyalarında type hatalarına neden oluyordu.

**Uygulanan Çözüm:**
Root package.json'daki `pnpm.overrides` ile `@types/react: ^19.2.10` ve `@types/react-dom: ^19.2.3` tek versiyona pin'lendi. Sorun artık oluşmuyor.

### ~~[2026-02-18] dashboard-template'de Zod 4 / @hookform/resolvers uyumsuzluğu~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/frontend/dashboard-template
- **Öncelik:** High
- **Proje:** Riskomer
- **Durum:** RESOLVED (2026-02-19)

**Sorun/Eksiklik:**
Zod 4 ile @hookform/resolvers uyumsuzluğu bildirilmişti.

**Uygulanan Çözüm:**
Dashboard template zod ^3.25.0 ve @hookform/resolvers ^5.2.2 kullanıyor — bu versiyonlar uyumlu. Sorun geçerli değil.

### ~~[2026-02-18] global.css import path'i yanlış~~ RESOLVED

- **Kategori:** Bug Fix
- **Etkilenen Paket(ler):** packages/mobile/expo-template
- **Öncelik:** High
- **Proje:** Riskomer
- **Durum:** RESOLVED (doğrulandı, 2026-02-19)

**Sorun/Eksiklik:**
global.css import path'inin yanlış olduğu bildirilmişti.

**Uygulanan Çözüm:**
İncelemede `import '../global.css'` path'inin doğru olduğu tespit edildi. global.css proje kökünde mevcut ve import çalışıyor.
