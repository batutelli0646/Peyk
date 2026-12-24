# Peyk

Üç uygulama: `musteri/`, `kurye/`, `yonetici/`.

Veritabanı: önce `kurulum.sql`, sonra sırayla `guncelleme-2.sql`, `guncelleme-3.sql`. Mahalle listesi: `mahalle.json` (PTT verisi, @virastack/address paketinden).
Veritabanı güncellemeleri `.github/workflows/veritabani.yml` ile otomatik uygulanır (GitHub gizli ayarı: `SUPABASE_SIFRE`).

## Kurye uygulaması dosyaları
`kurye/app.js` durum ve işlemler, `isler.js` gönderi ekranları, `profil.js` profil/cüzdan/istatistik/ayarlar, `destek.js` yardım yazıları, `harita.js` harita. Ortak harita renkleri `harita-stil.js`. Veritabanı: `guncelleme-4.sql`. Hiçbir dosya 1000 satırı geçmez.
