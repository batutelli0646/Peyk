-- Bekleme ücreti (15 dk ücretsiz, sonra dakikası 5₺, en çok 15 dk), "Ulaşamıyorum", bırakma nedeni ve onayı, sözleşme sürümü
begin;

alter table public.ayar add column if not exists bekleme_azami int not null default 15;
update public.ayar set bekleme_ucretsiz=15, bekleme_dk=5, bekleme_azami=15 where id=1;
alter table public.durak add column if not exists bekleme int not null default 0;
alter table public.durak add column if not exists ulasilamadi timestamptz;

-- süre "Adrese geldim" ile başlar; ileri tarihli alımda randevu saatinden önce işlemez
create or replace function public.durak_tamamla(p_durak bigint, p_ad text default '', p_foto text default '') returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; y ayar; ek int := 0;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not exists(select 1 from profil where id=auth.uid() and onay) then raise exception 'İşlem yapılamadı'; end if;
  if d.sira=0 and s.durum<>'kabul' then raise exception 'İşlem yapılamadı'; end if;
  if d.sira>0 and s.durum<>'alindi' then raise exception 'İşlem yapılamadı'; end if;
  if trim(coalesce(p_ad,'')) !~ '\S+\s+\S+' then raise exception 'Kişinin adını ve soyadını yaz'; end if;
  if coalesce(p_foto,'') not like 'data:image/jpeg;base64,%' or length(p_foto)>700000 then raise exception 'Fotoğraf ekle'; end if;
  update durak set teslim_alan=left(trim(p_ad),80) where id=p_durak;
  insert into teslim_foto(durak_id,foto) values(p_durak,p_foto) on conflict(durak_id) do update set foto=excluded.foto;
  select * into y from ayar where id=1;
  if d.varis is not null then
    ek := least(y.bekleme_azami, greatest(0, floor(extract(epoch from now()-greatest(d.varis, case when d.sira=0 then s.planli end))/60)::int - y.bekleme_ucretsiz))*y.bekleme_dk;
  end if;
  update durak set bitis=now(), bekleme=ek where id=p_durak;
  update siparis set ucret=ucret+ek, bekleme=bekleme+ek,
    durum = case when d.sira=0 then 'alindi' when not exists(select 1 from durak where siparis_id=s.id and sira>0 and bitis is null) then 'teslim' else durum end
    where id=s.id;
  update siparis set teslim_zamani=now() where id=s.id and durum='teslim';
  return 'tamam';
end $$;

-- gönderici ya da alıcıya ulaşılamıyor: yöneticiye bildirim düşer
create or replace function public.ulasilamadi(p_durak bigint) returns void language plpgsql security definer set search_path=public as $$
declare d durak; s siparis;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not ((d.sira=0 and s.durum='kabul') or (d.sira>0 and s.durum='alindi')) then raise exception 'İşlem yapılamadı'; end if;
  if d.ulasilamadi > now()-interval '5 minutes' then return; end if;
  update durak set ulasilamadi=now() where id=p_durak;
  update siparis set durum=durum where id=s.id;
  perform yoneticiye('Kurye '||case when d.sira=0 then 'göndericiye' else 'alıcıya' end||' ulaşamıyor (No. '||s.id||')');
  perform gonder_durt();
end $$;

-- iş bırakma: arıza ve kazada ceza yönetici kararına kadar kesilmez
alter table public.birakma add column if not exists neden text not null default 'diger';
alter table public.birakma add column if not exists aciklama text not null default '';
alter table public.birakma add column if not exists karar text;
alter table public.birakma add column if not exists ceza_aday int not null default 0;
create table if not exists public.birakma_foto(
  birakma_id bigint primary key references public.birakma(id) on delete cascade, foto text not null);
alter table public.birakma_foto enable row level security;
revoke all on public.birakma_foto from anon, authenticated;

