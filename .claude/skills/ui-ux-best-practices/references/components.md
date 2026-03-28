# Component Definitions

Detayli bilesen tanimlari, varyantlari ve state'leri.

## Butonlar (Glassmorphism / Modern)

### Varyantlar

| Varyant       | Gorunum                                                 | Kullanim                    |
| ------------- | ------------------------------------------------------- | --------------------------- |
| **Primary**   | Yari seffaf marka rengi + backdrop-blur + subtle border | Ana CTA, form submit        |
| **Secondary** | Beyaz/acik yari seffaf + blur + ince border             | Ikincil aksiyonlar          |
| **Ghost**     | Transparan, sadece hover'da arka plan belirir           | Ucuncul, navigasyon ici     |
| **Danger**    | Yari seffaf kirmizi + blur                              | Silme, tehlikeli aksiyonlar |
| **Icon-only** | Kare, sadece ikon, ghost davranisi                      | Toolbar, kompakt alanlar    |

### Glassmorphism Ozellikleri

```
background: rgba(marka-rengi, 0.15)
backdrop-filter: blur(12px)
border: 1px solid rgba(255, 255, 255, 0.18)
box-shadow: shadow-sm
transition: all 200ms ease
```

### Boyutlar

| Boyut | Height | Padding (h) | Font Size | Ikon Size |
| ----- | ------ | ----------- | --------- | --------- |
| `sm`  | 32px   | 12px        | 13px      | 16px      |
| `md`  | 40px   | 16px        | 14px      | 18px      |
| `lg`  | 48px   | 24px        | 16px      | 20px      |

### State'ler

- **Default:** Yukardaki stiller
- **Hover:** Background opacity +10%, shadow-md'ye gecis, subtle scale(1.01)
- **Active/Pressed:** Background opacity +20%, scale(0.98)
- **Disabled:** Opacity 0.5, cursor not-allowed, blur efekti azalir
- **Loading:** Icerik fade-out, spinner fade-in (smooth gecis)

**DO:** Primary buton sayfada tek olmali. Birden fazla CTA varsa digerleri secondary.
**DON'T:** Ghost butonlara destructive aksiyon verme.

---

## Kartlar (Elevated / Shadow)

### Varyantlar

| Varyant         | Gorunum                                           | Kullanim                     |
| --------------- | ------------------------------------------------- | ---------------------------- |
| **Default**     | Beyaz zemin, `shadow-md`, `radius-md`             | Standart icerik karti        |
| **Interactive** | Default + hover'da `shadow-lg` + translateY(-2px) | Tiklanabilir kartlar         |
| **Highlighted** | Sol/ust kenarda marka rengi accent border         | One cikan, secili            |
| **Glass**       | Yari seffaf + blur + ince border                  | Overlay kartlari, hero uzeri |

### Kart Anatomisi

```
+---------------------------+
| [Thumbnail / Visual]       | <- Opsiyonel, ust kisim
+---------------------------+
| Padding: space-6 (24px)   |
|                            |
| Baslik (bold)              |
| space-2 (8px)              |
| Aciklama (muted)           |
| space-4 (16px)             |
| Meta bilgi / Tags          |
| space-4 (16px)             |
| [Aksiyonlar]               |
+---------------------------+
```

**DO:** Kart padding tutarli olmali.
**DON'T:** Kartin icinde kart (nesting) yapma.

---

## Formlar ve Input'lar

### Ana Formlar — Outlined Stil

```
border: 1px solid rgba(0,0,0,0.15)
border-radius: radius-md (8px)
padding: space-3 (12px) space-4 (16px)
background: transparent
```

### Arama / Filtre Alanlari — Filled Stil

```
border: none
border-radius: radius-md (8px)
padding: space-3 (12px) space-4 (16px)
background: rgba(0,0,0,0.04)  // light tema
background: rgba(255,255,255,0.08)  // dark tema
```

### Input State'leri

