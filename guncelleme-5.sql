-- Peyk güncelleme 5: teslimat kodu kalktı; teslim alanın ad soyadı ve fotoğraf istenir.
begin;
alter table public.durak add column if not exists teslim_alan text not null default '';
create table if not exists public.teslim_foto(
  durak_id bigint primary key references public.durak(id) on delete cascade,
  foto text not null, zaman timestamptz not null default now());
-- tabloya doğrudan erişim yok; fotoğraf yalnızca aşağıdaki işlevle okunur
alter table public.teslim_foto enable row level security;
revoke all on public.teslim_foto from anon, authenticated;

create or replace function public.foto_getir(p_durak bigint) returns text language sql stable security definer set search_path=public as $$
  select f.foto from teslim_foto f join durak d on d.id=f.durak_id join siparis s on s.id=d.siparis_id
  where f.durak_id=p_durak and (s.musteri=auth.uid() or s.kurye=auth.uid() or yonetici_mi())
$$;

create or replace function public.yeni_gonderi(p jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare f jsonb; d jsonb; sid bigint; s int := 0; n int; v_ucret int; v_kom int; y ayar;
  v_planli timestamptz := nullif(p->>'planli','')::timestamptz; v_tur text := coalesce(p->>'tur','standart'); ilk jsonb; son jsonb;
begin
  f := hesapla(p);
  select * into y from ayar where id=1;
  n := jsonb_array_length(p->'duraklar'); ilk := p->'duraklar'->0; son := p->'duraklar'->(n-1);
  for d in select * from jsonb_array_elements(p->'duraklar') loop
    if trim(coalesce(d->>'adres',''))='' then raise exception 'Adresleri eksiksiz yaz'; end if;
    if trim(coalesce(d->>'tel',''))='' and not yonetici_mi() then raise exception 'Her adres için telefon gerekli'; end if;
  end loop;
  if v_tur='ileri' and (v_planli is null or v_planli<now() or v_planli>now()+interval '30 days') then raise exception 'İleri tarih için geçerli bir gün ve saat seç'; end if;
  if (select count(*) from siparis where musteri=auth.uid() and durum='bekliyor')>=20 and not yonetici_mi() then raise exception 'Bekleyen gönderi sınırına ulaşıldı'; end if;
  v_ucret := (f->>'ucret')::int; v_kom := (f->>'komisyon')::int;
  if yonetici_mi() and nullif(p->>'ucret','') is not null then v_ucret := greatest(1,(p->>'ucret')::int); v_kom := round(v_ucret*y.komisyon/100.0); end if;
  insert into siparis(musteri,gonderen,alim,teslim,alim_adres,teslim_adres,alici_tel,notu,ucret,komisyon,tur,arac,planli,agirlik,icerik,deger,yukleme,odeyen,indirim_kodu,indirim)
  values(auth.uid(), left(coalesce(nullif(trim(ilk->>'ad'),''),(select ad from profil where id=auth.uid())),80), ilk->>'ilce', son->>'ilce',
    left(ilk->>'adres',200), left(son->>'adres',200), left(coalesce(son->>'tel',''),20), left(coalesce(son->>'talimat',''),200), v_ucret, v_kom,
    v_tur, coalesce(p->>'arac','motor'), case when v_tur='ileri' then v_planli end, coalesce((p->>'agirlik')::int,2),
    left(coalesce(p->>'icerik',''),100), greatest(0,least(50000,coalesce((p->>'deger')::int,0))), coalesce((p->>'yukleme')::boolean,false),
    case when p->>'odeyen'='alici' then 'alici' else 'gonderen' end,
    case when (f->>'indirim')::int>0 then upper(trim(p->>'kod')) end, (f->>'indirim')::int)
  returning id into sid;
  for d in select * from jsonb_array_elements(p->'duraklar') loop
    insert into durak(siparis_id,sira,adres,ilce,lat,lon,bina,kat,daire,ad,tel,talimat)
    values(sid,s,left(d->>'adres',200),d->>'ilce',nullif(d->>'lat','')::numeric,nullif(d->>'lon','')::numeric,
      left(coalesce(d->>'bina',''),10),left(coalesce(d->>'kat',''),10),left(coalesce(d->>'daire',''),10),
      left(coalesce(d->>'ad',''),60),left(coalesce(d->>'tel',''),20),left(coalesce(d->>'talimat',''),200));
    s := s+1;
  end loop;
  return sid;
end $$;

create or replace function public.durak_tamamla(p_durak bigint, p_ad text default '', p_foto text default '') returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; y ayar; ek int := 0;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not exists(select 1 from profil where id=auth.uid() and onay) then raise exception 'İşlem yapılamadı'; end if;
  if d.sira=0 and s.durum<>'kabul' then raise exception 'İşlem yapılamadı'; end if;
  if d.sira>0 then
    if s.durum<>'alindi' then raise exception 'İşlem yapılamadı'; end if;
    if trim(coalesce(p_ad,'')) !~ '\S+\s+\S+' then raise exception 'Teslim alanın adını ve soyadını yaz'; end if;
    if coalesce(p_foto,'') not like 'data:image/jpeg;base64,%' or length(p_foto)>700000 then raise exception 'Teslimat fotoğrafı ekle'; end if;
    update durak set teslim_alan=left(trim(p_ad),80) where id=p_durak;
    insert into teslim_foto(durak_id,foto) values(p_durak,p_foto) on conflict(durak_id) do update set foto=excluded.foto;
  end if;
  select * into y from ayar where id=1;
  if d.varis is not null then ek := greatest(0, floor(extract(epoch from now()-d.varis)/60)::int - y.bekleme_ucretsiz)*y.bekleme_dk; end if;
  update durak set bitis=now() where id=p_durak;
  update siparis set ucret=ucret+ek, bekleme=bekleme+ek,
    durum = case when d.sira=0 then 'alindi' when not exists(select 1 from durak where siparis_id=s.id and sira>0 and bitis is null) then 'teslim' else durum end
    where id=s.id;
  update siparis set teslim_zamani=now() where id=s.id and durum='teslim';
  return 'tamam';
end $$;

drop function if exists public.durak_bitir(bigint,text);
revoke execute on function public.foto_getir(bigint), public.yeni_gonderi(jsonb), public.durak_tamamla(bigint,text,text) from public, anon;
grant execute on function public.foto_getir(bigint), public.yeni_gonderi(jsonb), public.durak_tamamla(bigint,text,text) to authenticated;
commit;
select 'Güncelleme 5 tamam' as sonuc;
