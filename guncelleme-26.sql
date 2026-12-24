-- Peyk güncelleme 26: motorda yükleme kalktı, motor açılışına +20 ₺; köprü, güvence (%1,6, en çok 20.000 ₺) ve bildirim ücreti.
begin;
alter table public.ayar
  add column if not exists motor_ek int not null default 20,
  add column if not exists kopru_motor int not null default 25,
  add column if not exists kopru_araba int not null default 59,
  add column if not exists guvence_binde int not null default 16,
  add column if not exists guvence_ust int not null default 20000,
  add column if not exists bildirim_ucret int not null default 10;
alter table public.siparis
  add column if not exists kopru int not null default 0,
  add column if not exists guvence int not null default 0,
  add column if not exists bildirim_ucret int not null default 0;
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
  ham := y.acilis + case when v_arac='motor' then y.motor_ek else 0 end + y.km*km + greatest(0,n-2)*y.durak_ucret;
  if v_arac='araba' then ham := ham*y.araba_carpan/100.0; end if;
  ham := ham + coalesce((y.kg_ucret->>(left(v_arac,1)||v_kg))::int,0);
  if v_tur='oncelikli' then ham := ham*y.oncelik_carpan/100.0; end if;
  if v_tur='aynigun' then ham := ham*(100-y.aynigun_indirim)/100.0; end if;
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
      r := r || jsonb_build_object('ucret',(r->>'brut')::int-ind+(r->>'kopru')::int+(r->>'guvence')::int+(r->>'bildirim_ucret')::int,'indirim',ind,'komisyon',(r->>'komisyon')::int+(r->>'indirim')::int-ind,'kod_notu','Sana özel indirim uygulandı');
      perform set_config('peyk.ozel','1',true);
    end if;
  end if;
  return r;
end $$;

create or replace function public.yeni_gonderi(p jsonb) returns bigint language plpgsql security definer set search_path=public as $$
declare f jsonb; d jsonb; sid bigint; s int := 0; n int; v_ucret int; v_kom int; y ayar; v_plat int; v_ek int;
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
  if yonetici_mi() and nullif(p->>'ucret','') is not null then v_ucret := greatest(1,(p->>'ucret')::int); 
    v_plat := (f->>'guvence')::int+(f->>'bildirim_ucret')::int; v_ek := v_plat+(f->>'kopru')::int;
    if v_ucret<=v_ek then raise exception 'Ücret % ₺ üzerinde olmalı (köprü, güvence, bildirim)', v_ek; end if;
    v_kom := round((v_ucret-v_ek)*y.komisyon/100.0)+v_plat; end if;
  insert into siparis(musteri,gonderen,alim,teslim,alim_adres,teslim_adres,alici_tel,notu,ucret,komisyon,tur,arac,planli,agirlik,icerik,deger,yukleme,odeyen,indirim_kodu,indirim,kopru,guvence,bildirim_ucret)
  values(auth.uid(), left(coalesce(nullif(trim(ilk->>'ad'),''),(select ad from profil where id=auth.uid())),80), ilk->>'ilce', son->>'ilce',
    left(ilk->>'adres',200), left(son->>'adres',200), left(coalesce(son->>'tel',''),20), left(coalesce(son->>'talimat',''),200), v_ucret, v_kom,
    v_tur, coalesce(p->>'arac','motor'), case when v_tur='ileri' then v_planli end, coalesce((p->>'agirlik')::int,2),
    left(coalesce(p->>'icerik',''),100), least(y.guvence_ust,greatest(0,coalesce(nullif(p->>'deger','')::int,0))), coalesce(p->>'arac','motor')='araba' and coalesce((p->>'yukleme')::boolean,false),
    case when p->>'odeyen'='alici' then 'alici' else 'gonderen' end,
    case when (f->>'indirim')::int>0 then upper(trim(p->>'kod')) end, (f->>'indirim')::int,
    (f->>'kopru')::int, (f->>'guvence')::int, (f->>'bildirim_ucret')::int)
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
      if pct>0 then new.komisyon_asil := new.komisyon; new.komisyon := kurye_komisyonu(new.komisyon-new.guvence-new.bildirim_ucret,new.indirim,pct)+new.guvence+new.bildirim_ucret; end if;
    end if;
  end if;
  return new;
