-- Peyk güncelleme 16: kullanım şartları ve KVKK onayı bir kez alınır.
begin;
alter table public.profil add column if not exists sartlar timestamptz;
create or replace function public.yeni_profil() returns trigger language plpgsql security definer set search_path=public as $$
declare r text := case when new.raw_user_meta_data->>'rol'='kurye' then 'kurye' else 'musteri' end;
begin
  insert into profil(id,ad,tel,rol,onay,sartlar) values(new.id, left(coalesce(new.raw_user_meta_data->>'ad',''),60), left(coalesce(new.raw_user_meta_data->>'tel',''),20), r, r='musteri',
    case when new.raw_user_meta_data->>'sartlar'='true' then now() end);
  return new;
end $$;
create or replace function public.sartlar_onayla() returns void language sql security definer set search_path=public as
$$ update profil set sartlar=coalesce(sartlar,now()) where id=auth.uid() $$;
revoke execute on function public.yeni_profil(), public.sartlar_onayla() from public, anon, authenticated;
grant execute on function public.sartlar_onayla() to authenticated;
commit;
