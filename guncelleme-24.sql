-- Peyk güncelleme 24: sınırsız müşteri indirimi (bedava dahil), saate ve ilçeye göre fiyat.
begin;
alter table public.siparis drop constraint if exists siparis_ucret_check;
alter table public.siparis add constraint siparis_ucret_check check(ucret>=0);
alter table public.ayar add column if not exists saat_zam jsonb not null default '[]'::jsonb, add column if not exists ilce_zam jsonb not null default '{}'::jsonb;

create or replace function public.saat_farki(p_an timestamptz) returns int language sql stable security definer set search_path=public as $$
  select coalesce((select (d->>'yuzde')::int from ayar, jsonb_array_elements(saat_zam) with ordinality as t(d,n), lateral (select (coalesce(p_an,now()) at time zone 'Europe/Istanbul')::time s) z
    where ayar.id=1 and case when (d->>'bas')::time<(d->>'bit')::time then z.s>=(d->>'bas')::time and z.s<(d->>'bit')::time
      else z.s>=(d->>'bas')::time or z.s<(d->>'bit')::time end order by n limit 1),0)
$$;
-- adreslerin ilçelerinden farkı en yüksek olan uygulanır
create or replace function public.ilce_farki(p_duraklar jsonb) returns int language sql stable security definer set search_path=public as $$
  select coalesce((select max(coalesce((a.ilce_zam->>(d->>'ilce'))::int,0)) from ayar a, jsonb_array_elements(p_duraklar) d where a.id=1),0)
$$;

create or replace function public.saat_fiyat_kaydet(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare d jsonb;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  p := p->'dilimler';
  if p is null or jsonb_typeof(p)<>'array' or jsonb_array_length(p)>6 then raise exception 'En fazla 6 saat dilimi olabilir'; end if;
  for d in select * from jsonb_array_elements(p) loop
    if coalesce(d->>'bas','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or coalesce(d->>'bit','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or d->>'bas'=d->>'bit' then raise exception 'Saatleri 17:00 biçiminde yaz'; end if;
    if (d->>'yuzde') is null or (d->>'yuzde')::int not between -50 and 200 then raise exception 'Yüzde -50 ile 200 arası olmalı'; end if;
  end loop;
  update ayar set saat_zam=p where id=1;
end $$;
create or replace function public.ilce_fiyat_kaydet(p_ilce text, p_yuzde int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from ilce where ad=p_ilce) then raise exception 'İlçe seç'; end if;
  if p_yuzde is null or p_yuzde not between -50 and 200 then raise exception 'Yüzde -50 ile 200 arası olmalı'; end if;
  update ayar set ilce_zam=case when p_yuzde=0 then ilce_zam-p_ilce else ilce_zam||jsonb_build_object(p_ilce,p_yuzde) end where id=1;
end $$;

create or replace function public.hesapla_temel(p jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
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
  -- saat dilimi ve ilçe farkı (yönetici belirler)
  ham := ham*(100+public.saat_farki(case when v_tur='ileri' then nullif(p->>'planli','')::timestamptz end))/100.0;
  ham := ham*(100+public.ilce_farki(p->'duraklar'))/100.0;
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

create or replace function public.hesapla(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare r jsonb; k profil; ind int;
begin
  r := hesapla_temel(p);
  perform set_config('peyk.ozel','',true);
  select * into k from profil where id=auth.uid();
  if k.ozel_kalan>0 then
    -- kuryenin payı değişmez: fark komisyondan düşer, gerekirse kurye alacaklı olur (bedava dahil)
    ind := least(case when k.ozel_yuzde>0 then round((r->>'brut')::int*k.ozel_yuzde/100.0)::int else k.ozel_tutar end,
                 (r->>'brut')::int);
    if ind>(r->>'indirim')::int then
      r := r || jsonb_build_object('ucret',(r->>'brut')::int-ind,'indirim',ind,'komisyon',(r->>'komisyon')::int+(r->>'indirim')::int-ind,'kod_notu','Sana özel indirim uygulandı');
      perform set_config('peyk.ozel','1',true);
    end if;
  end if;
  return r;
end $$;

create or replace function public.kurye_komisyonu(p_kom int, p_indirim int, p_yuzde int) returns int language sql immutable as $$
  select case when coalesce(p_yuzde,0)=0 then p_kom else round((p_kom+p_indirim)*(100-p_yuzde)/100.0)::int-p_indirim end
$$;

-- eksi komisyon (kuryenin alacağı) yalnız teslimden sonra bakiyeye geçer
create or replace function public.bakiye(p_kurye uuid) returns int language sql stable security definer set search_path=public as $$
  select (coalesce((select sum(tutar) from bakiye_yukleme where kurye=p_kurye),0)
    - coalesce((select sum(komisyon) from siparis where kurye=p_kurye and not veresiye and durum in ('kabul','alindi','teslim') and not komisyon_odendi and (komisyon>0 or durum='teslim')),0)
    + coalesce((select sum(ucret-komisyon) from siparis where kurye=p_kurye and veresiye and durum='teslim'),0)
    - coalesce((select sum(ceza) from birakma where kurye=p_kurye and not ceza_odendi),0))::int
$$;

revoke execute on function public.saat_farki(timestamptz), public.ilce_farki(jsonb), public.saat_fiyat_kaydet(jsonb), public.ilce_fiyat_kaydet(text,int), public.hesapla_temel(jsonb) from public, anon, authenticated;
grant execute on function public.saat_fiyat_kaydet(jsonb), public.ilce_fiyat_kaydet(text,int) to authenticated;
commit;
