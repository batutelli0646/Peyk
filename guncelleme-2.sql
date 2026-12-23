-- Peyk güncelleme 2. Supabase > SQL Editor içine tamamını yapıştırıp çalıştırın. Mevcut kayıtlar silinmez.
begin;

insert into public.ilce(ad,lat,lon) values
('Adalar',40.874,29.129),('Arnavutköy',41.185,28.740),('Avcılar',40.980,28.720),('Bağcılar',41.039,28.857),('Bahçelievler',41.000,28.860),('Başakşehir',41.094,28.802),('Bayrampaşa',41.046,28.912),('Beykoz',41.133,29.100),('Beylikdüzü',41.002,28.641),('Büyükçekmece',41.020,28.585),('Çatalca',41.143,28.461),('Çekmeköy',41.040,29.180),('Esenler',41.044,28.876),('Esenyurt',41.034,28.680),('Eyüpsultan',41.048,28.934),('Gaziosmanpaşa',41.058,28.912),('Güngören',41.022,28.873),('Kağıthane',41.082,28.973),('Küçükçekmece',41.000,28.780),('Pendik',40.877,29.235),('Sancaktepe',41.002,29.231),('Silivri',41.074,28.246),('Sultanbeyli',40.968,29.262),('Sultangazi',41.106,28.868),('Şile',41.176,29.610),('Tuzla',40.816,29.300),('Zeytinburnu',40.994,28.904)
on conflict do nothing;

alter table public.ayar
  add column if not exists oncelik_carpan int not null default 125,
  add column if not exists aynigun_indirim int not null default 30,
  add column if not exists araba_carpan int not null default 160,
  add column if not exists durak_ucret int not null default 60,
  add column if not exists yukleme_ucret int not null default 100,
  add column if not exists bekleme_ucretsiz int not null default 15,
  add column if not exists bekleme_dk int not null default 2;

alter table public.profil
  add column if not exists arac text not null default 'motor' check(arac in ('motor','araba')),
  add column if not exists silme_talebi timestamptz;

alter table public.siparis
  add column if not exists tur text not null default 'standart' check(tur in ('standart','oncelikli','aynigun','ileri')),
  add column if not exists arac text not null default 'motor' check(arac in ('motor','araba')),
  add column if not exists planli timestamptz,
  add column if not exists agirlik int not null default 2,
  add column if not exists icerik text not null default '',
  add column if not exists deger int not null default 0,
  add column if not exists yukleme boolean not null default false,
  add column if not exists odeyen text not null default 'gonderen' check(odeyen in ('gonderen','alici')),
  add column if not exists indirim_kodu text,
  add column if not exists indirim int not null default 0,
  add column if not exists bekleme int not null default 0,
  add column if not exists teslim_zamani timestamptz;

create table if not exists public.durak(
  id bigint generated always as identity primary key,
  siparis_id bigint not null references public.siparis(id) on delete cascade,
  sira int not null, adres text not null default '', ilce text not null default '',
  lat numeric, lon numeric, bina text not null default '', kat text not null default '', daire text not null default '',
  ad text not null default '', tel text not null default '', talimat text not null default '',
  varis timestamptz, bitis timestamptz, unique(siparis_id,sira));
create table if not exists public.durak_kod(durak_id bigint primary key references public.durak(id) on delete cascade, kod text not null, deneme int not null default 0);

-- eski siparişleri yeni yapıya taşı
insert into public.durak(siparis_id,sira,adres,ilce,ad,bitis)
  select id,0,alim_adres,alim,gonderen, case when durum in ('alindi','teslim') then olusturma end from public.siparis on conflict do nothing;
insert into public.durak(siparis_id,sira,adres,ilce,tel,talimat,bitis)
  select id,1,teslim_adres,teslim,alici_tel,notu, case when durum='teslim' then olusturma end from public.siparis on conflict do nothing;
insert into public.durak_kod(durak_id,kod,deneme)
  select d.id,k.kod,k.deneme from public.teslim_kod k join public.durak d on d.siparis_id=k.siparis_id and d.sira=1 on conflict do nothing;

create table if not exists public.mesaj(
  id bigint generated always as identity primary key,
  kullanici uuid not null references public.profil(id) on delete cascade,
  destekten boolean not null default false, metin text not null, olusturma timestamptz not null default now());
