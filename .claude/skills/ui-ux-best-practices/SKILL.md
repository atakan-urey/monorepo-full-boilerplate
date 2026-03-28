---
name: ui-ux-best-practices
description: Modern SaaS dashboard, web landing page ve mobil uygulama UI/UX best practices. Layout, hiyerarsi, renk, tipografi, etkilesim ve erisilebilirlik kurallari. Tum projelerde kullanilabilir. Figma MCP workflow'lariyla uyumludur. Yeni sayfa/ekran tasarlarken, design system olustururken, Figma'dan koda cevirirken, UI/UX review yaparken kullan.
---

# UI/UX Best Practices & Design System

Proje-agnostik UI/UX rehberi ve design system. Dashboard, landing page ve mobil uygulama gelistirmede referans olarak kullanilir.

## Felsefe

- **Dengeli Minimalizm:** Stripe tarzi — bilgi hiyerarsisi boslugu yonetir
- **Modern Derinlik:** Glassmorphism butonlar, elevated kartlar, katmanli shadow
- **Amacli Hareket:** Her animasyonun bir nedeni var. Sus icin animasyon yapilmaz
- **Senaryo Esnekligi:** Cekirdek kurallar sabittir. Renk, tipografi proje presetlerine gore degisir
- **AI-Native:** Her projede AI chat panel entegrasyonu dusunulmeli

---

## 1. Core Design Tokens

### Spacing (4px Base Grid)

Tum bosluklar 4px'in katlari olmalidir.

| Token      | Deger | Kullanim                                |
| ---------- | ----- | --------------------------------------- |
| `space-1`  | 4px   | Ikon-metin arasi, inline elemanlar      |
| `space-2`  | 8px   | Ic padding (chip, badge), tight gruplar |
| `space-3`  | 12px  | Input ic padding, kucuk kart padding    |
| `space-4`  | 16px  | Standart kart padding, bilesenler arasi |
| `space-6`  | 24px  | Kart ic padding (standart), section gap |
| `space-8`  | 32px  | Section'lar arasi bosluk                |
| `space-12` | 48px  | Page-level section gap                  |
| `space-16` | 64px  | Hero alanlari, buyuk nefes bosluklari   |

### Border Radius

| Token         | Deger  | Kullanim                        |
| ------------- | ------ | ------------------------------- |
| `radius-sm`   | 6px    | Badge, chip, kucuk elemanlar    |
| `radius-md`   | 8px    | Input, buton, kart (varsayilan) |
| `radius-lg`   | 12px   | Modal, buyuk kart, panel        |
| `radius-xl`   | 16px   | One cikan kart, hero bilesen    |
| `radius-full` | 9999px | Avatar, pill-shape etiketler    |

### Shadow / Elevation

| Token       | Deger                          | Kullanim                       |
| ----------- | ------------------------------ | ------------------------------ |
| `shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)`   | Subtle ayrisma, hover state    |
| `shadow-md` | `0 4px 12px rgba(0,0,0,0.08)`  | Kartlar, dropdown trigger      |
| `shadow-lg` | `0 8px 24px rgba(0,0,0,0.12)`  | Modal, popover, floating panel |
| `shadow-xl` | `0 16px 48px rgba(0,0,0,0.16)` | Dropdown menu, command palette |

Shadow seviyesi = elemanin z-index katmani. Sayfa ustunde duran elemanlar daha guclu shadow alir.

### Z-Index Katmanlari

| Katman   | Z-Index | Elemanlar                       |
| -------- | ------- | ------------------------------- |
| Base     | 0       | Sayfa icerigi                   |
| Raised   | 10      | Sticky header, floating buton   |
| Dropdown | 20      | Dropdown menu, popover          |
| Overlay  | 30      | Modal backdrop, sidebar overlay |
| Modal    | 40      | Modal, dialog, slide-over       |
| AI Panel | 45      | AI chat sidebar                 |
| Toast    | 50      | Toast bildirimleri              |

