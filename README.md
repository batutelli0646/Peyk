# Peyk

Üç uygulama: `musteri/`, `kurye/`, `yonetici/`.

Veritabanı: önce `kurulum.sql`, sonra sırayla `guncelleme-2.sql`, `guncelleme-3.sql`. Mahalle listesi: `mahalle.json` (PTT verisi, @virastack/address paketinden).
Veritabanı güncellemeleri `.github/workflows/veritabani.yml` ile otomatik uygulanır (GitHub gizli ayarı: `SUPABASE_SIFRE`).
