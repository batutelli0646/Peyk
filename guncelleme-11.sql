-- Peyk güncelleme 11: yalnız kapı numarası gizlenir, yol mesafesiyle ücret, müşterinin kuryeyi haritada izlemesi.
begin;
-- açık iş listesinde mahalle ve sokak adındaki sayılar kalır; kapı, kat, daire numarası gizlenir
create or replace function public.adres_gizle(a text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(coalesce(a,''),
    '\m(no|numara|kapı|daire|kat|blok|d|k)(\s*[:.]?\s*)[0-9]+[[:alnum:]/-]*','\1\2**','gi'),
    '\m(sokak|sokağı|sok|sk|caddesi|cadde|cad|cd|bulvarı|bulvar|blv)(\.?\s+)[0-9]+[[:alnum:]/-]*(?=\s*(,|$))','\1\2**','gi'),
    '[0-9]+\s*/\s*[0-9]+|[0-9]{5,}','**','g'),
    '\s[0-9]+[a-zA-Z]?\s*$',' **')
$$;

create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',s.komisyon,'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,
      'duraklar',(select jsonb_agg(jsonb_build_object('sira',d.sira,'ilce',d.ilce,
          'adres',public.adres_gizle(d.adres),'talimat',regexp_replace(d.talimat,'[0-9]+','**','g'),
          'lat',round(coalesce(d.lat,i.lat),3),'lon',round(coalesce(d.lon,i.lon),3),'yaklasik',d.lat is null) order by d.sira)
        from durak d left join ilce i on i.ad=d.ilce where d.siparis_id=s.id)) as j
    from siparis s join profil k on k.id=auth.uid() and k.rol='kurye' and k.onay
    where s.durum='bekliyor' and (s.arac='motor' or k.arac='araba')
    order by s.id desc limit 50) x
$$;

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
  if not y.kg_ucret ? (left(v_arac,1)||v_kg) then raise exception 'Ağırlık seçeneği geçersiz'; end if;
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
  -- uygulama yol mesafesi gönderirse o kullanılır; kuş uçuşundan az, çok abartılı olamaz
  km := greatest(km, least(coalesce(nullif(p->>'yol_km','')::numeric,0), km*3+3));
  km := greatest(2,km);
  ham := y.acilis + y.km*km + greatest(0,n-2)*y.durak_ucret;
  if v_arac='araba' then ham := ham*y.araba_carpan/100.0; end if;
  ham := ham + coalesce((y.kg_ucret->>(left(v_arac,1)||v_kg))::int,0);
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

create table if not exists public.kurye_konum(
  kurye uuid primary key references public.profil(id) on delete cascade,
  lat numeric not null, lon numeric not null, zaman timestamptz not null default now());
create table if not exists public.takip(
  siparis_id bigint primary key references public.siparis(id) on delete cascade, zaman timestamptz not null);
-- iki tabloya da doğrudan erişim yok; yalnızca aşağıdaki işlevler
alter table public.kurye_konum enable row level security;
alter table public.takip enable row level security;
revoke all on public.kurye_konum, public.takip from anon, authenticated;

-- kurye konumunu yalnız üzerinde aktif iş varken yazabilir
create or replace function public.konum_yaz(p_lat numeric, p_lon numeric) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from siparis where kurye=auth.uid() and durum in ('kabul','alindi')) then return; end if;
  if p_lat not between 40 and 42 or p_lon not between 27 and 31 then return; end if;
  insert into kurye_konum(kurye,lat,lon,zaman) values(auth.uid(),p_lat,p_lon,now())
  on conflict(kurye) do update set lat=excluded.lat, lon=excluded.lon, zaman=excluded.zaman;
end $$;

-- kuryenin işlerinden birini şu an izleyen var mı
create or replace function public.izleniyor() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from takip t join siparis s on s.id=t.siparis_id
    where s.kurye=auth.uid() and s.durum in ('kabul','alindi') and t.zaman>now()-interval '30 seconds')
$$;

-- müşteri yalnız kendi yoldaki gönderisinin kuryesini görür
create or replace function public.kurye_konumu(p_id bigint) returns jsonb language plpgsql security definer set search_path=public as $$
declare s siparis; k kurye_konum;
begin
  select * into s from siparis where id=p_id and (musteri=auth.uid() or yonetici_mi()) and durum in ('kabul','alindi');
  if s.id is null then raise exception 'Bu gönderi şu an takip edilemiyor'; end if;
  insert into takip values(p_id,now()) on conflict(siparis_id) do update set zaman=excluded.zaman;
  select * into k from kurye_konum where kurye=s.kurye and zaman>now()-interval '30 minutes';
  if k.kurye is null then return null; end if;
  return jsonb_build_object('lat',k.lat,'lon',k.lon,'yas',floor(extract(epoch from now()-k.zaman))::int);
end $$;

revoke execute on function public.adres_gizle(text), public.havuz(), public.hesapla(jsonb), public.konum_yaz(numeric,numeric), public.izleniyor(), public.kurye_konumu(bigint) from public, anon;
grant execute on function public.havuz(), public.hesapla(jsonb), public.konum_yaz(numeric,numeric), public.izleniyor(), public.kurye_konumu(bigint) to authenticated;
commit;