create or replace function public.birak(p_id bigint, p_neden text, p_aciklama text, p_foto text) returns void language plpgsql security definer set search_path=public as $$
declare c int; b bigint; bekle boolean := p_neden in ('ariza','kaza'); n text;
begin
  if p_neden is null or p_neden not in ('ariza','kaza','diger') then raise exception 'Bırakma nedenini seç'; end if;
  if bekle then
    if length(trim(coalesce(p_aciklama,'')))<5 then raise exception 'Kısaca ne olduğunu yaz'; end if;
    if coalesce(p_foto,'') not like 'data:image/jpeg;base64,%' or length(p_foto)>700000 then raise exception 'Fotoğraf ekle'; end if;
  end if;
  update siparis set durum='bekliyor', kurye=null, kurye_ad=null where id=p_id and kurye=auth.uid() and durum='kabul';
  if not found then raise exception 'Bu iş artık bırakılamaz, destekten yaz'; end if;
  update durak set varis=null, ulasilamadi=null where siparis_id=p_id and bitis is null;
  select birakma_ceza into c from ayar where id=1;
  insert into birakma(kurye,siparis_id,ceza,neden,aciklama,karar,ceza_aday)
    values(auth.uid(),p_id,case when bekle then 0 else c end,p_neden,case when bekle then left(trim(p_aciklama),300) else '' end,
      case when bekle and c>0 then 'bekliyor' end,c) returning id into b;
  if bekle then
    insert into birakma_foto(birakma_id,foto) values(b,p_foto);
    select ad into n from profil where id=auth.uid();
    perform yoneticiye(coalesce(n,'Kurye')||' '||case p_neden when 'kaza' then 'kaza' else 'arıza' end||' nedeniyle işi bıraktı (No. '||p_id||')');
    perform gonder_durt();
  end if;
end $$;
-- eski sürümdeki düğme "Diğer" sayılır
create or replace function public.birak(p_id bigint) returns void language sql security definer set search_path=public as $$
  select public.birak(p_id,'diger','','')
$$;

create or replace function public.birakma_karar(p_id bigint, p_cezasiz boolean) returns void language plpgsql security definer set search_path=public as $$
declare b birakma;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update birakma set karar=case when p_cezasiz then 'cezasiz' else 'kesildi' end, ceza=case when p_cezasiz then 0 else ceza_aday end
    where id=p_id and karar='bekliyor' returning * into b;
  if b.id is null then raise exception 'Bu kayıt için karar verilmiş'; end if;
  perform bildir(b.kurye, case when p_cezasiz then 'Bırakma nedenin onaylandı, ceza kesilmedi' else 'Bırakma nedenin onaylanmadı, '||b.ceza_aday||'₺ ceza kesildi' end||' (No. '||b.siparis_id||')');
  perform gonder_durt();
end $$;

create or replace function public.birakma_foto(p_id bigint) returns text language sql stable security definer set search_path=public as $$
  select f.foto from birakma_foto f join birakma b on b.id=f.birakma_id where f.birakma_id=p_id and (b.kurye=auth.uid() or yonetici_mi())
$$;

-- kuryenin verisi silinince fotoğraf ve açıklama da silinir
create or replace function public.birakma_temizle() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.veri_silindi is not null and old.veri_silindi is null then
    delete from birakma_foto where birakma_id in (select id from birakma where kurye=new.id);
    update birakma set aciklama='' where kurye=new.id;
  end if;
  return null;
end $$;
drop trigger if exists birakma_temizle on public.profil;
create trigger birakma_temizle after update of veri_silindi on public.profil for each row execute function public.birakma_temizle();

-- sözleşme değişti: herkes yeni metni bir kez onaylar
create or replace function public.sartlar_surumu() returns trigger language plpgsql set search_path=public as $$
begin
  if new.sartlar is not null and (tg_op='INSERT' or old.sartlar is distinct from new.sartlar) then new.sartlar_surum:='2026-12-28'; end if;
  return new;
end $$;
create or replace function public.sartlar_onayla() returns void language sql security definer set search_path=public as $$
  update profil set sartlar=now() where id=auth.uid() and (sartlar is null or coalesce(sartlar_surum,'')<'2026-12-28')
$$;

revoke execute on function public.ulasilamadi(bigint), public.birak(bigint,text,text,text), public.birak(bigint), public.birakma_karar(bigint,boolean), public.birakma_foto(bigint), public.birakma_temizle() from public, anon;
revoke execute on function public.birakma_temizle() from authenticated;
grant execute on function public.ulasilamadi(bigint), public.birak(bigint,text,text,text), public.birak(bigint), public.birakma_karar(bigint,boolean), public.birakma_foto(bigint) to authenticated;
commit;
