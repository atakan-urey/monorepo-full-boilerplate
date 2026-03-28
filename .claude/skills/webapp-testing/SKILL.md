---
name: webapp-testing
description: E2E web application testing using Chrome DevTools MCP. Navigate pages, take snapshots, click elements, fill forms, check console and network. Use when testing frontend functionality, debugging UI, verifying user flows, or running E2E checks against local dev servers.
---

# Web Application Testing

## Chrome DevTools MCP (REQUIRED)

E2E testler icin Chrome DevTools MCP tool'larini kullan. Python Playwright YASAK.

## Kullanilabilir Tool'lar

| Tool                                          | Aciklama                                          |
| --------------------------------------------- | ------------------------------------------------- |
| `mcp__chrome-devtools__navigate_page`         | URL'ye git                                        |
| `mcp__chrome-devtools__take_snapshot`         | Accessibility snapshot al (element ref'leri icin) |
| `mcp__chrome-devtools__take_screenshot`       | Gorunur sayfanin ekran goruntusunu al             |
| `mcp__chrome-devtools__click`                 | Element'e tikla                                   |
| `mcp__chrome-devtools__fill`                  | Input'a yaz                                       |
| `mcp__chrome-devtools__fill_form`             | Birden fazla form alanini doldur                  |
| `mcp__chrome-devtools__press_key`             | Klavye tusu bas                                   |
| `mcp__chrome-devtools__hover`                 | Element uzerine gel                               |
| `mcp__chrome-devtools__evaluate_script`       | JavaScript calistir                               |
| `mcp__chrome-devtools__list_console_messages` | Konsol mesajlarini getir                          |
| `mcp__chrome-devtools__list_network_requests` | Network isteklerini getir                         |
| `mcp__chrome-devtools__get_network_request`   | Tek network isteginin detayi                      |
| `mcp__chrome-devtools__get_console_message`   | Tek konsol mesajinin detayi                       |
| `mcp__chrome-devtools__wait_for`              | Element/metin bekle                               |
| `mcp__chrome-devtools__list_pages`            | Acik sayfalari listele                            |
| `mcp__chrome-devtools__new_page`              | Yeni sayfa ac                                     |
| `mcp__chrome-devtools__select_page`           | Sayfa sec                                         |
| `mcp__chrome-devtools__close_page`            | Sayfa kapat                                       |

## E2E Test Akisi

### 1. Sayfayi ac

`mcp__chrome-devtools__navigate_page` ile hedef URL'ye git.

### 2. Sayfa durumunu kontrol et

`mcp__chrome-devtools__take_snapshot` ile accessibility tree'yi al. Element `ref` degerlerini buradan ogren. Gorsel dogrulama icin `mcp__chrome-devtools__take_screenshot` kullan.

### 3. Etkilesim yap

`mcp__chrome-devtools__click`, `mcp__chrome-devtools__fill`, `mcp__chrome-devtools__fill_form` ile element'lerle etkilesim kur. Her tool icin `ref` degeri zorunlu — bunu snapshot'tan al.

### 4. Sonucu dogrula

Tekrar snapshot veya screenshot ile beklenen durumu dogrula. `mcp__chrome-devtools__list_console_messages` ile hata kontrolu yap. `mcp__chrome-devtools__list_network_requests` ile API cagrilarini dogrula.

## Senaryo-Bazli Test Kurallari (KRITIK)

"Calistirdim, baktim oldu" KABUL EDILMEZ. Test senaryosu, implement edilen ozellige ozel olmali:

| Gelistirme Tipi | Test Senaryosu                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------- |
| Yeni sayfa      | Sayfa aciliyor mu, icerik dogru mu, navigation calisiyor mu                                       |
| Form            | Valid input -> basarili submit, invalid input -> hata mesaji, bos field -> validation             |
| CRUD            | Create -> listede gorunuyor mu, Update -> degisiklik yansidi mi, Delete -> listeden kaldirildi mi |
| Auth            | Login basarili, yanlis sifre hata, logout calisiyor                                               |

## Hata Ayiklama

Sorun olursa sirasiyla:

1. `mcp__chrome-devtools__list_console_messages` ile JS hatalarini kontrol et
2. `mcp__chrome-devtools__list_network_requests` ile basarisiz API cagrilarini kontrol et
3. `mcp__chrome-devtools__take_screenshot` ile gorunen durumu incele
4. `mcp__chrome-devtools__take_snapshot` ile DOM yapisini kontrol et

## Onkosullar

E2E test oncesi asagidakilerin calistigini dogrula:

- Backend: `pnpm dev:api` (port 3001)
- Frontend: `pnpm dev:web` (port 3000)

## Test Dogrulama Checklist

- [ ] Sayfa yuklendi (navigate basarili)
- [ ] Beklenen element'ler var (snapshot ile dogrula)
- [ ] Form submission calisiyor (API response dogru)
- [ ] Console error yok (list_console_messages ile kontrol)
- [ ] Network request'ler basarili (list_network_requests ile kontrol)
- [ ] Edge case'ler test edildi (validation error, empty state)
