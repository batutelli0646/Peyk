-- Yönetici: müşteri engelleme, belge reddi, kurye bilgisi düzeltme, bırakma cezası ayarı ve silme.
begin;
alter table public.profil add column if not exists engelli boolean not null default false;
alter table public.ayar add column if not exists birakma_ceza int not null default 100;

create or replace function public.musteri_engelle(p_id uuid, p_engel boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update profil set engelli=p_engel where id=p_id and rol='musteri';
end $$;

create or replace function public.engel_kontrol() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from profil where id=new.musteri and engelli) then raise exception 'Hesabın yeni gönderiye kapatıldı. Destekten yaz.'; end if;
  return new;
end $$;
drop trigger if exists engel on public.siparis;
create trigger engel before insert on public.siparis for each row execute function public.engel_kontrol();

create or replace function public.belge_reddet(p_kurye uuid, p_tur text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  delete from kurye_belge where kurye=p_kurye and tur=p_tur;
  if not found then raise exception 'Belge bulunamadı'; end if;
  perform bildir(p_kurye, 'Bir belgen kabul edilmedi, uygulamadan yeniden yükle.');
end $$;

create or replace function public.yonetici_kurye_duzenle(p_id uuid, p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare v_ad text := trim(coalesce(p->>'ad','')); v_tel text := trim(coalesce(p->>'tel',''));
  v_iban text := upper(regexp_replace(coalesce(p->>'iban',''),'\s','','g')); v_no text := trim(coalesce(p->>'vergi_no',''));
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from profil where id=p_id and rol='kurye') then raise exception 'Kurye bulunamadı'; end if;
  if v_ad='' then raise exception 'Ad boş olamaz'; end if;
  if v_tel<>'' and v_tel !~ '^0[0-9]{10}$' then raise exception 'Telefon 0 ile başlayan 11 hane olmalı'; end if;
  if v_iban<>'' and v_iban !~ '^TR[0-9]{24}$' then raise exception 'IBAN TR ile başlamalı ve 26 karakter olmalı'; end if;
  if v_no<>'' and v_no !~ '^[0-9]{10,11}$' then raise exception 'Vergi no 10-11 haneli olmalı'; end if;
  update profil set ad=left(v_ad,60), tel=v_tel where id=p_id;
  insert into kurye_bilgi(kullanici,vergi_no,iban) values(p_id,v_no,v_iban)
  on conflict(kullanici) do update set vergi_no=excluded.vergi_no, iban=excluded.iban;
  update siparis set kurye_ad=left(v_ad,60) where kurye=p_id and durum in ('kabul','alindi');
end $$;

create or replace function public.birak(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='bekliyor', kurye=null, kurye_ad=null where id=p_id and kurye=auth.uid() and durum='kabul';
  if not found then raise exception 'Bu iş artık bırakılamaz, destekten yaz'; end if;
  update durak set varis=null where siparis_id=p_id and bitis is null;
  insert into birakma(kurye,siparis_id,ceza) values(auth.uid(),p_id,(select birakma_ceza from ayar where id=1));
end $$;

create or replace function public.ceza_ayarla(p_tutar int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_tutar is null or p_tutar<0 or p_tutar>10000 then raise exception '0 ile 10000 arası yaz'; end if;
  update ayar set birakma_ceza=p_tutar where id=1;
end $$;

create or replace function public.ceza_sil(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update birakma set ceza=0 where id=p_id and not ceza_odendi;
  if not found then raise exception 'Bu ceza silinemez'; end if;
end $$;

revoke execute on function public.musteri_engelle(uuid,boolean), public.engel_kontrol(), public.belge_reddet(uuid,text), public.yonetici_kurye_duzenle(uuid,jsonb), public.ceza_ayarla(int), public.ceza_sil(bigint) from public, anon;
grant execute on function public.musteri_engelle(uuid,boolean), public.belge_reddet(uuid,text), public.yonetici_kurye_duzenle(uuid,jsonb), public.ceza_ayarla(int), public.ceza_sil(bigint) to authenticated;
commit;
