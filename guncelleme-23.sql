-- Peyk güncelleme 23: canlı harita, iş düzeltme, müşteriye özel indirim, kuryeye komisyon indirimi.
begin;
alter table public.profil add column if not exists ozel_yuzde int not null default 0, add column if not exists ozel_tutar int not null default 0,
  add column if not exists ozel_kalan int not null default 0, add column if not exists ozel_not text,
  add column if not exists komisyon_indirim int not null default 0;
alter table public.siparis add column if not exists ozel boolean not null default false, add column if not exists komisyon_asil int;

-- fiyat: asıl hesap hesapla_temel'de; kişiye özel indirim koddan büyükse onun yerine geçer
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
    -- indirim yine komisyondan karşılanır; kuryenin eline geçen azalmaz
    ind := least(case when k.ozel_yuzde>0 then round((r->>'brut')::int*k.ozel_yuzde/100.0)::int else k.ozel_tutar end,
                 (r->>'komisyon')::int+(r->>'indirim')::int, (r->>'brut')::int-5);
    if ind>(r->>'indirim')::int then
      r := r || jsonb_build_object('ucret',(r->>'brut')::int-ind,'indirim',ind,'komisyon',(r->>'komisyon')::int+(r->>'indirim')::int-ind,'kod_notu','Sana özel indirim uygulandı');
      perform set_config('peyk.ozel','1',true);
    end if;
  end if;
  return r;
end $$;

create or replace function public.kurye_komisyonu(p_kom int, p_indirim int, p_yuzde int) returns int language sql immutable as $$
  select case when coalesce(p_yuzde,0)=0 then p_kom else greatest(least(p_kom,0), round((p_kom+p_indirim)*(100-p_yuzde)/100.0)::int-p_indirim) end
$$;

create or replace function public.ozel_uygula() returns trigger language plpgsql security definer set search_path=public as $$
declare pct int; geri boolean := coalesce(current_setting('peyk.geri',true),'')='1';
begin
  if geri then return new; end if;
  if tg_op='INSERT' then
    if coalesce(current_setting('peyk.ozel',true),'')='1' and new.indirim>0 then
      new.ozel := true; new.indirim_kodu := null;
      update profil set ozel_kalan=ozel_kalan-1 where id=new.musteri and ozel_kalan>0;
      perform set_config('peyk.ozel','',true);
    end if;
    return new;
  end if;
  -- iptal edilen gönderinin indirim hakkı geri gelir
  if new.durum='iptal' and old.durum<>'iptal' and old.ozel then update profil set ozel_kalan=ozel_kalan+1 where id=old.musteri; end if;
  if new.kurye is distinct from old.kurye then
    if old.komisyon_asil is not null then new.komisyon := old.komisyon_asil; new.komisyon_asil := null; end if;
    if new.kurye is not null then
      select komisyon_indirim into pct from profil where id=new.kurye;
      if pct>0 then new.komisyon_asil := new.komisyon; new.komisyon := kurye_komisyonu(new.komisyon,new.indirim,pct); end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists a_ozel on public.siparis;
create trigger a_ozel before insert or update of durum, kurye on public.siparis for each row execute function public.ozel_uygula();

create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',public.kurye_komisyonu(s.komisyon,s.indirim,k.komisyon_indirim),'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,'veresiye',s.veresiye,
      'duraklar',(select jsonb_agg(jsonb_build_object('sira',d.sira,'ilce',d.ilce,
          'adres',public.adres_gizle(d.adres),'talimat',regexp_replace(d.talimat,'[0-9]+','**','g'),
          'lat',round(coalesce(d.lat,i.lat),3),'lon',round(coalesce(d.lon,i.lon),3),'yaklasik',d.lat is null) order by d.sira)
        from durak d left join ilce i on i.ad=d.ilce where d.siparis_id=s.id)) as j
    from siparis s join profil k on k.id=auth.uid() and k.rol='kurye' and k.onay
    where s.durum='bekliyor' and (s.arac='motor' or k.arac='araba')
      and (s.tur<>'oncelikli' or k.arac='motor')
      -- elinde acil iş olan kurye yalnız gün içi ve ileri tarihli işleri görür
      and (s.tur in ('aynigun','ileri') or not exists(select 1 from siparis a where a.kurye=k.id and a.durum in ('kabul','alindi') and a.tur='oncelikli'))
    order by s.id desc) x
$$;

