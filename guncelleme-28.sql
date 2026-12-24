-- Peyk güncelleme 28: BBK'nin 3 km ve 22 km (Google rotası) fiyatlarına göre ayar.
begin;
alter table public.ayar add column if not exists aynigun_indirim_araba int not null default 52;
update public.ayar set acilis=100, motor_ek=20, km=17, km_sinir=25, km_uzak=17, araba_carpan=155, aynigun_indirim=45, aynigun_indirim_araba=52,
  oncelik_carpan=140, komisyon=15 where id=1;
create or replace function public.hesapla_temel(p jsonb) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare sinir int; y ayar; d jsonb; i ilce; k indirim; n int; la numeric; lo numeric; ola numeric; olo numeric; km numeric := 0; parca numeric;
  v_tur text := coalesce(p->>'tur','standart'); v_arac text := coalesce(p->>'arac','motor'); v_kg int := coalesce((p->>'agirlik')::int,2);
  v_kod text := upper(trim(coalesce(p->>'kod',''))); ham numeric; brut int; kom int; ind int := 0; not_ text := '';
  kopru int := 0; guvence int := 0; bildirim int := 0; v_deger int; asya boolean; onceki boolean;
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
    -- yaka değişen her ayakta köprü ücreti (Adalar köprüsüz)
    if i.ad<>'Adalar' then
      asya := i.ad = any(array['Ataşehir','Beykoz','Çekmeköy','Kadıköy','Kartal','Maltepe','Pendik','Sancaktepe','Sultanbeyli','Şile','Tuzla','Ümraniye','Üsküdar']);
      if onceki is not null and asya<>onceki then kopru := kopru + case v_arac when 'araba' then y.kopru_araba else y.kopru_motor end; end if;
      onceki := asya;
    end if;
  end loop;
  -- uygulama yol mesafesi gönderirse o kullanılır; kuş uçuşundan az, çok abartılı olamaz
  km := greatest(km, least(coalesce(nullif(p->>'yol_km','')::numeric,0), km*3+3));
  km := greatest(2,km);
  ham := y.acilis + case when v_arac='motor' then y.motor_ek else 0 end + y.km*least(km,y.km_sinir) + y.km_uzak*greatest(0,km-y.km_sinir) + greatest(0,n-2)*y.durak_ucret;
  if v_arac='araba' then ham := ham*y.araba_carpan/100.0; end if;
  ham := ham + coalesce((y.kg_ucret->>(left(v_arac,1)||v_kg))::int,0);
  if v_tur='oncelikli' then ham := ham*y.oncelik_carpan/100.0; end if;
  if v_tur='aynigun' then ham := ham*(100-case v_arac when 'araba' then y.aynigun_indirim_araba else y.aynigun_indirim end)/100.0; end if;
  if v_arac='araba' and coalesce((p->>'yukleme')::boolean,false) then ham := ham + y.yukleme_ucret; end if;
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
  -- güvence ve bildirim Peyk'in payıdır: kuryeden komisyonla birlikte alınır. Köprü kuryeye kalır.
  v_deger := least(greatest(coalesce(nullif(p->>'deger','')::int,0),0), y.guvence_ust);
  guvence := round(v_deger*y.guvence_binde/1000.0);
  bildirim := y.bildirim_ucret;
  return jsonb_build_object('kopru',kopru,'guvence',guvence,'bildirim_ucret',bildirim,'ucret',brut-ind+kopru+guvence+bildirim,'brut',brut,'indirim',ind,'komisyon',kom-ind+guvence+bildirim,'km',round(km,1),'kod_notu',not_);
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
    isletme_komisyon=least(100,greatest(0,coalesce((p->>'isletme_komisyon')::int,isletme_komisyon))),
    motor_ek=greatest(0,coalesce((p->>'motor_ek')::int,motor_ek)),
    kopru_motor=greatest(0,coalesce((p->>'kopru_motor')::int,kopru_motor)),
    kopru_araba=greatest(0,coalesce((p->>'kopru_araba')::int,kopru_araba)),
    guvence_binde=greatest(0,coalesce((p->>'guvence_binde')::int,guvence_binde)),
    guvence_ust=greatest(0,coalesce((p->>'guvence_ust')::int,guvence_ust)),
    bildirim_ucret=greatest(0,coalesce((p->>'bildirim_ucret')::int,bildirim_ucret)),
    km_uzak=greatest(0,coalesce((p->>'km_uzak')::int,km_uzak)),
    km_sinir=greatest(2,coalesce((p->>'km_sinir')::int,km_sinir)),
    aynigun_indirim_araba=least(90,greatest(0,coalesce((p->>'aynigun_indirim_araba')::int,aynigun_indirim_araba))),
    kg_ucret=kg_ucret || coalesce((select jsonb_object_agg(key,greatest(0,value::int)) from jsonb_each_text(p->'kg') where kg_ucret ? key),'{}'::jsonb)
  where id=1;
end $$;
do $$ begin raise notice 'ayar: %', (select to_jsonb(a) from public.ayar a where id=1); end $$;
commit;