| State    | Gorunum                                       |
| -------- | --------------------------------------------- |
| Default  | Gri border / filled arka plan                 |
| Focus    | Marka rengi border (2px), subtle ring glow    |
| Error    | Kirmizi border, altinda error mesaji (inline) |
| Disabled | Opacity 0.5, arka plan daha acik              |
| Readonly | Border yok, plain text gibi gorunur           |

### Label Yerlesimi

- **Ana formlar:** Label ustte, input ile `space-2` (8px) bosluk
- **Compact alanlar:** Placeholder yeterli, label opsiyonel
- **Required gosterimi:** Label yaninda kirmizi `*` veya "(gerekli)" metni

**DO:** Error mesajini input'un hemen altinda goster.
**DON'T:** Placeholder'i label yerine kullanma (accessibility sorunu).

---

## Modal / Dialog

### Boyutlar

| Boyut | Max Width | Kullanim                          |
| ----- | --------- | --------------------------------- |
| `sm`  | 400px     | Onay dialoglari, basit formlar    |
| `md`  | 560px     | Standart formlar, detay gosterimi |
| `lg`  | 720px     | Karmasik formlar, coklu adim      |
| `xl`  | 960px     | Genis icerik, tablo, preview      |

### Davranis

- **Acilma:** Overlay fade-in (150ms) + modal scale(0.95 -> 1) + fade-in (200ms)
- **Kapanma:** ESC tusu, overlay tiklama, X butonu
- **Scroll:** Body bolumu scroll olur, header/footer sabit kalir
- **Overlay:** `rgba(0,0,0,0.5)` arka plan, scroll kilitli

**DO:** Modal acikken arka plan scroll'unu kilitle.
**DON'T:** Modal icinde modal acma.

---

## Data Table

### Ozellikler

- **Satir yuksekligi:** 44px (kompakt, power-user-friendly)
- **Header:** Sticky, sort gostergesiyle, bold
- **Hover:** Satir arka plani subtle highlight
- **Secim:** Checkbox ile coklu secim, toplu aksiyon bar'i belirsin
- **Pagination:** Sayfa numaralari veya infinite scroll
- **Empty state:** Tablo yerine centered illustration + CTA

**DO:** Tarih verilerini relative goster ("2 saat once"), hover'da tam tarih tooltip.
**DON'T:** 7+ sutun gosterme. Fazla sutunu "..." menusu veya detay paneline tasi.

---

## Ikonlar (Filled / Solid)

- **Stil:** Filled/solid ikonlar (SF Symbols, Heroicons Solid, Phosphor Fill)
- **Boyutlar:** 16px (inline), 20px (buton ici), 24px (navigasyon), 32px (feature ikon)
- **Renk:** Metin rengiyle ayni veya muted. Aksan rengi sadece aktif/secili durumda.
- **Tutarlilik:** Proje boyunca tek bir ikon seti. Karistirma.

---

## Toast / Bildirimler

- **Konum:** Sag ust, sidebar'dan sonra
- **Animasyon:** Sagdan slide-in (200ms ease-out), 3sn sonra fade-out
- **Stacking:** Ust uste max 3 toast, 4. geldiginde en eski kapanir
- **Turler:** Success (yesil), Error (kirmizi), Info (mavi), Warning (turuncu)
- **Yapi:** Ikon + kisa metin (max 2 satir) + opsiyonel action link
- **Kapatma:** Otomatik (3-5sn) veya hover'da X butonu belirsin

---

## Empty State

- **Illustrasyon:** 120-160px, proje mood'una uygun
- **Baslik:** Bold, kisa. Ne eksik oldugunu soyle.
- **Aciklama:** Muted renk, 1-2 satir. Ne yapmasi gerektigini soyle.
- **CTA:** Primary buton, aksiyona yonlendiren.
- **Tutarlilik:** Tum bos durumlar ayni layout pattern'ini takip eder.
