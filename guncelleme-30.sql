-- Çevrimiçi (boşta) onaylı kurye de konum yazar; çevrimdışı olup işi yoksa konumu silinir.
begin;
create or replace function public.konum_yaz(p_lat numeric, p_lon numeric) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from siparis where kurye=auth.uid() and durum in ('kabul','alindi'))
    and not exists(select 1 from profil where id=auth.uid() and rol='kurye' and onay and musait and silindi is null) then return; end if;
  if p_lat not between 40 and 42 or p_lon not between 27 and 31 then return; end if;
  insert into kurye_konum(kurye,lat,lon,zaman) values(auth.uid(),p_lat,p_lon,now())
  on conflict(kurye) do update set lat=excluded.lat, lon=excluded.lon, zaman=excluded.zaman;
end $$;
create or replace function public.musaitlik(p boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  update profil set musait=p where id=auth.uid();
  if not p and not exists(select 1 from siparis where kurye=auth.uid() and durum in ('kabul','alindi')) then
    delete from kurye_konum where kurye=auth.uid(); end if;
end $$;
commit;
