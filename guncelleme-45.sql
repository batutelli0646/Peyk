-- Yayın öncesi temizlik (sahibinin onayı, 02.01.2027): yönetici dışındaki bütün test hesapları silinir.
begin;
do $$ begin
  if not exists(select 1 from public.profil where rol='yonetici') then raise exception 'Yönetici hesabı bulunamadı, hiçbir şey silinmedi'; end if;
  if exists(select 1 from public.siparis) then raise exception 'İş kaydı var, hesaplar silinmedi'; end if;
  raise notice 'once: yonetici=%, kurye=%, musteri=%, isletme=%',
    (select count(*) from public.profil where rol='yonetici'), (select count(*) from public.profil where rol='kurye'),
    (select count(*) from public.profil where rol='musteri'), (select count(*) from public.isletme);
end $$;
-- profil ve ona bağlı belgeler, adresler, işletme kayıtları, bildirim abonelikleri birlikte silinir
delete from auth.users where id not in (select id from public.profil where rol='yonetici');
delete from public.islem_gunlugu where tablo in ('profil','isletme','kurye_bilgi','kurye_belge');
do $$ begin
  raise notice 'sonra: yonetici=%, diger_hesap=%, isletme=%, belge=%, giris=%',
    (select count(*) from public.profil where rol='yonetici'), (select count(*) from public.profil where rol<>'yonetici'),
    (select count(*) from public.isletme), (select count(*) from public.kurye_belge), (select count(*) from auth.users);
end $$;
commit;
