-- Sahibinin onayıyla (02.01.2027): belgesiz, sahte numaralı tek deneme kurye kaydı silinir.
begin;
do $$
declare n int;
begin
  select count(*) into n from public.profil where rol='kurye' and tel='05551234567';
  if n<>1 then raise exception 'Tam bir kayıt beklendi, % bulundu; hiçbir şey silinmedi', n; end if;
  delete from auth.users where id in (select id from public.profil where rol='kurye' and tel='05551234567');
  get diagnostics n = row_count;
  raise notice 'silinen=%, musteri=%, kurye=%, yonetici=%', n,
    (select count(*) from public.profil where rol='musteri'), (select count(*) from public.profil where rol='kurye'),
    (select count(*) from public.profil where rol='yonetici');
end $$;
commit;
