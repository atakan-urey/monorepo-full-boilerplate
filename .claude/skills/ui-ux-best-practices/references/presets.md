# Proje Presetleri

Her preset, core kurallarin uzerine eklenen renk, tipografi ve mood katmanidir. Core kurallar (spacing, radius, shadow, layout, bilesen yapilari) degismez.

## SaaS / Dashboard Preset

**Mood:** Profesyonel, guvenilir, verimli
**Referanslar:** Linear, Mercury, Vercel

| Token            | Light               | Dark                   |
| ---------------- | ------------------- | ---------------------- |
| `bg-primary`     | #FFFFFF             | #0A0A0A                |
| `bg-secondary`   | #F8F9FA             | #141414                |
| `bg-tertiary`    | #F1F3F5             | #1E1E1E                |
| `text-primary`   | #111111             | #EEEEEE                |
| `text-secondary` | #6B7280             | #9CA3AF                |
| `accent`         | #2563EB (Mavi)      | #3B82F6                |
| `accent-subtle`  | rgba(37,99,235,0.1) | rgba(59,130,246,0.15)  |
| `border`         | rgba(0,0,0,0.08)    | rgba(255,255,255,0.08) |
| `success`        | #16A34A             | #22C55E                |
| `error`          | #DC2626             | #EF4444                |
| `warning`        | #D97706             | #F59E0B                |

**Tipografi:** Inter veya system-ui. Heading Semi-bold (600). Body Regular (400), 14px base. Monospace: JetBrains Mono.

**Ozel Kurallar:** Sidebar her zaman acik (desktop), data table kompakt, breadcrumb aktif. Status badge: dot + text.

---

## E-Ticaret / Marketplace Preset

**Mood:** Guvenilir, kesfettiren, donusum odakli
**Referanslar:** Shopify, Airbnb, Stripe Checkout

| Token            | Light                | Dark                   |
| ---------------- | -------------------- | ---------------------- |
| `bg-primary`     | #FFFFFF              | #111111                |
| `bg-secondary`   | #FAFAFA              | #1A1A1A                |
| `text-primary`   | #1A1A1A              | #F5F5F5                |
| `text-secondary` | #737373              | #A3A3A3                |
| `accent`         | #18181B (Siyah/Notr) | #FAFAFA                |
| `accent-cta`     | #E11D48 (Rose)       | #FB7185                |
| `border`         | rgba(0,0,0,0.06)     | rgba(255,255,255,0.06) |
| `success`        | #15803D              | #4ADE80                |
| `error`          | #B91C1C              | #F87171                |
| `sale`           | #DC2626              | #EF4444                |

**Tipografi:** Plus Jakarta Sans veya DM Sans. Heading Bold (700), tracking tight. Body Regular (400), 15px base. Fiyat: tabular nums, semi-bold.

**Ozel Kurallar:** Urun kartlari gorsel dominant (%60-70). Fiyat gosterimi: indirimde ustu cizili eski fiyat + renkli yeni fiyat. Checkout: stepper ustte, tek sutun. Sepet: sag slide-over panel. Guven sinyalleri: guvenli odeme badge, iade politikasi, rating yildizlari. Filtre: sol sidebar (desktop), bottom sheet (mobil).

---

## Sosyal / Community Preset

**Mood:** Samimi, enerjik, baglayici
**Referanslar:** Discord, Threads, Luma

| Token            | Light                | Dark                   |
| ---------------- | -------------------- | ---------------------- |
| `bg-primary`     | #FFFFFF              | #0F0F10                |
| `bg-secondary`   | #F9FAFB              | #18181B                |
| `text-primary`   | #18181B              | #F4F4F5                |
| `text-secondary` | #71717A              | #A1A1AA                |
| `accent`         | #7C3AED (Mor)        | #A78BFA                |
| `accent-subtle`  | rgba(124,58,237,0.1) | rgba(167,139,250,0.15) |
| `border`         | rgba(0,0,0,0.06)     | rgba(255,255,255,0.06) |
| `online`         | #22C55E              | #4ADE80                |
| `mention`        | #FDE68A (background) | rgba(253,230,138,0.15) |

**Tipografi:** Satoshi veya General Sans. Heading Bold (700). Body Regular (400), 15px base.

**Ozel Kurallar:** Feed: tek sutun, infinite scroll, pull-to-refresh. Avatar: yuvarlak, online indicator. Mesajlasma: sol liste + sag chat (desktop), full page chat (mobil). Reaction: emoji picker, hover'da hizli reaction bar. Real-time: typing indicator, "yeni mesajlar" banner.

---

## Landing / Marketing Preset

**Mood:** Etkileyici, guvenilir, aksiyona yonlendiren
**Referanslar:** Stripe, Linear, Resend, Framer

| Token             | Light                                               | Dark                     |
| ----------------- | --------------------------------------------------- | ------------------------ |
| `bg-primary`      | #FFFFFF                                             | #000000                  |
| `bg-secondary`    | #FAFAFA                                             | #0A0A0A                  |
| `bg-hero`         | Gradient (projeye ozel)                             | Gradient (projeye ozel)  |
| `text-primary`    | #0A0A0A                                             | #FAFAFA                  |
| `text-secondary`  | #525252                                             | #A3A3A3                  |
| `accent`          | Projeye ozel marka rengi                            | Projeye ozel marka rengi |
| `accent-gradient` | `linear-gradient(135deg, accent, accent-secondary)` | Ayni                     |

**Tipografi:** Clash Display, Cabinet Grotesk veya projeye ozel display font. Hero heading: Extra-bold (800), 48-72px, tracking tight. Body: Regular (400), 16-18px, line-height 1.6-1.7. CTA text: Semi-bold (600).

**Ozel Kurallar:** Hero: full viewport height, gradient/gorsel arka plan. Navigasyon: sticky ust bar, transparent -> solid on scroll. Section spacing: `space-16`+ , bol nefes. Scroll animasyonlari: fade-in + translateY on viewport entry. Social proof: logo carousel, testimonial kartlari. CTA tekrari: her 2-3 section'da bir. Footer: genis, linkler kolonlar halinde, newsletter CTA.