end $$;

create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',public.kurye_komisyonu(s.komisyon-s.guvence-s.bildirim_ucret,s.indirim,k.komisyon_indirim)+s.guvence+s.bildirim_ucret,
      'kopru',s.kopru,'guvence',s.guvence,'bildirim_ucret',s.bildirim_ucret,'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,'veresiye',s.veresiye,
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

create or replace function public.yonetici_duzenle(p_id bigint, p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare o siparis; d jsonb; x durak; yeni int; taban int; adres_degisti boolean := false; plat int; ek int;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into o from siparis where id=p_id for update;
  if o.id is null or o.durum not in ('bekliyor','kabul','alindi') then raise exception 'Yalnız süren işler düzeltilebilir'; end if;
  yeni := nullif(p->>'ucret','')::int;
  if yeni is not null and yeni<>o.ucret then
    if yeni<1 or yeni>1000000 then raise exception 'Geçersiz ücret'; end if;
    -- komisyon oranı korunur; köprü, güvence ve bildirim sabit kalır
    plat := o.guvence+o.bildirim_ucret; ek := plat+o.kopru;
    if yeni<=ek then raise exception 'Ücret % ₺ üzerinde olmalı (köprü, güvence, bildirim)', ek; end if;
    taban := greatest(1,o.ucret-ek+o.indirim);
    update siparis set ucret=yeni,
      komisyon=round((yeni-ek+o.indirim)*(o.komisyon-plat+o.indirim)::numeric/taban)-o.indirim+plat,
      komisyon_asil=round((yeni-ek+o.indirim)*(o.komisyon_asil-plat+o.indirim)::numeric/taban)-o.indirim+plat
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
    kg_ucret=kg_ucret || coalesce((select jsonb_object_agg(key,greatest(0,value::int)) from jsonb_each_text(p->'kg') where kg_ucret ? key),'{}'::jsonb)
  where id=1;
end $$;

create or replace function public.tekrar_ekle(p_siparis bigint, p_saat time) returns void language plpgsql security definer set search_path=public as $$
declare o siparis; v jsonb; simdi timestamp := now() at time zone 'Europe/Istanbul';
begin
  if not exists(select 1 from isletme where kullanici=auth.uid() and durum='onayli') then raise exception 'Yalnız onaylı işletmeler için'; end if;
  select * into o from siparis where id=p_siparis and musteri=auth.uid();
  if o.id is null or p_saat is null then raise exception 'Gönderi veya saat bulunamadı'; end if;
  if (select count(*) from tekrar where musteri=auth.uid())>=10 then raise exception 'En fazla 10 tekrarlayan iş olabilir'; end if;
  select jsonb_build_object('tur',case when o.tur='ileri' then 'standart' else o.tur end,'arac',o.arac,'agirlik',o.agirlik,'icerik',o.icerik,'yukleme',o.yukleme,'deger',o.deger,
    'duraklar',(select jsonb_agg(jsonb_build_object('adres',d.adres,'ilce',d.ilce,'lat',d.lat,'lon',d.lon,'bina',d.bina,'kat',d.kat,'daire',d.daire,'ad',d.ad,
       'tel',coalesce(nullif(d.tel,''),t.tel,''),'talimat',d.talimat) order by d.sira) from durak d left join durak_tel t on t.durak_id=d.id where d.siparis_id=o.id)) into v;
  insert into tekrar(musteri,veri,saat,son_gun) values(auth.uid(),v,p_saat,case when p_saat<=simdi::time then simdi::date end);
end $$;
commit;