---

## 2. Tipografi

### Scale (Modular, 1.125-1.250)

| Seviye  | Boyut   | Agirlik | Kullanim                         |
| ------- | ------- | ------- | -------------------------------- |
| h1      | 38-46px | 500-700 | Hero headline, sayfa basligi     |
| h2      | 28-38px | 500-600 | Section basligi                  |
| h3      | 22-28px | 500-600 | Card basligi                     |
| h4      | 18-24px | 500     | Widget basligi, KPI degeri       |
| body1   | 14-16px | 400     | Ana body text                    |
| body2   | 12-14px | 400     | Tablo, secondary text            |
| caption | 11-13px | 400     | Timestamp, yardimci metin        |
| button  | 14-16px | 500     | Button text, textTransform: none |

**Kurallar:** Font yukleme: `preconnect` + `font-display: swap`. Minimum 14px (desktop), 16px (mobil). Line height: heading 1.2-1.4, body 1.5-1.6. Max satir uzunlugu: 60-80 karakter.

---

## 3. Renk Sistemi

### Palet Yapisi

```
Primary     -> Marka rengi, ana aksiyonlar, navigation highlight
Secondary   -> Ikincil aksiyonlar, subtle vurgular
Success     -> Aktif, tamamlanmis, olumlu
Warning     -> Beklemede, dikkat gerektiren
Error       -> Hata, iptal, silme, tehlikeli
Info        -> Bilgilendirme, notr vurgu
```

### Text Hierarchy

| Seviye    | Opacity | Kullanim                        |
| --------- | ------- | ------------------------------- |
| Primary   | 90%     | Basliklar, body text, degerler  |
| Secondary | 70%     | Etiketler, caption, placeholder |
| Disabled  | 40%     | Disabled text, hint text        |

### State Layers

| State    | Opacity | Kullanim                 |
| -------- | ------- | ------------------------ |
| Hover    | 8%      | Background hover         |
| Focus    | 16%     | Focus ring background    |
| Selected | 16%     | Selected item background |
| Pressed  | 24%     | Active/pressed state     |
| Disabled | 38%     | Disabled element         |

### Dark Mode

Renk paletinin tum seviyeleri dark mode'da otomatik ayarlanmali. Semantik renkler hafif desature. Tema gecisi: smooth (200ms transition).

---

## 4. Animasyon

### Sure Standartlari

| Sure      | Deger | Kullanim             |
| --------- | ----- | -------------------- |
| `instant` | 100ms | Hover, focus ring    |
| `fast`    | 200ms | Buton state, tooltip |
| `normal`  | 300ms | Modal, panel gecisi  |
| `slow`    | 500ms | Sayfa gecisi         |

**DO:** Hover/focus animate et, modal/panel smooth ac, skeleton pulse, liste stagger giris (50ms arayla).
**DON'T:** Scroll-jacking, 500ms'den uzun animasyon, anlamsiz bounce, `prefers-reduced-motion`'i gormezden gelme.

---

## 5. Evrensel UI/UX Prensipleri

### Visual Hierarchy

- **Boyut:** Onemli ogeler daha buyuk (KPI > label > aciklama)
- **Agirlik:** Bold basliklar (500-700), regular body (400)
- **Renk:** Primary action'lar primary renk, secondary gri tonlar
- **Spacing:** Iliskili ogeler yakin (8px), gruplar arasi uzak (24-32px)

### Gestalt Prensipleri

| Prensip    | Uygulama                                                       |
| ---------- | -------------------------------------------------------------- |
| Proximity  | Iliskili form alanlarini gruplayin, gruplar arasi 24px+ bosluk |
| Similarity | Ayni tip ogeler ayni stilde                                    |
| Continuity | F-pattern veya Z-pattern yonlendirme                           |
| Closure    | Card/container ile ogeleri sinirla                             |

### Progressive Disclosure

