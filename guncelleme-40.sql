-- "Adrese geldim" konum kontrolü: adrese yaklaşık 500 m'den uzaksa kabul edilmez; yönetici elle işaretleyebilir
begin;

create or replace function public.vardim_konum(p_durak bigint, p_lat double precision default null, p_lon double precision default null, p_hata double precision default 0) returns void language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; m double precision;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.varis is not null or d.bitis is not null or not ((d.sira=0 and s.durum='kabul') or (d.sira>0 and s.durum='alindi')) then raise exception 'İşlem yapılamadı'; end if;
  -- haritada yeri olmayan adres (telefonla girilen iş) denetlenemez
  if d.lat is not null and d.lon is not null then
    if p_lat is null or p_lon is null then raise exception 'Konum alınamadı: telefonun konum iznini aç'; end if;
    m := 12742000*asin(least(1,sqrt(power(sin(radians(p_lat-d.lat::double precision)/2),2)
      + cos(radians(d.lat::double precision))*cos(radians(p_lat))*power(sin(radians(p_lon-d.lon::double precision)/2),2))));
    -- konumun hata payı en çok 200 m hesaba katılır
    if m > 500 + least(greatest(coalesce(p_hata,0),0),200) then raise exception 'Adresten çok uzaktasınız'; end if;
  end if;
  update durak set varis=now() where id=p_durak;
end $$;

-- eski sürümdeki düğme konum göndermez
create or replace function public.vardim(p_durak bigint) returns void language sql security definer set search_path=public as $$
  select public.vardim_konum(p_durak)
$$;

create or replace function public.yonetici_geldi(p_durak bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update durak d set varis=now() from siparis s where d.id=p_durak and s.id=d.siparis_id and d.varis is null and d.bitis is null
    and ((d.sira=0 and s.durum='kabul') or (d.sira>0 and s.durum='alindi'));
  if not found then raise exception 'İşlem yapılamadı'; end if;
end $$;

revoke execute on function public.vardim_konum(bigint,double precision,double precision,double precision), public.vardim(bigint), public.yonetici_geldi(bigint) from public, anon;
grant execute on function public.vardim_konum(bigint,double precision,double precision,double precision), public.vardim(bigint), public.yonetici_geldi(bigint) to authenticated;
commit;
