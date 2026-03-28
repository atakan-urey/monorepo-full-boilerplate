# Platform Patterns

Dashboard, landing page, mobile app ve AI chat panel icin detayli pattern'ler.

## Dashboard Patterns

### Layout

```
+----------------------------------------------+
| Topbar (64px): Logo | Search | Notif | Avatar |
+------------+---------------------------------+
|            |                                 |
| Sidebar    |        Content Area             |
| (240px)    |   (padding: 24px)               |
|            |                                 |
| - Nav      |   KPI Cards (4 adet, row)       |
|   groups   |   Charts (Grid 2x2)             |
| - Active   |   Recent Table                  |
|   state    |   Quick Actions                 |
| - Collapse |                                 |
+------------+---------------------------------+
```

### Sidebar

- **Genislik:** 240px (acik), 64px (collapsed, sadece ikonlar)
- **Collapse:** Toggle butonu veya kenar drag
- **Aktif item:** Filled ikon + marka rengi arka plan (subtle) + bold metin
- **Badge:** Sag tarafta sayi badge'i
- **Hover:** Hafif arka plan degisimi (200ms ease)
- **Gruplar:** Divider veya kucuk label ile ayrilmis bolumler
- **Alt bolum:** Profil, ayarlar — sidebar'in en altinda

### Responsive Sidebar

- **Desktop (>1024px):** Acik sidebar
- **Tablet (768-1024px):** Collapsed sidebar (sadece ikon)
- **Mobil (<768px):** Sidebar gizli, hamburger menu ile overlay acilir

### Topbar

- Yukseklik: 64px, sticky
- Search: topbar'da veya content area'da
- User avatar + dropdown: profil, ayarlar, cikis
- Notification bell + badge count
- Breadcrumb veya page title

### KPI Card'lar

- 4 adet yan yana (responsive: 2x2 tablet, 1x4 mobile)
- Icerik: icon (tonal bg) + ana deger (h4 bold) + label (body2 muted) + trend (% + arrow)
- Subtle shadow, `radius-md` (8px)

### Data Table

- Server-side pagination, sorting, search
- Toolbar: search (left) + filter/column toggle/export (right) + "+ Ekle" CTA
- Status: tonal chip (success=aktif, default=pasif, warning=beklemede, error=iptal)
- Pagination: "1-10 of 100" + prev/next + per-page selector

### Detail Page

- 9/12 + 3/12 grid, sidebar sticky (top: 80px)
- Tab navigation: scroll tabs veya hover dropdown tabs
- Info tab: two-column key-value pairs

### Form Patterns

| Aksiyon     | Pattern              | Layout                                 |
| ----------- | -------------------- | -------------------------------------- |
| Create      | Full-page stepper    | Step 1: Ana bilgiler, Step 2: Detaylar |
| Edit        | Modal dialog (md-lg) | Tek form, cancel/save                  |
| Inline edit | Click-to-edit        | Table cell veya info row               |

---

## Web Landing Page Patterns

### Hero (Above the Fold)

- Navbar: sticky, backdrop-filter:blur(10px), transparent -> solid on scroll
- Headline: net, fayda odakli (ozellik degil, sonuc anlat)
- CTA: 1 primary (filled, kontrast renk) + 1 secondary (outlined/ghost)
- Section spacing: `space-16` (64px) veya daha fazla
- Scroll animasyonlari: Fade-in + translateY on viewport entry
- CTA tekrari: Hero + mid-page + pre-footer
- Social proof: Logo carousel, testimonial, metrik counter

### Section Patterns

| Section      | Layout                           | Icerik                           |
| ------------ | -------------------------------- | -------------------------------- |
| Features     | 3-4 card grid veya alternating   | Icon + baslik + aciklama         |
| Social proof | Logo bar + testimonial carousel  | "500+ firma guveniyor"           |
| How it works | 3 step horizontal                | Numara + icon + aciklama         |
| Pricing      | 3 kolon, ortadaki vurgulu        | Fiyat + ozellikler + CTA         |
| FAQ          | Accordion                        | Soru-cevap, schema.org markup    |
| CTA          | Tam genislik, kontrast arka plan | Son cagri + form/button          |
| Footer       | 4 kolon + alt satir              | Linkler, sosyal medya, copyright |

