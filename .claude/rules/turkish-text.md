# Turkish Text & Character Rules (CRITICAL)

All user-facing text in code MUST use proper Turkish characters. ASCII transliteration is FORBIDDEN.

## Characters

| Wrong | Correct |
|-------|---------|
| i/I   | ı/İ (where applicable) |
| o/u   | ö/ü (where applicable) |
| c/s/g | ç/ş/ğ (where applicable) |

## Examples

| WRONG (ASCII)     | CORRECT (Turkish)    |
|-------------------|----------------------|
| Kullanicilar      | Kullanıcılar         |
| Ayarlar           | Ayarlar (already OK) |
| Urunler           | Ürünler              |
| Giris Yap         | Giriş Yap            |
| Cikis             | Çıkış                |
| Olustur           | Oluştur              |
| Duzenle           | Düzenle              |
| Goruntuле        | Görüntüle            |
| Ozet              | Özet                 |
| Istatistikler     | İstatistikler        |
| Bildirimler       | Bildirimler (OK)     |
| Dosya Yukle       | Dosya Yükle          |
| Sifre             | Şifre                |
| Mesajlar          | Mesajlar (OK)        |

## Scope

This rule applies to ALL code output:

- UI labels, menu items, button text, page titles
- Placeholder text, tooltips, error messages
- i18n translation files (tr.json, tr.ts)
- Database seed data (Turkish content)
- Test fixtures with Turkish text
- Comments in Turkish (if written in Turkish)
- Figma design text layers
- Mobile app strings

## Encoding

- All source files MUST be UTF-8
- Never use HTML entities for Turkish characters in JSX — use the actual character
- Database columns storing Turkish text must use UTF-8 collation
