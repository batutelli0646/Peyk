-- Sahibinin onayıyla (02.01.2027): yönetici hesabına bağlı deneme işletme kaydı silinir.
begin;
delete from public.isletme;
delete from public.islem_gunlugu where tablo='isletme';
do $$ begin
  raise notice 'sonra: isletme=%, yonetici=%', (select count(*) from public.isletme), (select count(*) from public.profil where rol='yonetici');
end $$;
commit;
