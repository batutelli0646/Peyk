-- Sahibinin onayıyla (02.01.2027): işi olmayan iki "Test User" deneme müşteri hesabı silinir.
begin;
do $$
declare n int;
begin
  select count(*) into n from public.profil where rol='musteri' and ad='Test User';
  if n>2 then raise exception 'Beklenenden çok deneme hesabı var (%), hiçbir şey silinmedi', n; end if;
  delete from auth.users where id in (select id from public.profil p where p.rol='musteri' and p.ad='Test User'
    and not exists(select 1 from public.siparis s where s.musteri=p.id));
  get diagnostics n = row_count;
  raise notice 'silinen=%, kalan_musteri=%, kurye=%, yonetici=%', n,
    (select count(*) from public.profil where rol='musteri'), (select count(*) from public.profil where rol='kurye'),
    (select count(*) from public.profil where rol='yonetici');
end $$;
commit;
