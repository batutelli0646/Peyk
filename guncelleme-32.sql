-- İşletme carisi (parçalı ödeme, borç/indirim, geçmiş), duyurular, üst şerit, şablonlar ve yönetici/kurye uyarıları.
begin;
create table if not exists public.cari_hareket(id bigint generated always as identity primary key, musteri uuid not null references public.profil(id) on delete cascade,
  tutar int not null, tur text not null check(tur in ('odeme','ekle','indirim')), aciklama text not null default '', kapandi boolean not null default false, zaman timestamptz not null default now());
create table if not exists public.duyuru(id bigint generated always as identity primary key, uygulama text not null check(uygulama in ('musteri','kurye')),
  kime uuid references public.profil(id) on delete cascade, baslik text not null, metin text not null, planli timestamptz, gonderildi timestamptz, olusturma timestamptz not null default now());
create table if not exists public.sablon(id bigint generated always as identity primary key, baslik text not null, metin text not null);
create table if not exists public.pano(uygulama text primary key check(uygulama in ('musteri','kurye')), metin text not null default '', acik boolean not null default false,
  boyut int not null default 15, yazi text not null default '#12372A', zemin text not null default '#9ACD32');
create table if not exists public.uyari(anahtar text primary key, zaman timestamptz not null default now());
alter table public.cari_hareket enable row level security; alter table public.duyuru enable row level security;
alter table public.sablon enable row level security; alter table public.pano enable row level security; alter table public.uyari enable row level security;
revoke all on public.cari_hareket, public.duyuru, public.sablon, public.pano, public.uyari from anon, authenticated;
grant select on public.cari_hareket, public.duyuru, public.sablon, public.pano to authenticated;
drop policy if exists oku on public.cari_hareket; create policy oku on public.cari_hareket for select to authenticated using (public.yonetici_mi());
drop policy if exists oku on public.sablon; create policy oku on public.sablon for select to authenticated using (public.yonetici_mi());
drop policy if exists oku on public.pano; create policy oku on public.pano for select to authenticated using (true);
drop policy if exists oku on public.duyuru; create policy oku on public.duyuru for select to authenticated using (public.yonetici_mi() or
  (gonderildi is not null and uygulama=(select rol from public.profil where id=auth.uid()) and (kime is null or kime=auth.uid())));

insert into public.pano(uygulama) values('musteri'),('kurye') on conflict do nothing;
insert into public.sablon(baslik,metin) select * from (values
  ('Hava koşulları','Hava koşulları nedeniyle bugün motorlu kurye hizmeti veremiyoruz.'),
  ('Resmi tatil','Resmi tatil nedeniyle bugün hizmet vermiyoruz.'),
  ('İndirim','Bu hafta gönderilerde indirim var.'),
  ('Yağışlı hava','Bugün hava yağışlı, yolda dikkatli ol.'),
  ('Kazanç artışı','Bu saatlerde kazancın daha yüksek, çevrimiçi ol.')) v(b,m) where not exists(select 1 from public.sablon);

-- önceden tahsil edilmiş işler geçmişte görünsün
insert into public.cari_hareket(musteri,tutar,tur,aciklama,kapandi,zaman)
  select musteri,-sum(ucret)::int,'odeme','Toplu tahsilat',true,tahsil_zamani from public.siparis
  where veresiye and tahsil_zamani is not null and not exists(select 1 from public.cari_hareket) group by musteri,tahsil_zamani having sum(ucret)>0;

create or replace function public.cari_borc(p_musteri uuid) returns int language sql stable security definer set search_path=public as $$
  select (coalesce((select sum(ucret) from siparis where musteri=p_musteri and veresiye and durum='teslim' and tahsil_zamani is null),0)
    + coalesce((select sum(tutar) from cari_hareket where musteri=p_musteri and not kapandi),0))::int
$$;

