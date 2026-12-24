-- Peyk güncelleme 19: telefon bildirimi ve teslim özeti e-postası (gönderimi supabase/functions/gonder yapar).
begin;
create table if not exists public.abonelik(endpoint text primary key, kullanici uuid not null references public.profil(id) on delete cascade,
  p256dh text not null, auth text not null, zaman timestamptz not null default now());
create table if not exists public.bildirim(id bigint generated always as identity primary key, kullanici uuid not null references public.profil(id) on delete cascade,
  baslik text not null, metin text not null, url text not null, olusturma timestamptz not null default now(), gonderildi timestamptz);
create table if not exists public.eposta(siparis_id bigint primary key references public.siparis(id) on delete cascade, gonderildi timestamptz, deneme int not null default 0, hata text);
create table if not exists public.vapid(id int primary key check(id=1), genel text not null, ozel text not null);
alter table public.abonelik enable row level security;
alter table public.bildirim enable row level security;
alter table public.eposta enable row level security;
alter table public.vapid enable row level security;
revoke all on public.abonelik, public.bildirim, public.eposta, public.vapid from anon, authenticated;

create or replace function public.bildirim_anahtari() returns text language sql stable security definer set search_path=public as $$ select genel from vapid where id=1 $$;

create or replace function public.abone_ol(p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  -- sunucu yalnız bilinen bildirim servislerine istek atar
  if coalesce(p->>'endpoint','') !~ '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com|web\.push\.apple\.com)/'
     or coalesce(p->'keys'->>'p256dh','')='' or coalesce(p->'keys'->>'auth','')='' then raise exception 'Bu tarayıcı bildirim desteklemiyor, Chrome ile dene'; end if;
  insert into abonelik(endpoint,kullanici,p256dh,auth) values(p->>'endpoint',auth.uid(),p->'keys'->>'p256dh',p->'keys'->>'auth')
  on conflict(endpoint) do update set kullanici=excluded.kullanici,p256dh=excluded.p256dh,auth=excluded.auth,zaman=now();
end $$;
create or replace function public.abonelik_sil(p_endpoint text) returns void language sql security definer set search_path=public as $$
  delete from abonelik where endpoint=p_endpoint and kullanici=auth.uid()
$$;

create or replace function public.bildir(p_kim uuid, p_metin text) returns void language sql security definer set search_path=public as $$
  insert into bildirim(kullanici,baslik,metin,url) select id,'Peyk',p_metin,case rol when 'kurye' then 'kurye/' when 'yonetici' then 'yonetici/' else 'musteri/' end from profil where id=p_kim
$$;

create or replace function public.gonder_durt() returns void language plpgsql security definer set search_path=public as $$
begin
  if to_regnamespace('net') is not null then
    perform net.http_post(url:='https://grnzhacpmmrorotxroie.supabase.co/functions/v1/gonder', body:='{}'::jsonb);
  end if;
exception when others then null; -- bildirim hatası işi asla durdurmaz
end $$;

create or replace function public.siparis_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='UPDATE' and new.durum is not distinct from old.durum then return null; end if;
  if tg_op='UPDATE' and new.durum='kabul' then perform bildir(new.musteri,'Kurye işini aldı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='alindi' then perform bildir(new.musteri,'Kuryen yola çıktı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='teslim' then
    perform bildir(new.musteri,'Paketin teslim edildi (No. '||new.id||')');
    insert into eposta(siparis_id) values(new.id) on conflict do nothing;
  end if;
  -- yeni (veya bırakılıp yeniden açılan) iş yalnız çevrim içi kuryelere
  if new.durum='bekliyor' then perform bildir(id,'Yeni iş var') from profil where rol='kurye' and onay and musait and id<>new.musteri; end if;
  perform gonder_durt();
  return null;
end $$;
drop trigger if exists siparis_bildir on public.siparis;
create trigger siparis_bildir after insert or update of durum on public.siparis for each row execute function public.siparis_bildir();

create or replace function public.durak_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if old.varis is null and new.varis is not null then
    perform bildir(musteri, case when new.sira=0 then 'Kurye alım adresine vardı' else 'Kurye teslimat adresine vardı' end||' (No. '||id||')') from siparis where id=new.siparis_id;
    perform gonder_durt();
  end if;
  return null;
end $$;
drop trigger if exists durak_bildir on public.durak;
create trigger durak_bildir after update of varis on public.durak for each row execute function public.durak_bildir();

create or replace function public.mesaj_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.destekten then perform bildir(new.kullanici,'Destekten yanıt var'); perform gonder_durt(); end if;
  return null;
end $$;
drop trigger if exists mesaj_bildir on public.mesaj;
create trigger mesaj_bildir after insert on public.mesaj for each row execute function public.mesaj_bildir();

revoke execute on function public.bildirim_anahtari(), public.abone_ol(jsonb), public.abonelik_sil(text), public.bildir(uuid,text), public.gonder_durt(), public.siparis_bildir(), public.durak_bildir(), public.mesaj_bildir() from public, anon, authenticated;
grant execute on function public.bildirim_anahtari(), public.abone_ol(jsonb), public.abonelik_sil(text) to authenticated;
grant select, insert, update, delete on public.abonelik, public.bildirim, public.eposta, public.vapid to service_role;
grant select on public.siparis, public.durak to service_role;

do $$ begin
  if exists(select 1 from pg_available_extensions where name='pg_net') then create extension if not exists pg_net; end if;
  -- kaçan olursa dakikada bir yeniden dener
  if to_regnamespace('cron') is not null then perform cron.schedule('peyk-gonder','* * * * *','select public.gonder_durt()'); end if;
end $$;
commit;