- Ilk gorunumde en kritik bilgi, detaylar expand/tab/modal ile
- Form'larda stepper: her adimda 5-7 alan
- Tablo'larda varsayilan 5-7 kolon, geri kalani toggle ile

### Erisilebilirlik (WCAG AA)

- Renk kontrast: minimum 4.5:1 (text), 3:1 (large text, icons)
- Touch target: minimum 44x44px (mobil), 32x32px (desktop)
- Tum interaktif ogelerde focus indicator
- Renk tek basina anlam tasimamali (renk + ikon + text)
- `aria-label` tum icon-only butonlarda
- Keyboard navigation: Tab sirasi mantikli, Escape ile modal kapatma
- `prefers-reduced-motion` destegi

---

## 6. Genel Kurallar

### Asla Yapma

- Kartin icinde kart (1+ derinlik)
- Modal icinde modal
- 7'den fazla tablo sutunu (mobil'de 3-4 max)
- Birden fazla primary buton ayni ekranda
- Placeholder'i label yerine kullanma
- Toast'ta uzun paragraflar
- Scroll-jacking
- Farkli ikon kutuphanelerini karistirma
- 500ms'den uzun UI animasyonlari
- Font boyutunda 12px'in altina dusme

### Daima Yap

- Her state'i tasarla: default, hover, active, focus, disabled, loading, error, empty
- Relative zaman goster (2 saat once), hover'da mutlak zaman
- Destructive aksiyonlarda onay iste
- Form submit sonrasi feedback goster (toast veya inline)
- Uzun listelerde arama/filtreleme sun
- Mobilde bottom sheet, desktop'ta modal/panel
- Skeleton loading kullan (spinner yerine)
- Truncation'da tooltip ile tam metni goster

---

## 7. Figma Workflow

### Akis

```
1. Design System Sayfasi Olustur (Figma'da tek sayfa)
   -> Token'lar, component'ler, renkler, tipografi, logo
2. Proje Layout'unu Belirle
   -> Sidebar, topbar, grid, padding — tum ekranlarda SABIT
3. Ekranlari Uret
   -> Design system component'lerinden instance kullan
4. Code Connect
   -> Figma component -> Kod component mapping
5. Screenshot Dogrulama
   -> Layout tutarliligi, token uyumu kontrolu
```

### Layout Tutarliligi (CRITICAL)

Ayni proje icindeki tum ekranlar ayni master layout'u kullanir:

- Sidebar yapisi tum ekranlarda ayni
- Topbar tum ekranlarda ayni
- Content area padding tum ekranlarda ayni
- Grid sistemi ve breakpoint'ler sabit
- Farkli ekranlarda farkli layout kullanmak YASAKTIR

---

## 8. Her Projede Kontrol Et

- [ ] Renk kontrasti WCAG AA (metin: 4.5:1, buyuk metin: 3:1)
- [ ] Touch target'lar minimum 44x44px (mobil)
- [ ] Focus state'ler tum interaktif elemanlarda
- [ ] Loading state'ler tanimli (skeleton, spinner, progress)
- [ ] Error state'ler tanimli (form hatalari, API hatalari, bos durumlar)
- [ ] Dark/Light tema gecisi smooth (200ms transition)
- [ ] Spacing token'lari tutarli (keyfi deger yok)
- [ ] Tipografi skalasi tutarli (max 5-6 farkli boyut)
- [ ] Ikon stili tutarli (tek kutuphane)
- [ ] Animasyonlar `prefers-reduced-motion` dinliyor

---

## Reference Dokumanlar

Detayli bilesen, platform ve preset rehberleri icin:

- `references/components.md` — Buton, kart, form, modal, tablo, ikon detaylari ve state'leri
- `references/platform-patterns.md` — Dashboard layout, landing page sections, mobile patterns, AI chat panel
- `references/presets.md` — SaaS, E-Ticaret, Sosyal, Landing proje presetleri (renk, tipografi, ozel kurallar)