create or replace function public.cari_islem(p_musteri uuid, p_tur text, p_tutar int, p_aciklama text default '') returns void language plpgsql security definer set search_path=public as $$
declare borc int;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from isletme where kullanici=p_musteri) then raise exception 'İşletme bulunamadı'; end if;
  if p_tur not in ('odeme','ekle','indirim') or p_tutar is null or p_tutar<=0 or p_tutar>1000000 then raise exception 'Geçerli bir tutar yaz'; end if;
  perform pg_advisory_xact_lock(hashtext(p_musteri::text));
  borc := cari_borc(p_musteri);
  if p_tur<>'ekle' and p_tutar>borc then raise exception 'Tutar borçtan büyük olamaz (borç % ₺)', borc; end if;
  insert into cari_hareket(musteri,tutar,tur,aciklama) values(p_musteri,case when p_tur='ekle' then p_tutar else -p_tutar end,p_tur,left(trim(coalesce(p_aciklama,'')),100));
  if cari_borc(p_musteri)=0 then
    update siparis set tahsil_zamani=now() where musteri=p_musteri and veresiye and durum='teslim' and tahsil_zamani is null;
    update cari_hareket set kapandi=true where musteri=p_musteri and not kapandi;
  end if;
end $$;

create or replace function public.isletme_tahsil(p_musteri uuid, p_son bigint) returns void language plpgsql security definer set search_path=public as $$
declare v int;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  perform pg_advisory_xact_lock(hashtext(p_musteri::text));
  v := (coalesce((select sum(ucret) from siparis where musteri=p_musteri and veresiye and durum='teslim' and tahsil_zamani is null and id<=p_son),0)
      + coalesce((select sum(tutar) from cari_hareket where musteri=p_musteri and not kapandi),0))::int;
  if v<0 then raise exception 'Yeni teslim var, sayfayı yenileyip tekrar dene'; end if;
  update siparis set tahsil_zamani=now() where musteri=p_musteri and veresiye and durum='teslim' and tahsil_zamani is null and id<=p_son;
  update cari_hareket set kapandi=true where musteri=p_musteri and not kapandi;
  if v>0 then insert into cari_hareket(musteri,tutar,tur,aciklama,kapandi) values(p_musteri,-v,'odeme','Borcun tamamı',true); end if;
end $$;

drop trigger if exists gunluk on public.cari_hareket;
create trigger gunluk after insert or update on public.cari_hareket for each row execute function public.gunluge_yaz('id');

create or replace function public.geri_al(p_islem bigint) returns void language plpgsql security definer set search_path=public as $$
declare r islem_gunlugu; pk text; k text; simdi jsonb; sutunlar text;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from islem_gunlugu where islem=p_islem and geri_alindi is null) then raise exception 'Bu işlem zaten geri alınmış'; end if;
  perform set_config('peyk.geri','1',true);
  for r in select * from islem_gunlugu where islem=p_islem and geri_alindi is null order by id desc loop
    pk := case r.tablo when 'durak_tel' then 'durak_id' when 'isletme' then 'kullanici' when 'indirim' then 'kod' when 'eposta' then 'siparis_id' else 'id' end;
    execute format('select to_jsonb(t) - ''degisti'' from public.%I t where %I::text=$1 for update',r.tablo,pk) into simdi using r.anahtar;
    if simdi is null then continue; end if;
    if r.ekleme then
      if r.tablo='siparis' then
        if simdi->>'durum'<>r.yeni->>'durum' then raise exception 'Bu iş sonradan değişmiş, geri alınamaz'; end if;
        update siparis set durum='iptal' where id=r.anahtar::bigint;
      elsif r.tablo in ('bakiye_yukleme','cari_hareket','mesaj','eposta','isletme','indirim','durak_tel') then
        execute format('delete from public.%I where %I::text=$1',r.tablo,pk) using r.anahtar;
      end if;
    else
      -- yalnız bu işlemin değiştirdiği alanlar geri döner; sonradan başkası değiştirdiyse dokunulmaz
      for k in select key from jsonb_each(r.yeni) where value is distinct from r.eski->key loop
        if r.tablo<>'eposta' and simdi->k is distinct from r.yeni->k then raise exception 'Sonradan değişiklik olmuş, bu işlem geri alınamaz'; end if;
      end loop;
      select string_agg(format('%I',key),',') into sutunlar from jsonb_each(r.yeni) where value is distinct from r.eski->key;
      execute format('update public.%I set (%s) = row(%s) from jsonb_populate_record(null::public.%I,$1) x where %I.%I::text=$2',
        r.tablo, sutunlar, 'x.'||replace(sutunlar,',',',x.'), r.tablo, r.tablo, pk) using r.eski, r.anahtar;
    end if;
  end loop;
  update islem_gunlugu set geri_alindi=now() where islem=p_islem;
  perform set_config('peyk.geri','',true);
