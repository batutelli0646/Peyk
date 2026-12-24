-- Peyk güncelleme 20: yalnız değişen kayıtların okunması, eksik bildirimler, işletme onayının korunması, hesap silme.
begin;
-- 1) değişiklik damgası
create or replace function public.damga() returns trigger language plpgsql as $$ begin new.degisti := clock_timestamp(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['profil','siparis','durak','mesaj'] loop
    execute format('alter table public.%I add column if not exists degisti timestamptz not null default now()',t);
    execute format('create index if not exists %I on public.%I(degisti)',t||'_degisti',t);
    execute format('drop trigger if exists damga on public.%I',t);
    execute format('create trigger damga before insert or update on public.%I for each row execute function public.damga()',t);
  end loop;
end $$;
-- yan tablolar değişince ilgili profil "değişti" sayılır
create or replace function public.profil_durt() returns trigger language plpgsql security definer set search_path=public as $$
declare r jsonb := to_jsonb(case when tg_op='DELETE' then old else new end);
begin
  update profil set degisti=now() where id=coalesce(r->>'kurye',r->>'kullanici')::uuid;
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['bakiye_yukleme','isletme','birakma','puan','kurye_bilgi','kurye_belge'] loop
    execute format('drop trigger if exists profil_durt on public.%I',t);
    execute format('create trigger profil_durt after insert or update or delete on public.%I for each row execute function public.profil_durt()',t);
  end loop;
end $$;

-- 2) bildirimler
create or replace function public.yoneticiye(p_metin text) returns void language sql security definer set search_path=public as $$
  select bildir(id,p_metin) from profil where rol='yonetici'
$$;
create or replace function public.siparis_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='UPDATE' and new.durum is not distinct from old.durum then return null; end if;
  if tg_op='UPDATE' and new.durum='kabul' then perform bildir(new.musteri,'Kurye işini aldı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='alindi' then perform bildir(new.musteri,'Kuryen yola çıktı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='teslim' then
    perform bildir(new.musteri,'Paketin teslim edildi (No. '||new.id||')');
    insert into eposta(siparis_id) values(new.id) on conflict do nothing;
  elsif tg_op='UPDATE' and new.durum='iptal' then
    -- iptali yapan kendisine haber gitmez
    if coalesce(new.kurye,old.kurye) is distinct from auth.uid() and coalesce(new.kurye,old.kurye) is not null then perform bildir(coalesce(new.kurye,old.kurye),'İş iptal edildi (No. '||new.id||')'); end if;
    if new.musteri is distinct from auth.uid() then perform bildir(new.musteri,'Gönderin iptal edildi (No. '||new.id||')'); end if;
  elsif tg_op='UPDATE' and new.durum='bekliyor' and old.durum='kabul' then
    perform bildir(new.musteri,'Kurye işi bıraktı, yeni kurye aranıyor (No. '||new.id||')');
  end if;
  if new.durum='bekliyor' then perform bildir(id,'Yeni iş var') from profil where rol='kurye' and onay and musait and id<>new.musteri; end if;
  perform gonder_durt();
  return null;
end $$;
create or replace function public.mesaj_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.destekten then perform bildir(new.kullanici,'Destekten yanıt var'); else perform yoneticiye('Yeni destek mesajı'); end if;
  perform gonder_durt();
  return null;
end $$;
create or replace function public.basvuru_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_table_name='profil' then
    if new.rol='kurye' then perform yoneticiye('Yeni kurye başvurusu'); perform gonder_durt(); end if;
  else
    if tg_op='INSERT' then perform yoneticiye('Yeni işletme başvurusu'); perform gonder_durt();
    elsif (new.unvan,new.vergi_no,new.vergi_dairesi) is distinct from (old.unvan,old.vergi_no,old.vergi_dairesi) then
      perform yoneticiye('İşletme bilgisini değiştirdi: '||new.unvan); perform gonder_durt();
    end if;
  end if;
  return null;
end $$;
drop trigger if exists basvuru_bildir on public.profil;
create trigger basvuru_bildir after insert on public.profil for each row execute function public.basvuru_bildir();
drop trigger if exists basvuru_bildir on public.isletme;
create trigger basvuru_bildir after insert or update on public.isletme for each row execute function public.basvuru_bildir();

-- 3) onaylı işletme bilgisini güncelleyince onayı düşmez
create or replace function public.isletme_basvur(p_unvan text, p_vergi_no text, p_daire text) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or trim(p_unvan)='' or trim(p_vergi_no) !~ '^[0-9]{10,11}$' then raise exception 'Unvan ve 10-11 haneli vergi/kimlik no gerekli'; end if;
  insert into isletme(kullanici,unvan,vergi_no,vergi_dairesi) values(auth.uid(),left(trim(p_unvan),120),trim(p_vergi_no),left(trim(p_daire),60))
  on conflict(kullanici) do update set unvan=excluded.unvan, vergi_no=excluded.vergi_no, vergi_dairesi=excluded.vergi_dairesi,
    durum=case when isletme.durum='onayli' then 'onayli' else 'bekliyor' end;
