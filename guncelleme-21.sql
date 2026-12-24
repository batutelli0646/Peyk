-- Peyk güncelleme 21: yönetici işlemlerini geri alma; veri silme 7 gün bekler (geri alınabilsin).
begin;
alter table public.profil add column if not exists silinecek timestamptz;
create table if not exists public.islem_gunlugu(id bigint generated always as identity primary key, islem bigint not null, yonetici uuid not null,
  tablo text not null, ekleme boolean not null, anahtar text not null, eski jsonb, yeni jsonb not null, zaman timestamptz not null default now(), geri_alindi timestamptz);
create index if not exists islem_gunlugu_islem on public.islem_gunlugu(islem);
alter table public.islem_gunlugu enable row level security;
revoke all on public.islem_gunlugu from anon, authenticated;

-- yöneticinin yaptığı her değişiklik (ve ondan doğan yan değişiklikler) kaydedilir
create or replace function public.gunluge_yaz() returns trigger language plpgsql security definer set search_path=public as $$
declare y jsonb := to_jsonb(new) - 'degisti'; e jsonb := case when tg_op='UPDATE' then to_jsonb(old) - 'degisti' end;
begin
  if coalesce(current_setting('peyk.geri',true),'')='1' or not coalesce(yonetici_mi(),false) or e = y then return null; end if;
  insert into islem_gunlugu(islem,yonetici,tablo,ekleme,anahtar,eski,yeni) values(txid_current(),auth.uid(),tg_table_name,tg_op='INSERT',y->>tg_argv[0],e,y);
  return null;
end $$;
do $$ declare r record; begin
  for r in select * from (values ('siparis','id'),('durak','id'),('durak_tel','durak_id'),('profil','id'),('bakiye_yukleme','id'),('isletme','kullanici'),('indirim','kod'),('ayar','id'),('mesaj','id'),('eposta','siparis_id')) v(t,k) loop
    execute format('drop trigger if exists gunluk on public.%I',r.t);
    execute format('create trigger gunluk after insert or update on public.%I for each row execute function public.gunluge_yaz(%L)',r.t,r.k);
  end loop;
end $$;

-- geri alma sırasında eski bildirimler yeniden gitmez
create or replace function public.bildir(p_kim uuid, p_metin text) returns void language sql security definer set search_path=public as $$
  insert into bildirim(kullanici,baslik,metin,url) select id,'Peyk',p_metin,case rol when 'kurye' then 'kurye/' when 'yonetici' then 'yonetici/' else 'musteri/' end
  from profil where id=p_kim and coalesce(current_setting('peyk.geri',true),'')<>'1'
$$;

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
      elsif r.tablo in ('bakiye_yukleme','mesaj','eposta','isletme','indirim','durak_tel') then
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
          else 'Tahsilat işaretlendi' end
        when 'ayar' then 'Fiyatlar değişti'
        when 'indirim' then 'İndirim kodu '||anahtar
        when 'isletme' then 'İşletme: '||(yeni->>'unvan')||' · '||case yeni->>'durum' when 'onayli' then 'onaylandı' when 'red' then 'reddedildi / onay kaldırıldı' else 'güncellendi' end
        when 'mesaj' then 'Destek yanıtı: '||left(yeni->>'metin',30)
        when 'profil' then (yeni->>'ad')||' · '||case when eski->>'onay' is distinct from yeni->>'onay' then case when (yeni->>'onay')::boolean then 'kurye onaylandı' else 'kurye onayı kaldırıldı' end
          when eski->>'arac' is distinct from yeni->>'arac' then 'araç değişti' when eski->>'silinecek' is distinct from yeni->>'silinecek' then 'veri silme planlandı'
          when eski->>'saklandi' is distinct from yeni->>'saklandi' then 'kaydı saklandı' else 'güncellendi' end
        else 'Ayrıntı' end
      order by case tablo when 'bakiye_yukleme' then 0 when 'siparis' then 1 when 'durak' then 9 when 'durak_tel' then 9 when 'eposta' then 9 else 2 end, id))[1] metin
    from islem_gunlugu group by islem order by max(id) desc limit 30) l);
