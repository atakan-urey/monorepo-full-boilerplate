---
name: lessons-learned
description: Hata kayıt ve öğrenme metodolojisi. Hata çözüldüğünde kullan. CLAUDE.md'yi günceller, pattern'leri dokümante eder, aynı hataların tekrarını önler.
---

# Lessons Learned - Hata Kayıt Sistemi

## Amaç

Claude'un aynı hataları tekrarlamaması için:

1. Hatanın kaynağını anlama (root cause)
2. Çözümü dokümante etme
3. Pattern olarak kaydetme
4. CLAUDE.md'yi güncelleme

## Hata Tespit Akışı

```
Hata Oluştu
    |
    v
[CATEGORIZE] Hata tipini belirle
    |
    v
[ANALYZE] Root cause bul
    |
    v
[SOLVE] Çözümü uygula
    |
    v
[TEST] Regression test yaz
    |
    v
[DOCUMENT] CLAUDE.md'ye kaydet
    |
    v
[SCAN] Benzer yerleri kontrol et
```

## Hata Kategorileri

### 1. TypeScript Strict Mode Hataları

| Belirti                                  | Root Cause                      | Çözüm                            | Pattern                                   |
| ---------------------------------------- | ------------------------------- | -------------------------------- | ----------------------------------------- |
| TS2412/TS2375 exactOptionalPropertyTypes | Optional prop'a undefined atama | Conditional spreading kullan     | `...(val !== undefined && { prop: val })` |
| TS4111 index signature                   | Dot notation erişim             | Bracket notation kullan          | `obj['prop']`                             |
| TS2307 module not found                  | Optional peer dependency        | Dynamic import + ts-expect-error | Async function içinde import              |

### 2. Test Hataları

| Belirti                | Root Cause                        | Çözüm                                  | Pattern                       |
| ---------------------- | --------------------------------- | -------------------------------------- | ----------------------------- |
| Test beklentisi yanlış | Fonksiyon davranışı tahmin edildi | Implementasyonu oku, sonucu hesapla    | Önce kodu oku, sonra test yaz |
| Mock data type hatası  | Strict mode uyumsuzluk            | Type assertion veya conditional spread | `as Type` veya spread pattern |

### 3. Build Hataları

| Belirti               | Root Cause           | Çözüm                    | Pattern                    |
| --------------------- | -------------------- | ------------------------ | -------------------------- |
| DTS generation hatası | Type export eksik    | Type'ı export et         | Index.ts'den export        |
| Unused variable       | Placeholder değişken | Underscore prefix + void | `const _x = val; void _x;` |

### 4. Integration Hataları

| Belirti              | Root Cause                     | Çözüm               | Pattern                                  |
| -------------------- | ------------------------------ | ------------------- | ---------------------------------------- |
| API response uyumsuz | Backend-frontend type sync yok | Shared types kullan | @boilerplate/types                       |
| Cache stale          | Write sonrası invalidate yok   | CRUD'da cache sync  | Create → set, Update/Delete → invalidate |

## CLAUDE.md Kayıt Formatı

Hata çözüldüğünde `CLAUDE.md` dosyasının `Lessons Learned` bölümüne ekle:

```markdown
| Tarih      | Hata                   | Çözüm            | Dosya        |
| ---------- | ---------------------- | ---------------- | ------------ |
| YYYY-MM-DD | [Kısa hata açıklaması] | [Doğru yaklaşım] | [dosya/path] |
```

## Root Cause Analiz Teknikleri

### 5 Whys

```
Problem: Build hatası alınıyor
Why 1: DTS generation başarısız
Why 2: Type export edilmedi
Why 3: Index.ts'den export unutuldu
Why 4: Yeni dosya eklendi ama index güncellenmedi
Why 5: Checklist takip edilmedi
ROOT CAUSE: Dosya ekleme checklist'i eksik
```

## Pattern Tanıma Kuralları

| Durum                       | Aksiyon                                        |
| --------------------------- | ---------------------------------------------- |
| 3+ kez aynı hata            | CLAUDE.md'ye kaydet, utility fonksiyon oluştur |
| Farklı dosyalarda aynı hata | Ortak pattern çıkar, dokümante et              |
| Build verification'da hata  | TypeScript Strict Mode bölümünü güncelle       |

## Checklist

Hata çözüldüğünde:

- [ ] Root cause belirlendi (tahmin değil, kanıtlandı)
- [ ] Çözüm uygulandı
- [ ] Regression test yazıldı
- [ ] CLAUDE.md güncellendi (Lessons Learned tablosu)
- [ ] Pattern tanımlandı (3+ tekrar için)
- [ ] Benzer yerler tarandı (aynı hata başka yerde var mı?)
- [ ] Build verification geçti (build → typecheck → lint → test)

## Boilerplate Özel Pattern'ler

### Type Ekleme Pattern'i

```
HATALI YAKLAŞIM:
1. Type'ı dosyaya ekle
2. Bitti san

DOĞRU YAKLAŞIM:
1. packages/shared/types/src/ altında type ekle
2. Index.ts'den export et
3. Package.json'a export path ekle (gerekirse)
4. pnpm --filter @boilerplate/types build
5. Kullanan pakette import et
```

### Base Class Kullanım Pattern'i

```
HATALI YAKLAŞIM:
1. Service/Controller sıfırdan yaz
2. CRUD logic tekrarla

DOĞRU YAKLAŞIM:
1. BaseService/BaseController extend et
2. Constructor'da super() çağır
3. Singleton export et
4. Security whitelist'leri tanımla
```

---

## Confidence Scoring

Her hata kaydina confidence puani ata:

| Puan | Anlami                               | Ne Zaman                           |
| ---- | ------------------------------------ | ---------------------------------- |
| 0.3  | Ilk gozlem, duruma bagli olabilir    | Hata ilk kez goruldu               |
| 0.5  | 2-3 kez goruldu, muhtemelen pattern  | Farkli dosyalarda tekrar           |
| 0.7  | Dogrulanmis pattern, guvenilir kural | Cozum tutarli calisiyor            |
| 0.9  | Birden fazla projede kanitlanmis     | Evrensel TypeScript/Node.js kurali |

### Confidence Guncelleme Kurallari

- Yeni hata kaydi → 0.3 ile basla
- Ayni hata tekrar goruldugunde → 0.5'e yukselt
- Cozum 3+ kez tutarli calistiginda → 0.7'ye yukselt
- Farkli projede de gecerli oldugunda → 0.9'a yukselt ve scope'u `universal` yap

### Scope Yonetimi

- `boilerplate` — Bu monorepo altyapisina ozel pattern'ler (base class, shared types vb.)
- `project:<name>` — Belirli bir proje kopyanina ozel (template'den turetilmis)
- `universal` — Tum TypeScript/Node.js projelerde gecerli

Kural: Cross-project contamination'i onlemek icin scope'u dogru belirle. React pattern'i Go projesine tasinmaz.
