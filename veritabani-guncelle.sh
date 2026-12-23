#!/usr/bin/env bash
# guncelleme-N.sql dosyalarından henüz uygulanmamış olanları sırayla çalıştırır.
# Her dosya tekrar çalıştırılsa da zarar vermeyecek şekilde yazılmalıdır.
set -euo pipefail
if [ -z "${PGHOST:-}" ] || [ -z "${PGPASSWORD:-}" ]; then
  echo "::warning::Veritabanı bağlantısı henüz ayarlanmadı; hiçbir şey çalıştırılmadı."
  exit 0
fi
q() { psql -X -q -v ON_ERROR_STOP=1 "$@"; }
q -c "create table if not exists public.peyk_guncelleme(ad text primary key, zaman timestamptz not null default now());
      alter table public.peyk_guncelleme enable row level security;
      revoke all on public.peyk_guncelleme from anon, authenticated;"
for f in $(ls guncelleme-*.sql | sort -V); do
  if [ "$(q -tA -c "select 1 from public.peyk_guncelleme where ad='$f'")" = "1" ]; then
    echo "Zaten uygulanmış: $f"
    continue
  fi
  echo "Uygulanıyor: $f"
  q -f "$f"
  q -c "insert into public.peyk_guncelleme(ad) values('$f')"
done
echo "Veritabanı güncel."
