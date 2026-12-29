-- Adresten uzaktayken teslim alma ve teslimat da tamamlanamaz; yönetici izin verirse tamamlanır
begin;
alter table public.durak add column if not exists elle boolean not null default false;

-- adrese uzaklık (metre)
create or replace function public.durak_uzaklik(d public.durak, p_lat double precision, p_lon double precision) returns double precision language sql immutable set search_path=public as $$
  select 12742000*asin(least(1,sqrt(power(sin(radians(p_lat-d.lat::double precision)/2),2)
    + cos(radians(d.lat::double precision))*cos(radians(p_lat))*power(sin(radians(p_lon-d.lon::double precision)/2),2))))
$$;

drop function if exists public.durak_tamamla(bigint,text,text);
create or replace function public.durak_tamamla(p_durak bigint, p_ad text default '', p_foto text default '',
  p_lat double precision default null, p_lon double precision default null, p_hata double precision default 0) returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; y ayar; ek int := 0;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not exists(select 1 from profil where id=auth.uid() and onay) then raise exception 'İşlem yapılamadı'; end if;
  if d.sira=0 and s.durum<>'kabul' then raise exception 'İşlem yapılamadı'; end if;
  if d.sira>0 and s.durum<>'alindi' then raise exception 'İşlem yapılamadı'; end if;
  -- haritada yeri olmayan adres denetlenemez; yöneticinin izin verdiği adres denetlenmez
  if not d.elle and d.lat is not null and d.lon is not null then
    if p_lat is null or p_lon is null then raise exception 'Konum alınamadı: telefonun konum iznini aç'; end if;
    if durak_uzaklik(d,p_lat,p_lon) > 500 + least(greatest(coalesce(p_hata,0),0),200) then raise exception 'Adresten çok uzaktasınız'; end if;
  end if;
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

-- yönetici: adrese geldi say ve o adreste konum denetimini kaldır
create or replace function public.yonetici_geldi(p_durak bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update durak d set varis=coalesce(d.varis,now()), elle=true from siparis s where d.id=p_durak and s.id=d.siparis_id and not d.elle and d.bitis is null
    and ((d.sira=0 and s.durum='kabul') or (d.sira>0 and s.durum='alindi'));
  if not found then raise exception 'İşlem yapılamadı'; end if;
end $$;

revoke execute on function public.durak_uzaklik(public.durak,double precision,double precision) from public, anon, authenticated;
revoke execute on function public.durak_tamamla(bigint,text,text,double precision,double precision,double precision), public.yonetici_geldi(bigint) from public, anon;
grant execute on function public.durak_tamamla(bigint,text,text,double precision,double precision,double precision), public.yonetici_geldi(bigint) to authenticated;
commit;
