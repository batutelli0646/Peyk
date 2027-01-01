-- Yayın öncesi temizlik (sahibinin isteği, 02.01.2027): bütün test işleri ve onlara bağlı kayıtlar silinir.
-- Hesaplar, belgeler, adres defteri, fiyatlar ve ayarlar kalır.
begin;
do $$ begin
  raise notice 'silinecek: is=%, cari=%, bakiye=%, tekrar=%, mesaj=%',
    (select count(*) from public.siparis), (select count(*) from public.cari_hareket),
    (select count(*) from public.bakiye_yukleme), (select count(*) from public.tekrar), (select count(*) from public.mesaj);
end $$;
delete from public.tekrar;
-- duraklar, kodlar, telefonlar, fotoğraflar, takip, puan, e-posta, başvuru ve bırakma kayıtları birlikte silinir
delete from public.siparis;
delete from public.cari_hareket;
delete from public.bakiye_yukleme;
delete from public.mesaj;
delete from public.bildirim;
delete from public.uyari where anahtar like 'bakiye:%';
delete from public.islem_gunlugu where tablo in ('siparis','cari_hareket','puan','mesaj','bakiye_yukleme');
do $$ begin
  raise notice 'kalan: is=%, durak=%, cari=%, bakiye=%', (select count(*) from public.siparis),
    (select count(*) from public.durak), (select count(*) from public.cari_hareket), (select count(*) from public.bakiye_yukleme);
end $$;
commit;