create or replace function public.ozel_indirim_ver(p_id uuid, p_yuzde int, p_tutar int, p_adet int, p_not text default '') returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_adet=0 then
    update profil set ozel_yuzde=0, ozel_tutar=0, ozel_kalan=0, ozel_not=null where id=p_id;
    return;
  end if;
  if p_adet<1 or p_adet>100 then raise exception 'Gönderi sayısı 1 ile 100 arası olmalı'; end if;
  if (coalesce(p_yuzde,0)>0)=(coalesce(p_tutar,0)>0) then raise exception 'Yüzde ya da tutar, yalnız birini yaz'; end if;
  if p_yuzde>100 or p_yuzde<0 or p_tutar<0 then raise exception 'Geçersiz indirim'; end if;
  update profil set ozel_yuzde=coalesce(p_yuzde,0), ozel_tutar=coalesce(p_tutar,0), ozel_kalan=p_adet, ozel_not=left(coalesce(p_not,''),100) where id=p_id and rol='musteri';
  if not found then raise exception 'Müşteri bulunamadı'; end if;
  perform bildir(p_id,'Sana özel indirim tanımlandı'); perform gonder_durt();
end $$;

create or replace function public.kurye_indirim(p_id uuid, p_yuzde int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_yuzde is null or p_yuzde<0 or p_yuzde>100 then raise exception 'İndirim 0 ile 100 arası olmalı'; end if;
  update profil set komisyon_indirim=p_yuzde where id=p_id and rol='kurye';
end $$;

create or replace function public.yonetici_konumlar() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('kurye',kurye,'lat',lat,'lon',lon,'zaman',zaman)),'[]'::jsonb) from kurye_konum where zaman>now()-interval '1 day');
end $$;

