-- 43: aynı e-postayla hem müşteri hem kurye paneli. Kurye rolündeki hesap müşteri uygulamasını da kullanır.
create or replace function public.kurye_ol() returns void language plpgsql security definer set search_path=public as $$
declare k profil;
begin
  select * into k from profil where id=auth.uid() for update;
  if k.id is null or k.silindi is not null then raise exception 'Hesap bulunamadı'; end if;
  if k.rol='yonetici' then raise exception 'Yönetici hesabı kurye olamaz'; end if;
  if k.rol='kurye' then return; end if;
  if k.engelli then raise exception 'Bu hesap engelli'; end if;
  if trim(coalesce(k.ad,''))='' or coalesce(k.tel,'')='' then raise exception 'Önce müşteri uygulamasında ad ve telefonunu yaz'; end if;
  update profil set rol='kurye', onay=false, sartlar=now() where id=k.id;
  perform yoneticiye('Yeni kurye başvurusu'); perform gonder_durt();
end $$;
revoke all on function public.kurye_ol() from public, anon;
grant execute on function public.kurye_ol() to authenticated;

-- kimse kendi gönderisinin kuryesi olamaz
create or replace function public.kendi_isi_engel() returns trigger language plpgsql set search_path=public as $$
begin
  if new.kurye is not null and new.kurye=new.musteri and new.kurye is distinct from old.kurye then raise exception 'Kendi gönderini taşıyamazsın'; end if;
  return new;
end $$;
drop trigger if exists kendi_isi_engel on public.siparis;
create trigger kendi_isi_engel before update of kurye on public.siparis for each row execute function public.kendi_isi_engel();

-- "müşteri" sayılanlar: müşteri hesapları ve gönderi vermiş kuryeler
create or replace function public.musteri_sayilir(p_id uuid, p_rol text) returns boolean language sql stable security definer set search_path=public as
$$ select p_rol='musteri' or (p_rol='kurye' and exists(select 1 from siparis where musteri=p_id)) $$;
revoke all on function public.musteri_sayilir(uuid,text) from public, anon;
grant execute on function public.musteri_sayilir(uuid,text) to authenticated;

-- gönderi bildirimleri müşteri uygulamasını açsın
create or replace function public.bildir_musteri(p_kim uuid, p_metin text) returns void language sql security definer set search_path=public as $$
  insert into bildirim(kullanici,baslik,metin,url) select id,'Peyk',p_metin,case rol when 'yonetici' then 'yonetici/' else 'musteri/' end
  from profil where id=p_kim and coalesce(current_setting('peyk.geri',true),'')<>'1'
$$;
revoke all on function public.bildir_musteri(uuid,text) from public, anon, authenticated;

-- mevcut işlevlerde yalnız ilgili satırlar değiştirilir
do $$
declare r record; t text;
begin
  for r in select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname<>'bildir_musteri' and p.prokind='f'
      and (p.prosrc like '%bildir(new.musteri%' or p.proname in ('ozel_indirim_ver','musteri_engelle','duyuru_yolla','duyuru_gonder'))
  loop
    t:=pg_get_functiondef(r.oid);
    t:=replace(t,'bildir(new.musteri','bildir_musteri(new.musteri');
    if r.proname in ('ozel_indirim_ver','musteri_engelle') then t:=replace(t,'and rol=''musteri''','and rol<>''yonetici'''); end if;
    if r.proname='duyuru_yolla' then t:=replace(t,'where rol=d.uygulama and','where (rol=d.uygulama or (d.uygulama=''musteri'' and public.musteri_sayilir(id,rol))) and'); end if;
    if r.proname='duyuru_gonder' then t:=replace(t,'where id=v_kime and rol=v_uyg)','where id=v_kime and (rol=v_uyg or (v_uyg=''musteri'' and public.musteri_sayilir(id,rol))))'); end if;
    execute t;
  end loop;
end $$;

drop policy if exists oku on public.duyuru; create policy oku on public.duyuru for select to authenticated using (public.yonetici_mi() or
  (gonderildi is not null and (uygulama=(select rol from public.profil where id=auth.uid())
     or (uygulama='musteri' and public.musteri_sayilir(auth.uid(),(select rol from public.profil where id=auth.uid())))) and (kime is null or kime=auth.uid())));

-- Güvenlik: yüklenen fotoğraf/belge yalnız düz base64 olabilir (önceden yalnız başı denetleniyordu;
-- sonuna eklenen kod yönetici panelinde çalışabilirdi). "not valid": eski kayıtlara dokunmaz, yenileri denetler.
alter table public.kurye_belge drop constraint if exists kurye_belge_duz;
alter table public.kurye_belge add constraint kurye_belge_duz check (dosya ~ '^data:(image/jpeg|application/pdf);base64,[A-Za-z0-9+/]*={0,2}$') not valid;
alter table public.teslim_foto drop constraint if exists teslim_foto_duz;
alter table public.teslim_foto add constraint teslim_foto_duz check (foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]*={0,2}$') not valid;
alter table public.birakma_foto drop constraint if exists birakma_foto_duz;
alter table public.birakma_foto add constraint birakma_foto_duz check (foto ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]*={0,2}$') not valid;
