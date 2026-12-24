-- Peyk güncelleme 18: onaylı işletmeye 50 teslimat adresi ve her gün tekrarlayan iş.
begin;
create or replace function public.hesapla(p jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare sinir int; y ayar; d jsonb; i ilce; k indirim; n int; la numeric; lo numeric; ola numeric; olo numeric; km numeric := 0; parca numeric;
  v_tur text := coalesce(p->>'tur','standart'); v_arac text := coalesce(p->>'arac','motor'); v_kg int := coalesce((p->>'agirlik')::int,2);
  v_kod text := upper(trim(coalesce(p->>'kod',''))); ham numeric; brut int; kom int; ind int := 0; not_ text := '';
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  select * into y from ayar where id=1;
  n := jsonb_array_length(coalesce(p->'duraklar','[]'::jsonb));
  sinir := case when exists(select 1 from isletme where kullanici=auth.uid() and durum='onayli') then 51 else 6 end;
  if n<2 or n>sinir then raise exception 'En az 1, en fazla % teslimat adresi olmalı', sinir-1; end if;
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

create table if not exists public.tekrar(
  id bigint generated always as identity primary key,
  musteri uuid not null references public.profil(id) on delete cascade,
  veri jsonb not null, saat time not null, son_gun date, hata text, olusturma timestamptz not null default now());
alter table public.tekrar enable row level security;
drop policy if exists tekrar_oku on public.tekrar;
create policy tekrar_oku on public.tekrar for select using (musteri=auth.uid() or yonetici_mi());
revoke all on public.tekrar from anon, authenticated;
grant select on public.tekrar to authenticated;

create or replace function public.tekrar_ekle(p_siparis bigint, p_saat time) returns void language plpgsql security definer set search_path=public as $$
declare o siparis; v jsonb; simdi timestamp := now() at time zone 'Europe/Istanbul';
begin
  if not exists(select 1 from isletme where kullanici=auth.uid() and durum='onayli') then raise exception 'Yalnız onaylı işletmeler için'; end if;
  select * into o from siparis where id=p_siparis and musteri=auth.uid();
  if o.id is null or p_saat is null then raise exception 'Gönderi veya saat bulunamadı'; end if;
  if (select count(*) from tekrar where musteri=auth.uid())>=10 then raise exception 'En fazla 10 tekrarlayan iş olabilir'; end if;
  select jsonb_build_object('tur',case when o.tur='ileri' then 'standart' else o.tur end,'arac',o.arac,'agirlik',o.agirlik,'icerik',o.icerik,'yukleme',o.yukleme,
    'duraklar',(select jsonb_agg(jsonb_build_object('adres',d.adres,'ilce',d.ilce,'lat',d.lat,'lon',d.lon,'bina',d.bina,'kat',d.kat,'daire',d.daire,'ad',d.ad,
       'tel',coalesce(nullif(d.tel,''),t.tel,''),'talimat',d.talimat) order by d.sira) from durak d left join durak_tel t on t.durak_id=d.id where d.siparis_id=o.id)) into v;
  insert into tekrar(musteri,veri,saat,son_gun) values(auth.uid(),v,p_saat,case when p_saat<=simdi::time then simdi::date end);
end $$;

create or replace function public.tekrar_sil(p_id bigint) returns void language sql security definer set search_path=public as $$
  delete from tekrar where id=p_id and (musteri=auth.uid() or yonetici_mi())
$$;

-- yalnız zamanlayıcı çağırır: saati gelen işi müşterinin adına açar (günde bir kez)
create or replace function public.tekrar_calistir() returns void language plpgsql security definer set search_path=public as $$
declare r tekrar; simdi timestamp := now() at time zone 'Europe/Istanbul';
begin
  for r in select * from tekrar where (son_gun is null or son_gun<simdi::date) and saat<=simdi::time for update skip locked loop
    perform set_config('request.jwt.claim.sub', r.musteri::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub',r.musteri,'role','authenticated')::text, true);
    begin
      if not exists(select 1 from isletme where kullanici=r.musteri and durum='onayli') then raise exception 'İşletme onayı yok'; end if;
      perform yeni_gonderi(r.veri);
      update tekrar set son_gun=simdi::date, hata=null where id=r.id;
    exception when others then
      update tekrar set son_gun=simdi::date, hata=sqlerrm where id=r.id;
    end;
  end loop;
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '', true);
end $$;

revoke execute on function public.hesapla(jsonb), public.tekrar_ekle(bigint,time), public.tekrar_sil(bigint), public.tekrar_calistir() from public, anon, authenticated;
grant execute on function public.hesapla(jsonb), public.tekrar_ekle(bigint,time), public.tekrar_sil(bigint) to authenticated;

do $$ begin
  if exists(select 1 from pg_available_extensions where name='pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('peyk-tekrar','*/5 * * * *','select public.tekrar_calistir()');
  end if;
end $$;
commit;