end $$;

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
        when 'cari_hareket' then 'Cari: '||case yeni->>'tur' when 'odeme' then 'ödeme' when 'indirim' then 'indirim' else 'borç' end||' '||abs((yeni->>'tutar')::int)||' ₺'
        when 'ayar' then 'Fiyatlar değişti'
        when 'indirim' then 'İndirim kodu '||anahtar
        when 'isletme' then 'İşletme: '||(yeni->>'unvan')||' · '||case yeni->>'durum' when 'onayli' then 'onaylandı' when 'red' then 'reddedildi / onay kaldırıldı' else 'güncellendi' end
        when 'mesaj' then 'Destek yanıtı: '||left(yeni->>'metin',30)
        when 'profil' then (yeni->>'ad')||' · '||case when eski->>'onay' is distinct from yeni->>'onay' then case when (yeni->>'onay')::boolean then 'kurye onaylandı' else 'kurye onayı kaldırıldı' end
          when eski->>'arac' is distinct from yeni->>'arac' then 'araç değişti' when eski->>'silinecek' is distinct from yeni->>'silinecek' then 'veri silme planlandı'
          when eski->>'saklandi' is distinct from yeni->>'saklandi' then 'kaydı saklandı' when eski->>'ozel_kalan' is distinct from yeni->>'ozel_kalan' then 'özel indirim' when eski->>'komisyon_indirim' is distinct from yeni->>'komisyon_indirim' then 'komisyon indirimi %'||(yeni->>'komisyon_indirim') else 'güncellendi' end
        else 'Ayrıntı' end
      order by case tablo when 'bakiye_yukleme' then 0 when 'cari_hareket' then 0 when 'siparis' then 1 when 'durak' then 9 when 'durak_tel' then 9 when 'eposta' then 9 else 2 end, id))[1] metin
    from islem_gunlugu group by islem order by max(id) desc limit 30) l);
end $$;