create table if not exists public.isletme(
  kullanici uuid primary key references public.profil(id) on delete cascade,
  unvan text not null, vergi_no text not null, vergi_dairesi text not null default '',
  durum text not null default 'bekliyor' check(durum in ('bekliyor','onayli','red')));
create table if not exists public.indirim(
  kod text primary key, yuzde int not null check(yuzde between 1 and 100), tavan int not null default 100,
  ilk_gonderi boolean not null default false, aktif boolean not null default true);

alter table public.durak enable row level security;
alter table public.durak_kod enable row level security;
alter table public.mesaj enable row level security;
alter table public.isletme enable row level security;
alter table public.indirim enable row level security;
drop policy if exists oku on public.durak;
create policy oku on public.durak for select to authenticated using (exists(select 1 from public.siparis s where s.id=siparis_id and (s.musteri=auth.uid() or s.kurye=auth.uid() or public.yonetici_mi())));
drop policy if exists oku on public.durak_kod;
create policy oku on public.durak_kod for select to authenticated using (public.yonetici_mi() or exists(select 1 from public.durak d join public.siparis s on s.id=d.siparis_id where d.id=durak_id and s.musteri=auth.uid()));
drop policy if exists oku on public.mesaj;
create policy oku on public.mesaj for select to authenticated using (kullanici=auth.uid() or public.yonetici_mi());
drop policy if exists oku on public.isletme;
create policy oku on public.isletme for select to authenticated using (kullanici=auth.uid() or public.yonetici_mi());
drop policy if exists oku on public.indirim;
create policy oku on public.indirim for select to authenticated using (public.yonetici_mi());
revoke all on public.durak, public.durak_kod, public.mesaj, public.isletme, public.indirim from anon, authenticated;
grant select on public.durak, public.durak_kod, public.mesaj, public.isletme, public.indirim to authenticated;

drop function if exists public.yeni_siparis(text,text,text,text,text,text,text,int);
drop function if exists public.teslim_al(bigint);
drop function if exists public.teslim_et(bigint,text);
drop function if exists public.ayar_kaydet(int,int,int);

