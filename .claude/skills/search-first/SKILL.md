---
name: search-first
description: Kod yazmadan once mevcut cozumleri ara. Repo, shared packages, npm, MCP, skills, GitHub siralamasiyla. Yeni implementasyon baslarken kullan.
---

# Search-First Protocol

## Kural

Yeni kod yazmadan once mevcut cozumleri tuke et. Tekerlek icat etme.

## Arama Sirasi

| Oncelik | Kaynak          | Nasil                             | Ne Zaman            |
| ------- | --------------- | --------------------------------- | ------------------- |
| 1       | Bu Repo         | Grep/Glob ile benzer pattern ara  | Her zaman           |
| 2       | Shared Packages | @boilerplate/shared-\* kontrol et | Her zaman           |
| 3       | npm Registry    | Maintained paket ara              | Repo'da yoksa       |
| 4       | MCP Tools       | Context7, Figma vb.               | Domain-specific ise |
| 5       | Mevcut Skills   | .claude/skills/ kontrol et        | Pattern-based ise   |
| 6       | GitHub          | Open source implementasyon ara    | Son care            |

## Karar Matrisi

| Sonuc                | Aksiyon                                | Ornek                            |
| -------------------- | -------------------------------------- | -------------------------------- |
| Tam eslesme (repo)   | **Adopt** — import et, kullan          | BaseService'de findAll zaten var |
| Kismi eslesme (repo) | **Extend** — mevcut kodu genislet      | BaseService'e yeni metod ekle    |
| npm paketi var       | **Compose** — harici paketi entegre et | date-fns @boilerplate/utils'den  |
| Hicbir sey yok       | **Build** — sifirdan implement et      | Yeni domain-specific service     |

**Oncelik: Adopt > Extend > Compose > Build**

## Anti-Patterns

| YAPMA                      | YAP                                    | Sebep               |
| -------------------------- | -------------------------------------- | ------------------- |
| CRUD sifirdan yaz          | BaseService/BaseController extend et   | Tekrar, hata riski  |
| Local date utility olustur | @boilerplate/utils import et           | Duplicate code      |
| Custom validation yaz      | @boilerplate/validation (Zod) kullan   | Tutarsizlik         |
| Email service yaz          | @boilerplate/email kullan              | Merkezi yonetim     |
| Local type tanimla         | @boilerplate/types kullan              | Shared types policy |
| Kendi error handler yaz    | shared-backend error middleware kullan | Standartlasma       |

## Checklist

Yeni kod yazmadan once:

- [ ] Repo'da benzer fonksiyonalite grep/glob ile arandi
- [ ] Shared packages kontrol edildi (@boilerplate/shared-\*)
- [ ] npm'de maintained cozum arandi (gerekiyorsa)
- [ ] Mevcut skill'ler kontrol edildi
- [ ] Karar dokumante edildi: Adopt/Extend/Compose/Build + sebep