end $$;

-- veri silme: 7 gün bekler, bu sürede geri alınabilir
create or replace function public.veri_temizle_tek(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from profil where id=p_id and silme_talebi is not null and rol<>'yonetici') then raise exception 'Bu kullanıcı silme istememiş'; end if;
  if exists(select 1 from siparis where (musteri=p_id or kurye=p_id) and durum in ('kabul','alindi')) then raise exception 'Süren işi var'; end if;
  if exists(select 1 from siparis where musteri=p_id and veresiye and durum='teslim' and tahsil_zamani is null) then raise exception 'Önce işletmenin ödemesini tahsil et'; end if;
  update siparis set durum='iptal' where musteri=p_id and durum='bekliyor';
  delete from teslim_foto where durak_id in (select d.id from durak d join siparis s on s.id=d.siparis_id where s.musteri=p_id);
  delete from durak_tel where durak_id in (select d.id from durak d join siparis s on s.id=d.siparis_id where s.musteri=p_id);
  update durak set adres='',ad='',tel='',talimat='',bina='',kat='',daire='',lat=null,lon=null,teslim_alan='' where siparis_id in (select id from siparis where musteri=p_id);
  update siparis set gonderen='Silinen',alim_adres='',teslim_adres='',alici_tel='',notu='',icerik='' where musteri=p_id;
  update siparis set kurye_ad='Silinen' where kurye=p_id;
  update puan set yorum='' where musteri=p_id;
  delete from adres where kullanici=p_id; delete from mesaj where kullanici=p_id; delete from abonelik where kullanici=p_id;
  delete from tekrar where musteri=p_id; delete from bildirim where kullanici=p_id; delete from isletme where kullanici=p_id;
  delete from kurye_bilgi where kullanici=p_id; delete from kurye_belge where kurye=p_id;
  update profil set ad='Silinen hesap',tel='',onay=false,musait=false,silindi=coalesce(silindi,now()),veri_silindi=now() where id=p_id;
  update auth.users set email='silindi-'||p_id||'@silindi.invalid', raw_user_meta_data='{}'::jsonb where id=p_id;
  -- canlı Supabase'de oturum ve giriş kayıtları da kaldırılır
  if to_regclass('auth.identities') is not null then execute 'delete from auth.identities where user_id=$1' using p_id; end if;
  if to_regclass('auth.sessions') is not null then execute 'delete from auth.sessions where user_id=$1' using p_id; end if;
end $$;
create or replace function public.veri_sil(p_id uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if not exists(select 1 from profil where id=p_id and silme_talebi is not null and rol<>'yonetici') then raise exception 'Bu kullanıcı silme istememiş'; end if;
  if exists(select 1 from siparis where (musteri=p_id or kurye=p_id) and durum in ('kabul','alindi')) then raise exception 'Süren işi var'; end if;
  if exists(select 1 from siparis where musteri=p_id and veresiye and durum='teslim' and tahsil_zamani is null) then raise exception 'Önce işletmenin ödemesini tahsil et'; end if;
  update profil set silinecek=now()+interval '7 days' where id=p_id and veri_silindi is null;
end $$;
create or replace function public.veri_temizle() returns void language plpgsql security definer set search_path=public as $$
declare r uuid;
begin
  for r in select id from profil where silinecek<=now() and veri_silindi is null loop
    begin perform veri_temizle_tek(r); exception when others then raise warning 'veri temizlenemedi %: %',r,sqlerrm; end;
  end loop;
end $$;

revoke execute on function public.gunluge_yaz(), public.bildir(uuid,text), public.geri_al(bigint), public.islemler(), public.veri_sil(uuid), public.veri_temizle(), public.veri_temizle_tek(uuid) from public, anon, authenticated;
grant execute on function public.geri_al(bigint), public.islemler(), public.veri_sil(uuid) to authenticated;
do $$ begin
  if to_regnamespace('cron') is not null then perform cron.schedule('peyk-temizle','17 * * * *','select public.veri_temizle()'); end if;
end $$;
commit;