end $$;

-- 4) hesap silme: kullanıcı kapatır, verinin silinmesine yönetici karar verir
alter table public.profil add column if not exists silindi timestamptz, add column if not exists saklandi boolean not null default false, add column if not exists veri_silindi timestamptz;
create or replace function public.silme_iste() returns void language plpgsql security definer set search_path=public as $$
begin
  if yonetici_mi() then raise exception 'Yönetici hesabı silinemez'; end if;
  if exists(select 1 from siparis where (musteri=auth.uid() and durum in ('bekliyor','kabul','alindi')) or (kurye=auth.uid() and durum in ('kabul','alindi'))) then
    raise exception 'Önce süren gönderiyi bitir veya iptal et'; end if;
  update profil set silme_talebi=now(), silindi=now(), musait=false where id=auth.uid();
  delete from tekrar where musteri=auth.uid();
  delete from abonelik where kullanici=auth.uid();
  perform yoneticiye('Bir kullanıcı hesabını sildi'); perform gonder_durt();
end $$;
create or replace function public.kapali_engel() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from profil where id=(case when tg_op='INSERT' then new.musteri else new.kurye end) and silindi is not null) then raise exception 'Bu hesap silinmiş'; end if;
  return new;
end $$;
drop trigger if exists kapali_engel on public.siparis;
create trigger kapali_engel before insert on public.siparis for each row execute function public.kapali_engel();
drop trigger if exists kapali_engel_kurye on public.siparis;
create trigger kapali_engel_kurye before update of kurye on public.siparis for each row when (new.kurye is not null) execute function public.kapali_engel();

create or replace function public.veri_sakla(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update profil set saklandi=true where id=p_id and silme_talebi is not null;
end $$;
create or replace function public.veri_sil(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from profil where id=p_id and silme_talebi is not null and rol<>'yonetici') then raise exception 'Bu kullanıcı silme istememiş'; end if;
  if exists(select 1 from siparis where (musteri=p_id or kurye=p_id) and durum in ('kabul','alindi')) then raise exception 'Süren işi var'; end if;
  if exists(select 1 from siparis where musteri=p_id and veresiye and durum='teslim' and tahsil_zamani is null) then raise exception 'Önce işletmenin ödemesini tahsil et'; end if;
  update siparis set durum='iptal' where musteri=p_id and durum='bekliyor';
  delete from teslim_foto where durak_id in (select d.id from durak d join siparis s on s.id=d.siparis_id where s.musteri=p_id);
  delete from durak_tel where durak_id in (select d.id from durak d join siparis s on s.id=d.siparis_id where s.musteri=p_id);
  update durak set adres='',ad='',tel='',talimat='',bina='',kat='',daire='',lat=null,lon=null,teslim_alan='' where siparis_id in (select id from siparis where musteri=p_id);
  update siparis set gonderen='Silinen',alim_adres='',teslim_adres='',alici_tel='',notu='',icerik='' where musteri=p_id;
  update siparis set kurye_ad='Silinen' where kurye=p_id;
  update puan set yorum='' where musteri=p_id;
  delete from adres where kullanici=p_id; delete from mesaj where kullanici=p_id; delete from abonelik where kullanici=p_id;
  delete from tekrar where musteri=p_id; delete from bildirim where kullanici=p_id; delete from isletme where kullanici=p_id;
  delete from kurye_bilgi where kullanici=p_id; delete from kurye_belge where kurye=p_id;
  update profil set ad='Silinen hesap',tel='',onay=false,musait=false,silindi=coalesce(silindi,now()),veri_silindi=now() where id=p_id;
  update auth.users set email='silindi-'||p_id||'@silindi.invalid', raw_user_meta_data='{}'::jsonb where id=p_id;
  -- canlı Supabase'de oturum ve giriş kayıtları da kaldırılır
  if to_regclass('auth.identities') is not null then execute 'delete from auth.identities where user_id=$1' using p_id; end if;
  if to_regclass('auth.sessions') is not null then execute 'delete from auth.sessions where user_id=$1' using p_id; end if;
end $$;

revoke execute on function public.damga(), public.profil_durt(), public.yoneticiye(text), public.siparis_bildir(), public.mesaj_bildir(), public.basvuru_bildir(), public.kapali_engel(),
  public.isletme_basvur(text,text,text), public.silme_iste(), public.veri_sakla(uuid), public.veri_sil(uuid) from public, anon, authenticated;
grant execute on function public.isletme_basvur(text,text,text), public.silme_iste(), public.veri_sakla(uuid), public.veri_sil(uuid) to authenticated;
commit;