-- fiyat yalnızca sunucuda hesaplanır
create or replace function public.hesapla(p jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare y ayar; d jsonb; i ilce; k indirim; n int; la numeric; lo numeric; ola numeric; olo numeric; km numeric := 0; parca numeric;
  v_tur text := coalesce(p->>'tur','standart'); v_arac text := coalesce(p->>'arac','motor'); v_kg int := coalesce((p->>'agirlik')::int,2);
  v_kod text := upper(trim(coalesce(p->>'kod',''))); ham numeric; brut int; kom int; ind int := 0; not_ text := '';
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  select * into y from ayar where id=1;
  n := jsonb_array_length(coalesce(p->'duraklar','[]'::jsonb));
  if n<2 or n>6 then raise exception 'En az 1, en fazla 5 teslimat adresi olmalı'; end if;
  if v_tur not in ('standart','oncelikli','aynigun','ileri') or v_arac not in ('motor','araba') then raise exception 'Geçersiz seçim'; end if;
  if v_kg<1 or v_kg>(case v_arac when 'motor' then 20 else 200 end) then raise exception 'Bu ağırlık seçilen araca uygun değil'; end if;
  if v_tur='oncelikli' and n>2 then raise exception 'Öncelikli gönderide tek teslimat adresi olabilir'; end if;
  for d in select * from jsonb_array_elements(p->'duraklar') loop
    select * into i from ilce where ad=d->>'ilce';
    if i.ad is null then raise exception 'Her adres için ilçe seç'; end if;
    la := nullif(d->>'lat','')::numeric; lo := nullif(d->>'lon','')::numeric;
    -- ilçeden çok uzak bir nokta geldiyse ilçe merkezi kullanılır
    if la is null or lo is null or abs(la-i.lat)>0.25 or abs(lo-i.lon)>0.35 then la := i.lat; lo := i.lon; end if;
    if ola is not null then
      parca := sqrt(power((lo-olo)*cos(radians((la+ola)/2))::numeric,2)+power(la-ola,2))*3.14159265/180*8600;
      km := km + parca;
    end if;
    ola := la; olo := lo;
  end loop;
  km := greatest(2,km);
  ham := y.acilis + y.km*km + greatest(0,n-2)*y.durak_ucret;
  if v_arac='araba' then ham := ham*y.araba_carpan/100.0; end if;
  if v_tur='oncelikli' then ham := ham*y.oncelik_carpan/100.0; end if;
  if v_tur='aynigun' then ham := ham*(100-y.aynigun_indirim)/100.0; end if;
  if coalesce((p->>'yukleme')::boolean,false) then ham := ham + y.yukleme_ucret; end if;
  brut := greatest(5,round(ham/5)*5);
  kom := round(brut*y.komisyon/100.0);
  if v_kod<>'' then
    select * into k from indirim where kod=v_kod and aktif;
    if k.kod is null then not_ := 'Kod geçerli değil';
    elsif exists(select 1 from siparis where musteri=auth.uid() and indirim_kodu=v_kod and durum<>'iptal') then not_ := 'Bu kodu daha önce kullandın';
    elsif k.ilk_gonderi and exists(select 1 from siparis where musteri=auth.uid() and durum<>'iptal') then not_ := 'Kod yalnızca ilk gönderide geçerli';
    else
      -- indirim komisyondan karşılanır, kuryenin eline geçen azalmaz
      ind := least(round(brut*k.yuzde/100.0)::int, k.tavan, kom, brut-5);
      not_ := 'Kod uygulandı';
    end if;
  end if;
  return jsonb_build_object('ucret',brut-ind,'brut',brut,'indirim',ind,'komisyon',kom-ind,'km',round(km,1),'kod_notu',not_);
end $$;

create or replace function public.yeni_gonderi(p jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare f jsonb; d jsonb; sid bigint; did bigint; s int := 0; n int; v_ucret int; v_kom int; y ayar;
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
      left(coalesce(d->>'ad',''),60),left(coalesce(d->>'tel',''),20),left(coalesce(d->>'talimat',''),200))
    returning id into did;
    if s>0 then insert into durak_kod(durak_id,kod) values(did,(1000+floor(random()*9000))::int::text); end if;
    s := s+1;
  end loop;
  return sid;
end $$;

create or replace function public.ata(p_id bigint, p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
declare k profil; o siparis;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into k from profil where id=p_kurye and rol='kurye' and onay and musait;
  if k.id is null then raise exception 'Kurye müsait değil'; end if;
  select * into o from siparis where id=p_id;
  if o.arac='araba' and k.arac<>'araba' then raise exception 'Bu iş için arabalı kurye gerekli'; end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='teklif' where id=p_id and durum in ('bekliyor','teklif');
  if not found then raise exception 'Bu iş artık atanamaz'; end if;
end $$;

create or replace function public.vardim(p_durak bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update durak d set varis=now() from siparis s where d.id=p_durak and s.id=d.siparis_id and s.kurye=auth.uid() and d.varis is null and d.bitis is null
    and ((d.sira=0 and s.durum='kabul') or (d.sira>0 and s.durum='alindi'));
  if not found then raise exception 'İşlem yapılamadı'; end if;
end $$;

-- alım (kodsuz) ve teslimat (kodlu) tek işlevden
create or replace function public.durak_bitir(p_durak bigint, p_kod text default '') returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; k durak_kod; y ayar; ek int := 0;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not exists(select 1 from profil where id=auth.uid() and onay) then raise exception 'İşlem yapılamadı'; end if;
  if d.sira=0 and s.durum<>'kabul' then raise exception 'İşlem yapılamadı'; end if;
  if d.sira>0 then
    if s.durum<>'alindi' then raise exception 'İşlem yapılamadı'; end if;
    select * into k from durak_kod where durak_id=p_durak for update;
    if k.deneme>=5 then return 'kilit'; end if;
    if k.kod<>trim(coalesce(p_kod,'')) then update durak_kod set deneme=deneme+1 where durak_id=p_durak; return 'yanlis'; end if;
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

create or replace function public.yonetici_teslim(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update siparis set durum='teslim', teslim_zamani=now() where id=p_id and durum in ('kabul','alindi');
  if found then update durak set bitis=now() where siparis_id=p_id and bitis is null; end if;
end $$;

create or replace function public.kurye_arac(p_id uuid, p_arac text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update profil set arac=p_arac where id=p_id and rol='kurye';
end $$;

create or replace function public.profil_guncelle(p_ad text, p_tel text) returns void language plpgsql security definer set search_path=public as $$
begin
  if trim(p_ad)='' then raise exception 'Ad boş olamaz'; end if;
  update profil set ad=left(trim(p_ad),60), tel=left(trim(p_tel),20) where id=auth.uid();
end $$;

create or replace function public.silme_iste() returns void language sql security definer set search_path=public as
$$ update profil set silme_talebi=now() where id=auth.uid() $$;

create or replace function public.mesaj_gonder(p_metin text, p_kime uuid default null) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or trim(p_metin)='' then raise exception 'Mesaj boş'; end if;
  if p_kime is not null then
    if not yonetici_mi() then raise exception 'Yetki yok'; end if;
    insert into mesaj(kullanici,destekten,metin) values(p_kime,true,left(trim(p_metin),1000));
  else
    if (select count(*) from mesaj where kullanici=auth.uid() and not destekten and olusturma>now()-interval '1 hour')>=30 then raise exception 'Çok fazla mesaj, biraz sonra dene'; end if;
    insert into mesaj(kullanici,metin) values(auth.uid(),left(trim(p_metin),1000));
  end if;
end $$;

create or replace function public.isletme_basvur(p_unvan text, p_vergi_no text, p_daire text) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null or trim(p_unvan)='' or trim(p_vergi_no) !~ '^[0-9]{10,11}$' then raise exception 'Unvan ve 10-11 haneli vergi/kimlik no gerekli'; end if;
  insert into isletme(kullanici,unvan,vergi_no,vergi_dairesi) values(auth.uid(),left(trim(p_unvan),120),trim(p_vergi_no),left(trim(p_daire),60))
  on conflict(kullanici) do update set unvan=excluded.unvan, vergi_no=excluded.vergi_no, vergi_dairesi=excluded.vergi_dairesi, durum='bekliyor';
end $$;

create or replace function public.isletme_karar(p_id uuid, p_onay boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update isletme set durum=case when p_onay then 'onayli' else 'red' end where kullanici=p_id;
end $$;

create or replace function public.indirim_kaydet(p_kod text, p_yuzde int, p_tavan int, p_ilk boolean, p_aktif boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if upper(trim(p_kod)) !~ '^[A-Z0-9]{3,20}$' then raise exception 'Kod 3-20 harf/rakam olmalı (Türkçe harf olmadan)'; end if;
  insert into indirim values(upper(trim(p_kod)),p_yuzde,greatest(0,p_tavan),p_ilk,p_aktif)
  on conflict(kod) do update set yuzde=excluded.yuzde, tavan=excluded.tavan, ilk_gonderi=excluded.ilk_gonderi, aktif=excluded.aktif;
end $$;

create or replace function public.ayar_kaydet(p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update ayar set
    acilis=greatest(0,coalesce((p->>'acilis')::int,acilis)), km=greatest(0,coalesce((p->>'km')::int,km)),
    komisyon=least(100,greatest(0,coalesce((p->>'komisyon')::int,komisyon))),
    oncelik_carpan=greatest(100,coalesce((p->>'oncelik_carpan')::int,oncelik_carpan)),
    aynigun_indirim=least(90,greatest(0,coalesce((p->>'aynigun_indirim')::int,aynigun_indirim))),
    araba_carpan=greatest(100,coalesce((p->>'araba_carpan')::int,araba_carpan)),
    durak_ucret=greatest(0,coalesce((p->>'durak_ucret')::int,durak_ucret)),
    yukleme_ucret=greatest(0,coalesce((p->>'yukleme_ucret')::int,yukleme_ucret)),
    bekleme_ucretsiz=greatest(0,coalesce((p->>'bekleme_ucretsiz')::int,bekleme_ucretsiz)),
    bekleme_dk=greatest(0,coalesce((p->>'bekleme_dk')::int,bekleme_dk))
  where id=1;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.yonetici_mi(), public.hesapla(jsonb), public.yeni_gonderi(jsonb), public.ata(bigint,uuid), public.cevapla(bigint,boolean), public.vardim(bigint), public.durak_bitir(bigint,text), public.yonetici_teslim(bigint), public.iptal_et(bigint), public.musaitlik(boolean), public.kurye_onay(uuid,boolean), public.kurye_arac(uuid,text), public.komisyon_tahsil(uuid), public.profil_guncelle(text,text), public.silme_iste(), public.mesaj_gonder(text,uuid), public.isletme_basvur(text,text,text), public.isletme_karar(uuid,boolean), public.indirim_kaydet(text,int,int,boolean,boolean), public.ayar_kaydet(jsonb) to authenticated;

commit;
select 'Güncelleme tamam' as sonuc;
