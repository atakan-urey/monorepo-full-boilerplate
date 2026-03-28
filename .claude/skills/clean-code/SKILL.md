---
name: clean-code
description: Clean code prensipleri. Kod yazarken kullan. SOLID, dosya limitleri, anti-patterns. Modular, test edilebilir, okunabilir kod standartlari.
---

# Clean Code - Boilerplate Standartlari

## Test Zorunlulugu

Test yazilmadan kod yazilmaz. TDD sureci icin `test-driven-development` skill'ini kullan.

## Temel Prensipler

### SOLID

| Prensip                   | Boilerplate Uygulamasi                  |
| ------------------------- | --------------------------------------- |
| **S**ingle Responsibility | Her dosya tek sorumluluk, max 400 satir |
| **O**pen/Closed           | BaseService/BaseController extension    |
| **L**iskov Substitution   | Interface'ler shared types'da           |
| **I**nterface Segregation | Kucuk, odakli metodlar                  |
| **D**ependency Inversion  | Repository pattern, service injection   |

### Dosya Limitleri

| Tip        | Max Satir | Asim Durumunda         |
| ---------- | --------- | ---------------------- |
| Service    | 400       | Alt-service'lere bol   |
| Controller | 200       | Middleware'lere tasi   |
| Component  | 200       | Alt-component'lara bol |
| Hook       | 100       | Helper hook'lar cikar  |
| Utility    | 100       | Kategorilere ayir      |

## Backend Pattern'leri

### Base Class Kullanimi

Service ve Controller'lar MUTLAKA base class extend etmeli:

- **BaseService** -> Repository injection, CRUD metodlari
- **BaseController** -> Request handling, response formatting
- **Singleton export** -> `export default new XService()`

### Security Whitelist (ZORUNLU)

Controller'larda kullanici kontrollu parametreler icin whitelist tanimla:

- `allowedSortFields` -> Siralama alanlari
- `allowedSearchFields` -> Arama alanlari
- `allowedSelectFields` -> Secilebilir alanlar
- `publicRelations` -> API'den erisilebilir iliskiler

### Type Hints Zorunlu

Tum fonksiyon imzalarinda parametre ve donus tipi belirtilmeli.

## Frontend Pattern'leri

### Component Yapisi

- Props interface'i tanimla (veya @boilerplate/types'dan import et)
- Kucuk, odakli component'lar
- Logic hook'ta, render component'ta
- cn() ile conditional class'lar

### Custom Hook Extraction

150+ satirlik component varsa logic'i hook'a tasi:

- State yonetimi hook'ta
- API cagrilari hook'ta
- Component sadece render

### State Yonetimi

| State Tipi      | Cozum           |
| --------------- | --------------- |
| Server state    | React Query     |
| Global UI state | Zustand         |
| Form state      | React Hook Form |
| Local state     | useState        |

## Anti-Patterns

| YAPMA                 | YAP                | Sebep               |
| --------------------- | ------------------ | ------------------- |
| 400+ satir dosya      | Modullere bol      | Okunabilirlik       |
| Local type definition | @boilerplate/types | Type sync           |
| `any` type            | Somut type         | Type safety         |
| Magic strings         | Constants/Enums    | Refactoring         |
| Nested callbacks      | Async/await        | Okunabilirlik       |
| Props drilling        | Context/store      | Component temizligi |
| `// @ts-ignore`       | Tipi duzelt        | Hidden bugs         |
| Catch-all except      | Spesifik error     | Debug kolayligi     |

## Refactoring Trigger'lari

| Durum                | Aksiyon                        |
| -------------------- | ------------------------------ |
| Dosya > 400 satir    | Service/util/alt-modullere bol |
| Fonksiyon > 50 satir | Extract function               |
| 3+ nested if         | Early return veya guard clause |
| Duplicate code       | Extract common function        |
| 5+ parametre         | Parameter object veya builder  |

## Build Verification (ZORUNLU)

Her degisiklik sonrasi sirayla calistir:

1. `pnpm build` - Full compilation
2. `pnpm typecheck` - Type checking
3. `pnpm lint` - Code quality
4. `pnpm test` - Unit tests

## Checklist

Her dosya icin kontrol et:

- [ ] Max satir limiti icinde
- [ ] Type tanimlari @boilerplate/types'da
- [ ] Base class kullanildi (service/controller)
- [ ] Security whitelist tanimli (controller)
- [ ] Single responsibility
- [ ] Test yazildi
- [ ] Build verification gecti