create or replace function public.pano_kaydet(p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if coalesce(p->>'yazi','')!~'^#[0-9A-Fa-f]{6}$' or coalesce(p->>'zemin','')!~'^#[0-9A-Fa-f]{6}$' then raise exception 'Renk seç'; end if;
  update pano set metin=left(trim(coalesce(p->>'metin','')),120), acik=coalesce((p->>'acik')::boolean,false) and trim(coalesce(p->>'metin',''))<>'',
    boyut=least(24,greatest(12,coalesce((p->>'boyut')::int,15))), yazi=p->>'yazi', zemin=p->>'zemin' where uygulama=p->>'uygulama';
  if not found then raise exception 'Uygulama seç'; end if;
end $$;

create or replace function public.duyuru_yolla(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
declare d duyuru;
begin
  update duyuru set gonderildi=now() where id=p_id and gonderildi is null returning * into d;
  if d.id is null then return; end if;
  insert into bildirim(kullanici,baslik,metin,url) select id,d.baslik,d.metin,d.uygulama||'/' from profil
    where rol=d.uygulama and silindi is null and (d.kime is null or id=d.kime);
end $$;

create or replace function public.duyuru_gonder(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare v_uyg text := p->>'uygulama'; v_b text := left(trim(coalesce(p->>'baslik','')),60); v_m text := left(trim(coalesce(p->>'metin','')),300);
  v_kime uuid := nullif(p->>'kime','')::uuid; v_planli timestamptz := nullif(p->>'planli','')::timestamptz; v_id bigint;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if v_uyg not in ('musteri','kurye') then raise exception 'Uygulama seç'; end if;
  if v_b='' or v_m='' then raise exception 'Başlık ve mesaj yaz'; end if;
  if v_kime is not null and not exists(select 1 from profil where id=v_kime and rol=v_uyg) then raise exception 'Kişi bulunamadı'; end if;
  if v_planli is not null and v_planli<=now() then raise exception 'İleri bir gün ve saat seç'; end if;
  insert into duyuru(uygulama,kime,baslik,metin,planli) values(v_uyg,v_kime,v_b,v_m,v_planli) returning id into v_id;
  if v_planli is null then perform duyuru_yolla(v_id); end if;
end $$;

create or replace function public.duyuru_sil(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  delete from duyuru where id=p_id;
end $$;
create or replace function public.sablon_kaydet(p_baslik text, p_metin text) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if trim(coalesce(p_baslik,''))='' or trim(coalesce(p_metin,''))='' then raise exception 'Başlık ve mesaj yaz'; end if;
  insert into sablon(baslik,metin) values(left(trim(p_baslik),60),left(trim(p_metin),300));
end $$;
create or replace function public.sablon_sil(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  delete from sablon where id=p_id;
end $$;

-- her dakika: planlı duyurular, 15 dk alınmayan iş, sınıra yaklaşan bakiye, 21:00 akşam özeti
create or replace function public.zamanli_isler() returns void language plpgsql security definer set search_path=public as $$
declare r record; yerel timestamp := now() at time zone 'Europe/Istanbul'; n int;
begin
  for r in select id from duyuru where gonderildi is null and planli<=now() loop perform duyuru_yolla(r.id); end loop;
  for r in select id from siparis where durum='bekliyor' and coalesce(planli-interval '1 hour',olusturma)<=now()-interval '15 minutes' loop
    insert into uyari(anahtar) values('gecikme:'||r.id) on conflict do nothing;
    get diagnostics n = row_count;
    if n>0 then perform yoneticiye('No. '||r.id||' 15 dakikadır alınmadı'); end if;
  end loop;
  delete from uyari where anahtar like 'bakiye:%' and public.bakiye(substr(anahtar,8)::uuid)>-80;
  for r in select id, ad, public.bakiye(id) b from profil where rol='kurye' and onay and silindi is null loop
    if r.b<=-80 then
      insert into uyari(anahtar) values('bakiye:'||r.id) on conflict do nothing;
      get diagnostics n = row_count;
      if n>0 then
        perform bildir(r.id,'Bakiyen eksi '||(-r.b)||' ₺. Eksi 100 ₺ sınırını geçersen yeni iş alamazsın.');
        perform yoneticiye(r.ad||': bakiye eksi '||(-r.b)||' ₺');
      end if;
    end if;
  end loop;
  if yerel::time>='21:00' then
    insert into uyari(anahtar) values('ozet:'||yerel::date) on conflict do nothing;
    get diagnostics n = row_count;
    if n>0 then perform yoneticiye((select 'Bugün '||count(*) filter (where (olusturma at time zone 'Europe/Istanbul')::date=yerel::date)||' iş, '
        ||count(*) filter (where durum='teslim' and (teslim_zamani at time zone 'Europe/Istanbul')::date=yerel::date)||' teslim, ciro '
        ||coalesce(sum(ucret) filter (where durum='teslim' and (teslim_zamani at time zone 'Europe/Istanbul')::date=yerel::date),0)||' ₺, komisyon '
        ||coalesce(sum(komisyon) filter (where durum='teslim' and (teslim_zamani at time zone 'Europe/Istanbul')::date=yerel::date),0)||' ₺' from siparis)); end if;
  end if;
end $$;

create or replace function public.puan_uyari() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.yildiz<=2 then perform yoneticiye('Düşük puan: '||coalesce((select ad from profil where id=new.kurye),'kurye')||' · '||new.yildiz||' yıldız (No. '||new.siparis_id||')'); end if;
  return null;
end $$;
drop trigger if exists dusuk on public.puan;
create trigger dusuk after insert or update of yildiz on public.puan for each row execute function public.puan_uyari();

-- eski bekleyen işler için toplu uyarı gitmesin
insert into public.uyari(anahtar) select 'gecikme:'||id from public.siparis where durum='bekliyor' and olusturma<now()-interval '1 day' on conflict do nothing;

revoke execute on function public.cari_borc(uuid), public.cari_islem(uuid,text,int,text), public.isletme_tahsil(uuid,bigint), public.pano_kaydet(jsonb), public.duyuru_yolla(bigint),
  public.duyuru_gonder(jsonb), public.duyuru_sil(bigint), public.sablon_kaydet(text,text), public.sablon_sil(bigint), public.zamanli_isler(), public.puan_uyari() from public, anon, authenticated;
grant execute on function public.cari_islem(uuid,text,int,text), public.isletme_tahsil(uuid,bigint), public.pano_kaydet(jsonb), public.duyuru_gonder(jsonb), public.duyuru_sil(bigint), public.sablon_kaydet(text,text), public.sablon_sil(bigint) to authenticated;
do $$ begin
  if to_regnamespace('cron') is not null then perform cron.schedule('peyk-uyari','* * * * *','select public.zamanli_isler()'); end if;
end $$;
commit;
