-- Peyk güncelleme 36: bildirim işlevine gizli anahtar, bildirim tekrar deneme, sözleşme sürümü.
begin;
-- anahtarı veritabanı kendisi üretir; uygulamalar okuyamaz, yalnız sunucu işlevi okur
create table if not exists public.ic_anahtar(id int primary key check(id=1), anahtar text not null);
alter table public.ic_anahtar enable row level security;
revoke all on public.ic_anahtar from anon, authenticated;
grant select on public.ic_anahtar to service_role;
insert into public.ic_anahtar values(1, replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')) on conflict do nothing;

create or replace function public.gonder_durt() returns void language plpgsql security definer set search_path=public as $$
begin
  if to_regnamespace('net') is not null then
    perform net.http_post(url:='https://grnzhacpmmrorotxroie.supabase.co/functions/v1/gonder', body:='{}'::jsonb,
      headers:=jsonb_build_object('Content-Type','application/json','x-peyk',(select anahtar from ic_anahtar where id=1)));
  end if;
exception when others then null; -- bildirim hatası işi asla durdurmaz
end $$;
revoke execute on function public.gonder_durt() from public, anon, authenticated;

alter table public.bildirim add column if not exists deneme int not null default 0;

-- hangi metnin onaylandığı saklanır; metin değişince buradaki tarih de değişir
alter table public.profil add column if not exists sartlar_surum text;
update public.profil set sartlar_surum='2026-12-25' where sartlar is not null and sartlar_surum is null;
create or replace function public.sartlar_surumu() returns trigger language plpgsql set search_path=public as $$
begin
  if new.sartlar is not null and (tg_op='INSERT' or old.sartlar is null) then new.sartlar_surum:='2026-12-25'; end if;
  return new;
end $$;
revoke execute on function public.sartlar_surumu() from public, anon, authenticated;
drop trigger if exists sartlar_surumu on public.profil;
create trigger sartlar_surumu before insert or update of sartlar on public.profil for each row execute function public.sartlar_surumu();
commit;
