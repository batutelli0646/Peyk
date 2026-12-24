# Peyk

Üç uygulama: `musteri/`, `kurye/`, `yonetici/`.

Veritabanı: önce `kurulum.sql`, sonra sırayla `guncelleme-2.sql`, `guncelleme-3.sql`. Mahalle listesi: `mahalle.json` (PTT verisi, @virastack/address paketinden).
Veritabanı güncellemeleri `.github/workflows/veritabani.yml` ile otomatik uygulanır (GitHub gizli ayarı: `SUPABASE_SIFRE`).

## Kurye uygulaması dosyaları
`kurye/app.js` durum ve işlemler, `isler.js` gönderi ekranları, `profil.js` profil/cüzdan/istatistik/ayarlar, `destek.js` yardım yazıları, `harita.js` harita, `havuz.js` açık iş listesi ve harita paneli, `rota.js` yol mesafesi ve rota (Google Routes API açık olmalı). Harita: Google Haritalar (`harita-google.js`; anahtar `https://batutelli0646.github.io/*` ile kısıtlı). Haritadan adres seçme `harita-sec.js`. Veritabanı: `guncelleme-4.sql` ve `guncelleme-5.sql` (teslim alan ad soyad ve fotoğraf), `guncelleme-6.sql` (alımda da aynısı; başvuran kurye işi doğrudan alır). Hiçbir dosya 1000 satırı geçmez.