### Responsive

| Breakpoint     | Genislik    | Layout                        |
| -------------- | ----------- | ----------------------------- |
| xs (mobile)    | <600px      | Tek kolon, hamburger menu     |
| sm (tablet)    | 600-899px   | 2 kolon grid                  |
| md (desktop)   | 900-1199px  | 3 kolon grid                  |
| lg (wide)      | 1200-1535px | Tam layout                    |
| xl (ultrawide) | >=1536px    | max-width: 1440px, ortalanmis |

---

## Mobile App Patterns

### Layout

- Status Bar (system) -> Header (56px) -> Content Area (scrollable) -> Bottom Tab Bar (83px + safe area)
- Content: Card-based, 16px horizontal padding

### Tab Bar

- Max 5 item. Fazlasi "More" tabi altina.
- Aktif: Filled ikon + marka rengi + label bold
- Inaktif: Muted renk
- Safe area: iOS notch ve home indicator alanina dikkat

### Interaction Patterns

| Pattern         | Kullanim               | UX Notu                        |
| --------------- | ---------------------- | ------------------------------ |
| Pull-to-refresh | Liste/feed guncelleme  | Haptic feedback ekle           |
| Bottom sheet    | Filtre, aksiyon menusu | Half-screen default            |
| FAB             | Primary create action  | Sag alt, 56px, scroll'da gizle |
| Swipe           | Liste item aksiyonlari | Sol/sag farkli aksiyonlar      |
| Long press      | Context menu           | iOS: haptic, Android: ripple   |

### Bottom Sheet (Snap Points)

- **%25 (peek):** Baslik ve ozet gorunur
- **%50 (half):** Standart icerik gorunumu
- **%90 (full):** Tam ekran, scroll edilebilir. Kapat butonu belirir.
- **Kapatma:** Asagi swipe veya X butonu

### Glassmorphism Bottom Sheet

```
background: rgba(255, 255, 255, 0.85)  // light
background: rgba(30, 30, 30, 0.85)     // dark
backdrop-filter: blur(20px)
border-radius: radius-xl radius-xl 0 0
box-shadow: shadow-xl
```

### Mobil Genel Kurallar

- **Touch target:** Minimum 44x44px
- **Safe areas:** Notch, dynamic island, home indicator padding
- **Keyboard:** Input focus'ta smooth scroll, klavye ustunde submit butonu
- **Card radius:** 12-16px (mobilde daha yuvarlak)

---

## AI Chat Panel (Copilot Pattern)

### Konum ve Yapi

- Ana icerik solda, AI panel sagda (360px varsayilan, 280-480px arasi resize)
- **Acma:** Sag ustte AI butonu veya kisayol (Cmd+J)
- **Kapama:** X butonu, ESC, veya tekrar AI butonuna tiklama
- **Mobilde:** Bottom sheet olarak acilir (snap: %50, %90)
- **Z-Index:** 45

### Chat Mesaj Yapisi

- **Kullanici:** Saga yasli, marka rengi arka plan, beyaz metin
- **AI Yaniti:** Sola yasli, streaming efekti, markdown render (kod blogu, tablo, liste)
- **Aksiyonlar:** Her AI yanitinda "Kopyala" butonu, kod blogunda syntax highlight + dil etiketi

### AI Input Alani

- **[+] Buton:** Dosya ekleme, ekran paylasma, context ekleme
- **Input:** Auto-resize (max 5 satir), sonra scroll
- **Gonder:** Enter veya buton, Shift+Enter yeni satir
- **Loading state:** Input disabled, gonder butonu spinner olur

### AI UX Kurallari

**DO:**

- AI yaniti gelirken kullanicinin scroll etmesine izin ver
- Uzun yanitlarda "Devamini goster" ile kisaltma yap
- Context'i goster: "Bu sayfadaki verilere gore..." gibi prefixler
- Hata durumunda net mesaj + retry butonu

**DON'T:**

- AI paneli acikken ana icerigin kullanilabilirligini bozma
- Otomatik olarak AI panelini acma (kullanici acmali)
- Streaming sirasinda input'u gizleme
