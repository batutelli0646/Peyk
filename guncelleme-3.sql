-- Peyk güncelleme 3: ağırlığa göre fiyat. guncelleme-2.sql'den sonra bir kez çalıştırın.
begin;
alter table public.ayar add column if not exists kg_ucret jsonb not null default '{"m2":0,"m5":20,"m10":40,"m15":70,"m20":100,"a20":0,"a50":100,"a100":250,"a200":450}';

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
    kg_ucret=kg_ucret || coalesce((select jsonb_object_agg(key,greatest(0,value::int)) from jsonb_each_text(p->'kg') where kg_ucret ? key),'{}'::jsonb)
  where id=1;
end $$;

commit;
select 'Güncelleme 3 tamam' as sonuc;
