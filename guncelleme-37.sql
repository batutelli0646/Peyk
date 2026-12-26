-- Peyk güncelleme 37: elle atanan işte "Gördü" işareti; 5 dakikada açılmazsa yöneticiye bildirim.
begin;
alter table public.siparis add column if not exists atandi timestamptz;
alter table public.siparis add column if not exists gordu timestamptz;

-- işi başkası (yönetici) verdiyse atandi dolar; kurye kendisi aldıysa boş kalır
create or replace function public.atama_damga() returns trigger language plpgsql set search_path=public as $$
begin
  if new.kurye is distinct from old.kurye then
    new.gordu:=null;
    new.atandi:=case when new.kurye is not null and new.kurye is distinct from auth.uid() then now() end;
  end if;
  return new;
end $$;
revoke execute on function public.atama_damga() from public, anon, authenticated;
drop trigger if exists atama_damga on public.siparis;
create trigger atama_damga before update of kurye on public.siparis for each row execute function public.atama_damga();

create or replace function public.kurye_gordu(p_id bigint) returns void language sql security definer set search_path=public as $$
  update siparis set gordu=now() where id=p_id and kurye=auth.uid() and atandi is not null and gordu is null and durum in ('kabul','alindi')
$$;
revoke execute on function public.kurye_gordu(bigint) from public, anon;
grant execute on function public.kurye_gordu(bigint) to authenticated;

create or replace function public.gordu_uyari() returns void language plpgsql security definer set search_path=public as $$
declare r record; n int; var_ boolean := false;
begin
  for r in select id, kurye_ad, atandi from siparis where durum in ('kabul','alindi') and gordu is null and atandi<=now()-interval '5 minutes' loop
    insert into uyari(anahtar) values('gormedi:'||r.id||':'||extract(epoch from r.atandi)::bigint) on conflict do nothing;
    get diagnostics n = row_count;
    if n>0 then perform yoneticiye(coalesce(r.kurye_ad,'Kurye')||' verdiğin işi 5 dakikadır açmadı (No. '||r.id||')'); var_:=true; end if;
  end loop;
  if var_ then perform gonder_durt(); end if;
end $$;
revoke execute on function public.gordu_uyari() from public, anon, authenticated;
do $$ begin
  if to_regnamespace('cron') is not null then perform cron.schedule('peyk-gordu','* * * * *','select public.gordu_uyari()'); end if;
end $$;
commit;
