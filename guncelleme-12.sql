-- Peyk güncelleme 12: iş alma sınırları, acil komisyonu, telefon kuralı, kurye belgeleri, tüm açık işler.
begin;
alter table public.ayar add column if not exists acil_komisyon int not null default 5;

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
  kom := round(brut*(case when v_tur='oncelikli' then y.acil_komisyon else y.komisyon end)/100.0);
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
    bekleme_dk=greatest(0,coalesce((p->>'bekleme_dk')::int,bekleme_dk)),
    acil_komisyon=least(100,greatest(0,coalesce((p->>'acil_komisyon')::int,acil_komisyon))),
    kg_ucret=kg_ucret || coalesce((select jsonb_object_agg(key,greatest(0,value::int)) from jsonb_each_text(p->'kg') where kg_ucret ? key),'{}'::jsonb)
  where id=1;
end $$;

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
      -- elinde acil iş olan kurye yalnız gün içi işleri görür
      and (s.tur='aynigun' or not exists(select 1 from siparis a where a.kurye=k.id and a.durum in ('kabul','alindi') and a.tur='oncelikli'))
    order by s.id desc) x
$$;

-- aynı anda en fazla 1 acil, 2 normal (ileri tarihli dahil), 5 gün içi: toplam 8
create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil; t text; n int; acil int; normal int; gunici int;
begin
  -- kurye satırı kilitlenir: aynı anda iki iş alınarak sınır aşılamaz
  select * into k from profil where id=auth.uid() and rol='kurye' and onay for update;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  select tur into t from siparis where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba') for update;
  if t is null then raise exception 'Bu iş artık açık değil'; end if;
  select count(*), count(*) filter (where tur='oncelikli'), count(*) filter (where tur in ('standart','ileri')), count(*) filter (where tur='aynigun')
    into n, acil, normal, gunici from siparis where kurye=k.id and durum in ('kabul','alindi');
  if n>=8 then raise exception 'Aynı anda en fazla 8 iş alabilirsin'; end if;
  if t='oncelikli' then
    if acil>=1 then raise exception 'Aynı anda yalnız 1 acil iş alabilirsin'; end if;
    if n>2 then raise exception 'Acil işi, elinde en fazla 2 iş varken alabilirsin'; end if;
  elsif t='aynigun' then
    if gunici>=5 then raise exception 'Aynı anda en fazla 5 gün içi iş alabilirsin'; end if;
  else
    if acil>0 then raise exception 'Acil iş varken yalnız gün içi iş alabilirsin'; end if;
    if normal>=2 then raise exception 'Aynı anda en fazla 2 normal iş alabilirsin'; end if;
  end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id;
end $$;

-- her adres için telefon: yalnız rakam, 0 ile başlayan 11 hane
create or replace function public.durak_telefon() returns trigger language plpgsql as $$
begin
  new.tel := regexp_replace(regexp_replace(coalesce(new.tel,''),'[^0-9]','','g'),'^90','0');
  if new.tel !~ '^0[0-9]{10}$' then raise exception 'Gönderen ve alıcı telefonu 0 ile başlayan 11 haneli olmalı'; end if;
  return new;
end $$;
drop trigger if exists telefon on public.durak;
create trigger telefon before insert on public.durak for each row execute function public.durak_telefon();

-- kurye belgeleri: tabloya doğrudan erişim yok; yalnız sahibi ve yönetici okur
create table if not exists public.kurye_belge(
  kurye uuid not null references public.profil(id) on delete cascade,
  tur text not null check(tur in ('kimlik','sicil','vergi','ehliyet','ruhsat')),
  dosya text not null, zaman timestamptz not null default now(), primary key(kurye,tur));
alter table public.kurye_belge enable row level security;
revoke all on public.kurye_belge from anon, authenticated;

create or replace function public.belge_yukle(p_tur text, p_dosya text) returns void language plpgsql security definer set search_path=public as $$
declare k profil;
begin
  select * into k from profil where id=auth.uid() and rol='kurye';
  if k.id is null then raise exception 'Yetki yok'; end if;
  if coalesce(p_dosya,'') !~ '^data:(image/jpeg|application/pdf);base64,' or length(p_dosya)>2100000 then raise exception 'Fotoğraf ya da en fazla 1,5 MB PDF yükle'; end if;
  if k.onay and exists(select 1 from kurye_belge where kurye=k.id and tur=p_tur) then raise exception 'Onaylı belgeyi değiştirmek için destekten yaz'; end if;
  insert into kurye_belge(kurye,tur,dosya) values(k.id,p_tur,p_dosya) on conflict(kurye,tur) do update set dosya=excluded.dosya, zaman=now();
end $$;
create or replace function public.belge_ozet() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('kurye',kurye,'tur',tur,'zaman',zaman)),'[]'::jsonb) from kurye_belge where kurye=auth.uid() or yonetici_mi()
$$;
create or replace function public.belge_getir(p_kurye uuid, p_tur text) returns text language sql stable security definer set search_path=public as $$
  select dosya from kurye_belge where kurye=p_kurye and tur=p_tur and (kurye=auth.uid() or yonetici_mi())
$$;

-- beş belge tamamlanmadan kurye onaylanamaz
create or replace function public.kurye_onay(p_id uuid, p_onay boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_onay and (select count(*) from kurye_belge where kurye=p_id)<5 then raise exception 'Kuryenin belgeleri eksik'; end if;
  update profil set onay=p_onay where id=p_id and rol='kurye';
end $$;

revoke execute on function public.hesapla(jsonb), public.ayar_kaydet(jsonb), public.havuz(), public.basvur(bigint,boolean), public.durak_telefon(), public.belge_yukle(text,text), public.belge_ozet(), public.belge_getir(uuid,text), public.kurye_onay(uuid,boolean) from public, anon;
grant execute on function public.hesapla(jsonb), public.ayar_kaydet(jsonb), public.havuz(), public.basvur(bigint,boolean), public.belge_yukle(text,text), public.belge_ozet(), public.belge_getir(uuid,text), public.kurye_onay(uuid,boolean) to authenticated;
commit;