create or replace function public.yonetici_duzenle(p_id bigint, p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare o siparis; d jsonb; x durak; yeni int; taban int; adres_degisti boolean := false;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into o from siparis where id=p_id for update;
  if o.id is null or o.durum not in ('bekliyor','kabul','alindi') then raise exception 'Yalnız süren işler düzeltilebilir'; end if;
  yeni := nullif(p->>'ucret','')::int;
  if yeni is not null and yeni<>o.ucret then
    if yeni<1 or yeni>1000000 then raise exception 'Geçersiz ücret'; end if;
    -- komisyon oranı korunur
    taban := o.ucret+o.indirim;
    update siparis set ucret=yeni,
      komisyon=round((yeni+o.indirim)*(o.komisyon+o.indirim)::numeric/taban)-o.indirim,
      komisyon_asil=round((yeni+o.indirim)*(o.komisyon_asil+o.indirim)::numeric/taban)-o.indirim
    where id=p_id;
  end if;
  for d in select * from jsonb_array_elements(coalesce(p->'duraklar','[]'::jsonb)) loop
    select * into x from durak where id=(d->>'id')::bigint and siparis_id=p_id;
    if x.id is null or x.bitis is not null then continue; end if;
    if trim(coalesce(d->>'adres',x.adres))='' then raise exception 'Adres boş olamaz'; end if;
    if not exists(select 1 from ilce where ad=coalesce(d->>'ilce',x.ilce)) then raise exception 'İlçe seç'; end if;
    if left(coalesce(d->>'adres',x.adres),200)<>x.adres or coalesce(d->>'ilce',x.ilce)<>x.ilce then
      -- eski harita noktası yeni adrese ait değil
      update durak set adres=left(coalesce(d->>'adres',x.adres),200), ilce=coalesce(d->>'ilce',x.ilce), lat=null, lon=null, bina='', kat='', daire='', varis=null where id=x.id;
      adres_degisti := true;
    end if;
    if d ? 'ad' then update durak set ad=left(d->>'ad',60) where id=x.id and ad is distinct from left(d->>'ad',60); end if;
    if coalesce(d->>'tel','')<>'' then
      if d->>'tel' !~ '^0[0-9]{10}$' then raise exception 'Telefon 0 ile başlayan 11 hane olmalı'; end if;
      update durak set tel=d->>'tel' where id=x.id and tel<>'' and tel<>d->>'tel';
      update durak_tel set tel=d->>'tel' where durak_id=x.id and tel<>d->>'tel';
    end if;
  end loop;
  if adres_degisti then
    update siparis s set alim=a.ilce, alim_adres=a.adres, teslim=b.ilce, teslim_adres=b.adres
    from (select ilce,adres from durak where siparis_id=p_id order by sira limit 1) a,
         (select ilce,adres from durak where siparis_id=p_id order by sira desc limit 1) b where s.id=p_id;
  end if;
  if o.kurye is not null then perform bildir(o.kurye,'İş bilgisi değişti (No. '||p_id||')'); perform gonder_durt(); end if;
end $$;

create or replace function public.kurye_degistir(p_id bigint, p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
declare o siparis; k profil;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into o from siparis where id=p_id for update;
  if o.id is null or o.durum not in ('bekliyor','kabul','alindi') then raise exception 'Yalnız süren işlerde kurye değişir'; end if;
  if o.kurye is not distinct from p_kurye then return; end if;
  if p_kurye is null then
    if o.durum='alindi' then raise exception 'Paket kuryede: havuza dönemez, başka kurye seç'; end if;
    update siparis set durum='bekliyor', kurye=null, kurye_ad=null where id=p_id;
  else
    select * into k from profil where id=p_kurye and rol='kurye' and onay and silindi is null;
    if k.id is null then raise exception 'Onaylı kurye seç'; end if;
    if o.tur='oncelikli' and k.arac<>'motor' then raise exception 'Acil işi yalnız motokurye alabilir'; end if;
    if o.arac='araba' and k.arac<>'araba' then raise exception 'Bu iş araba istiyor'; end if;
    update siparis set kurye=k.id, kurye_ad=k.ad, durum=case when durum='bekliyor' then 'kabul' else durum end, kabul_zamani=now() where id=p_id;
    perform bildir(k.id,'Sana iş verildi (No. '||p_id||')');
  end if;
  update durak set varis=null where siparis_id=p_id and bitis is null;
  if o.kurye is not null then perform bildir(o.kurye,'İş senden alındı (No. '||p_id||')'); end if;
  perform gonder_durt();
end $$;

revoke execute on function public.hesapla_temel(jsonb), public.hesapla(jsonb), public.kurye_komisyonu(int,int,int), public.ozel_uygula(), public.havuz(),
  public.ozel_indirim_ver(uuid,int,int,int,text), public.kurye_indirim(uuid,int), public.yonetici_konumlar(), public.yonetici_duzenle(bigint,jsonb), public.kurye_degistir(bigint,uuid) from public, anon, authenticated;
grant execute on function public.hesapla(jsonb), public.havuz(), public.ozel_indirim_ver(uuid,int,int,int,text), public.kurye_indirim(uuid,int),
  public.yonetici_konumlar(), public.yonetici_duzenle(bigint,jsonb), public.kurye_degistir(bigint,uuid) to authenticated;
create or replace function public.islemler() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('islem',islem,'zaman',zaman,'geri',geri,'metin',metin) order by son desc),'[]'::jsonb) from (
    select islem, max(id) son, min(zaman) zaman, bool_and(geri_alindi is not null) geri, (array_agg(
      case tablo
        when 'bakiye_yukleme' then 'Bakiye '||(yeni->>'tutar')||' ₺ · '||coalesce((select ad from profil where id=(yeni->>'kurye')::uuid),'')
        when 'siparis' then case when ekleme then 'İş oluşturuldu #'||anahtar
          when eski->>'durum' is distinct from yeni->>'durum' then 'İş #'||anahtar||' '||case yeni->>'durum' when 'teslim' then 'teslim edildi' when 'iptal' then 'iptal edildi' else 'güncellendi' end
          when eski->>'tahsil_zamani' is distinct from yeni->>'tahsil_zamani' then 'Tahsilat işaretlendi'
          when eski->>'kurye' is distinct from yeni->>'kurye' then 'İş #'||anahtar||' kurye değişti' else 'İş #'||anahtar||' düzeltildi' end
        when 'ayar' then 'Fiyatlar değişti'
        when 'indirim' then 'İndirim kodu '||anahtar
        when 'isletme' then 'İşletme: '||(yeni->>'unvan')||' · '||case yeni->>'durum' when 'onayli' then 'onaylandı' when 'red' then 'reddedildi / onay kaldırıldı' else 'güncellendi' end
        when 'mesaj' then 'Destek yanıtı: '||left(yeni->>'metin',30)
        when 'profil' then (yeni->>'ad')||' · '||case when eski->>'onay' is distinct from yeni->>'onay' then case when (yeni->>'onay')::boolean then 'kurye onaylandı' else 'kurye onayı kaldırıldı' end
          when eski->>'arac' is distinct from yeni->>'arac' then 'araç değişti' when eski->>'silinecek' is distinct from yeni->>'silinecek' then 'veri silme planlandı'
          when eski->>'saklandi' is distinct from yeni->>'saklandi' then 'kaydı saklandı' when eski->>'ozel_kalan' is distinct from yeni->>'ozel_kalan' then 'özel indirim' when eski->>'komisyon_indirim' is distinct from yeni->>'komisyon_indirim' then 'komisyon indirimi %'||(yeni->>'komisyon_indirim') else 'güncellendi' end
        else 'Ayrıntı' end
      order by case tablo when 'bakiye_yukleme' then 0 when 'siparis' then 1 when 'durak' then 9 when 'durak_tel' then 9 when 'eposta' then 9 else 2 end, id))[1] metin
    from islem_gunlugu group by islem order by max(id) desc limit 30) l);
end $$;
commit;
