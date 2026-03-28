# Client-Side Integration Rules (CRITICAL)

These rules apply to ALL frontend (web) and mobile development. Every agent writing client-side code MUST follow them.

---

## 1. Backend-First Development (ZORUNLU)

Client-side kod yazmadan ONCE backend'i oku ve anla.

**Zorunlu Adimlar:**

1. Backend route/controller dosyalarini oku — hangi endpoint'ler mevcut?
2. Backend service dosyalarini oku — is mantigi ne?
3. Shared types'i oku — response/request tipleri ne?
4. SONRA client kodu yaz

**ASLA:** Backend'i okumadan UI olusturma. Backend endpoint'i varsa client MUTLAKA onu kullanmali.

---

## 2. Mock Data YASAKTIR (CRITICAL)

Hardcoded/sahte/placeholder veri kullanimi YASAKTIR. Tek istisna: test dosyalari.

| YASAK | ZORUNLU |
|-------|---------|
| `const users = [{id: 1, name: "Ali"}]` | `const { data: users } = useQuery(fetchUsers)` |
| `const stats = { total: 150, active: 42 }` | `const { data: stats } = useQuery(fetchStats)` |
| `<Select options={[{value: "admin"}]}>` | `<Select options={roles}>` (API'den gelen) |
| `src="/placeholder-image.jpg"` | `src={user.avatarUrl}` (API'den gelen) |
| Sabit koordinat/adres | Backend geocoding API'den gelen |

**Istisna:** Sadece test dosyalarinda (`*.test.ts`, `*.spec.ts`) mock data kullanilabilir.

**"Backend henuz hazir degil" durumu:** Backend endpoint yoksa, ONCE backend endpoint'i olustur, SONRA client'i yaz. Client'i mock data ile "gecici olarak" baslatma — bu "gecici" kalici olur.

---

## 3. Tam API Kapsami (CRITICAL)

Backend'deki TUM endpoint'ler client'a yansitilmali. Secici davranmak YASAKTIR.

**Zorunlu Kontrol:** Client gelistirirken backend controller'larini tara:

- Her GET endpoint → client'ta listeleme/detay sayfasi veya veri cekme hook'u
- Her POST endpoint → client'ta olusturma formu veya aksiyon
- Her PUT/PATCH endpoint → client'ta duzenleme formu veya aksiyon
- Her DELETE endpoint → client'ta silme aksiyonu

**Eksik endpoint varsa:** Raporla ve implement et. Sessizce atlama.

---

## 4. API Service Katmani (ZORUNLU)

Client'ta her backend endpoint icin bir service fonksiyonu olmali. Dogrudan fetch/axios cagrisi component icinde YASAKTIR.

```
Katman Sirasi:
Backend API → API Service (lib/api/*.ts) → React Query Hook (hooks/use-*.ts) → Component
```

**Kurallar:**

- Her endpoint icin ayri service fonksiyonu: `fetchUsers()`, `createUser()`, `updateUser()`, `deleteUser()`
- Base URL environment variable'dan gelir, ASLA hardcoded degil
- Auth token interceptor/middleware uzerinden eklenir, her istekte manuel degil
- Error handling merkezi (interceptor), her service'te tekrar yazilmaz

---

## 5. Hardcoded Deger YASAKTIR (CRITICAL)

Client'tan backend'e gonderilen veriler ASLA hardcoded olmamali.

| YASAK | ZORUNLU |
|-------|---------|
| `userId: "123"` | `userId` token/auth context'ten alinir |
| `role: "admin"` | `role` backend tarafindan atanir, client gondermez |
| `price: 99.99` | `price` backend hesaplar, client gondermez |
| `createdAt: new Date()` | `createdAt` backend olusturur, client gondermez |
| `status: "active"` | `status` backend yonetir |
| `apiKey: "AIza..."` | API key ASLA client'ta bulunmaz |
| `coordinates: {lat: 41.0, lng: 29.0}` | Koordinatlar backend geocoding'den gelir |

**Backend-Authoritative Alanlar (client ASLA gondermez):**

- Zaman damgalari (createdAt, updatedAt)
- Fiyat/tutar hesaplamalari
- Kullanici rolleri ve yetkileri
- Siralama/oncelik degerleri (backend hesaplar)
- Stok/envanter bilgileri

---

## 6. 3. Parti API Proxy Kurali (CRITICAL)

Dis servisler (Google Maps, Stripe, OpenAI, SendGrid, vb.) ASLA dogrudan client'tan cagirilmaz. Backend proxy ZORUNLUDUR.

**Neden:**

- API key'ler client'ta ifsa olur (APK/bundle decompile edilebilir)
- Rate limiting ve maliyet kontrolu backend'de yapilir
- Loglama, audit, cache backend'de merkezi olur
- Client degisiklik yapmadan backend provider degistirebilir

**Dogru Mimari:**

```
YANLIS: Mobile App → Google Maps API (API key client'ta)
DOGRU:  Mobile App → Backend /api/maps/geocode → Google Maps API (API key backend'de)

YANLIS: Web App → Stripe.js (secret key client'ta)
DOGRU:  Web App → Backend /api/payments/intent → Stripe API (secret key backend'de)

YANLIS: Mobile App → OpenAI API (API key client'ta)
DOGRU:  Mobile App → Backend /api/ai/chat → OpenAI API (API key backend'de)
```

**Istisnalar (client-side SDK kullanimi kabul):**

- Stripe.js (sadece publishable key ile, payment element icin) — ama intent olusturma backend'de
- Firebase Auth (client SDK ile login) — ama token dogrulama backend'de
- Google Maps JS SDK (sadece harita gosterimi icin, map key ile) — ama geocoding, directions, places backend'de
- Push notification registration (client'ta token alma) — ama gonderim backend'de

Bu istisnalarda bile: secret/private key ASLA client'ta olmaz.

---

## 7. Dinamik Veri Dogrulamasi

UI'da gosterilen her veri noktasi icin sor: "Bu veri nereden geliyor?"

**Kabul Edilen Kaynaklar:**

- Backend API response'u (React Query/SWR ile)
- Auth context (token'dan parse edilmis kullanici bilgisi)
- URL parametreleri (route params, query strings)
- Kullanicinin o anda girdigi form verisi
- Client-side hesaplama (backend verisinden turetilmis — toplam, filtre, vs.)

**REDDEDILEN Kaynaklar:**

- Hardcoded array/object
- Import edilmis JSON dosyasi (test haric)
- localStorage'dan okunan "cached" veri (tek kaynak olarak — stale data riski)
- Component state'inde initialize edilmis sabit deger

---

## 8. State Management Katmanlari

| Veri Tipi | Yonetim | Ornek |
|-----------|---------|-------|
| Server state | React Query / TanStack Query | Kullanici listesi, siparis detayi |
| Auth state | Auth Context + Secure Storage | Token, kullanici profili |
| UI state | useState / Zustand (kucuk) | Modal acik/kapali, sidebar durumu |
| Form state | React Hook Form + Zod | Form alanlari, validation |
| URL state | Router params / searchParams | Sayfa numarasi, filtre |

**ASLA:** Server state'i Zustand/Redux'ta manuel cache'leme. React Query zaten cache yonetir.

---

## 9. Frontend-Backend Sync Checklist

Backend'de bir endpoint olusturuldugunda veya degistiginde, client tarafinda ZORUNLU adimlar:

### Yeni Endpoint Eklendiyse:

- [ ] `@boilerplate/types`'a request/response tipleri eklendi
- [ ] `lib/api/` altinda service fonksiyonu yazildi
- [ ] `hooks/` altinda React Query hook'u yazildi
- [ ] Ilgili component/page hook'u kullaniyor
- [ ] Error state handle ediliyor (loading, error, empty)
- [ ] Optimistic update gerekiyorsa eklendi

### Endpoint Degistiyse:

- [ ] Shared types guncellendi
- [ ] Service fonksiyonu guncellendi
- [ ] Hook guncellendi (yeni parametreler, vb.)
- [ ] Component guncellendi
- [ ] `pnpm typecheck` gecti (type uyumsuzlugu yok)

---

## 10. Error & Loading State Zorunlulugu

Her API cagrisi icin 4 state ZORUNLUDUR:

| State | UI |
|-------|----|
| Loading | Skeleton veya spinner |
| Success | Gercek veri ile render |
| Error | Kullaniciya anlamli hata mesaji + retry butonu |
| Empty | "Henuz veri yok" + aksiyon onerisi (CTA) |

**ASLA:** Sadece success state'i implement edip digerlirini atlama.
