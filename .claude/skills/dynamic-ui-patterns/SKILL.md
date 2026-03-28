---
name: dynamic-ui-patterns
description: Frontend ve mobil uygulamalarda dinamik UI pattern'leri, step-based flow'lar ve performans odakli yapi icin rehber. Wizard pattern, layout-content separation, state machine yaklasimi ve lazy loading stratejileri. Multi-step form, checkout, onboarding akisi tasarlarken kullan.
---

# Dynamic UI Patterns

Frontend ve mobil uygulamalarda dinamik, performansli ve bakimi kolay UI yapilari icin rehber.

## Temel Prensipler

1. **Centralization** — Tekrar eden her sey merkezi bir yerde tanimlanmali
2. **Layout-Content Separation** — Layout sabit, icerik dinamik
3. **State Machine** — Kompleks akislar icin state'ler ve gecisler acikca tanimlanmali
4. **Performance-First** — Ilk yuklemede gerekli olani yukle, gerisini lazy load et

---

## Wizard Pattern

Kullaniciyi adim adim bir surecten geciren UI pattern'i.

### Temel Bilesenler

| Bilesen             | Sorumluluk                                          |
| ------------------- | --------------------------------------------------- |
| Flow Container      | Tum akisi sarar, state yonetimi, navigation logic   |
| Step Components     | Her adim ayri component, kendi validation'i var     |
| Progress Indicator  | Tamamlanan, aktif, bekleyen adimlari gosterir       |
| Navigation Controls | Ileri/Geri butonlari, validation sonrasi ileri izni |

### State Machine Yaklasimi

Kompleks akislar icin state'ler ve gecisler acikca tanimlanmali.

**State Tanimlama:**

- Her olasi durum bir state
- `idle`, `step1`, `step2`, `processing`, `completed`, `error`

**Gecis Kurallari:**

- Hangi state'ten hangisine gecilebilir?
- Gecis kosullari neler?
- Side effect'ler neler?

**Ornek:**

```
States: searchingDestination → selectingPickup → confirmingRide → waitingForDriver → onTrip → rating → completed
Any state → searchingDestination (cancelled)
```

### Veri Akisi Secenekleri

| Secenek       | Kullanim                         | Uygun Durum                |
| ------------- | -------------------------------- | -------------------------- |
| Lifted State  | Container'da, props/callback ile | Basit akislar              |
| Context/Store | Flow-specific context            | Kompleks akislar           |
| URL State     | Kritik state URL'de              | Bookmark'lanabilir akislar |

### Navigation Handling

**Ileri:** Validation gecti mi? Gerekli veriler toplandi mi?
**Geri:** Veri kaybi uyarisi gerekli mi? Onceki state korundu mu?
**Cikis:** Onay modali, unsaved changes uyarisi, draft kaydetme

### Error Handling

| Hata Tipi  | Yaklasim                                                   |
| ---------- | ---------------------------------------------------------- |
| Validation | Adim icinde goster, sonraki adima gecisi engelle           |
| API        | Processing state'inde yakala, error state'e gec, retry sun |
| Network    | Offline detection, retry mechanism, draft auto-save        |

---

## Layout-Content Separation

Layout (chrome) degismez, icerik (content) degisir.

**Layout:** Header, Sidebar, Footer, Breadcrumb, Background
**Content:** Sayfa icerigi, form'lar, liste/grid'ler, detail view'lar

### Platform Uygulamasi

| Platform     | Layout                                     | Content                |
| ------------ | ------------------------------------------ | ---------------------- |
| Next.js      | `app/layout.tsx`, `app/(group)/layout.tsx` | `app/page.tsx`         |
| React Vite   | `<Layout>` wrapper component               | Route child components |
| React Native | `NavigationContainer`, `Stack.Navigator`   | `Screen` components    |

### Shared Layout State

Layout ve content arasinda paylasilan state (sidebar open/close, theme, user info) Context veya Zustand ile yonetilmeli.

---

## Karar Kriterleri

### Conditional Rendering vs Route-Based

| Kriter                 | Conditional | Route-Based  |
| ---------------------- | ----------- | ------------ |
| URL degismeli mi?      | Hayir       | Evet         |
| Bookmark'lanabilir mi? | Hayir       | Evet         |
| Back button davranisi  | Sayfa ici   | Onceki route |
| SEO onemli mi?         | Hayir       | Evet         |

### Lazy Load vs Eager Load

| Kriter                           | Lazy  | Eager |
| -------------------------------- | ----- | ----- |
| Ilk render'da gorunur mu?        | Hayir | Evet  |
| Kullanici etkilesimi sonrasi mi? | Evet  | Hayir |
| Dosya boyutu buyuk mu?           | Evet  | Hayir |
| Kritik path'te mi?               | Hayir | Evet  |

---

## Centralization Rehberi

### Ne zaman merkezilestir?

- Iki veya daha fazla yerde kullaniliyor
- Degisme olasiligi var
- Test edilmesi gereken logic iceriyor

### Ne zaman merkezilestirme?

- Sadece bir yerde kullanilacak
- Cok spesifik, genel kullanim yok
- Overhead fazla (over-engineering)

### Dizin Yapisi

```
src/
├── components/
│   ├── ui/          # Temel UI (Button, Input, Modal)
│   ├── common/      # Ortak (Header, Footer, Loading)
│   └── [domain]/    # Domain-specific
├── hooks/           # Custom hooks (use-kebab-case.ts)
├── lib/utils/       # Utility functions
├── constants/       # Sabitler
└── store/           # Global state (Zustand)
```

### Re-export Pattern

Her dizin icin `index.ts` ile clean export:

```typescript
// components/index.ts
export * from './ui';
export * from './common';

// Import kullanimi
import { Button, Input } from '@/components';
import { useAuth, useForm } from '@/hooks';
```

### Anti-Patterns

- **Premature Abstraction:** Henuz tekrar yokken merkezilestirme
- **God Components:** Her seyi yapan dev component
- **Prop Drilling Hell:** Cok derin prop gecisi — Context/composition kullan
- **Duplicate Constants:** Ayni deger birden fazla dosyada

---

## Quick Checklist

Yeni bir akis tasarlarken:

- [ ] Hangi state'ler var? Tanimla.
- [ ] State gecisleri neler? Mapping yap.
- [ ] Layout sabit mi, icerik mi degisiyor?
- [ ] Progress indicator gerekli mi?
- [ ] Back navigation nasil calisacak?
- [ ] Veri step'ler arasinda nasil aktarilacak?
- [ ] Hangi component'ler lazy load edilebilir?
- [ ] Hangi component'ler zaten var, reuse edilebilir?
- [ ] Mevcut hook veya util var mi?
