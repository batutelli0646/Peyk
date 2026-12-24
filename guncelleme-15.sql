-- Peyk güncelleme 15: iptal kuralı, kurye bakiyesi, numara gizleme, puan, kayıtlı adresler, eski kod temizliği.
begin;
-- müşteri paket teslim alınana kadar iptal eder; sonrasında yalnız yönetici
create or replace function public.iptal_et(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='iptal' where id=p_id and
    ((musteri=auth.uid() and durum in ('bekliyor','teklif','kabul')) or (yonetici_mi() and durum not in ('teslim','iptal')));
  if not found then raise exception 'Paket teslim alındıktan sonra iptal edilemez, destekten yaz'; end if;
end $$;

-- ön ödemeli bakiye = yüklemeler - (ödenmemiş komisyon + ceza); iptal edilen işin komisyonu kendiliğinden geri döner
create table if not exists public.bakiye_yukleme(id bigint generated always as identity primary key, kurye uuid not null references public.profil(id) on delete cascade, tutar int not null, zaman timestamptz not null default now());
alter table public.bakiye_yukleme enable row level security;
drop policy if exists oku on public.bakiye_yukleme;
create policy oku on public.bakiye_yukleme for select to authenticated using (kurye=auth.uid() or public.yonetici_mi());
create or replace function public.bakiye(p_kurye uuid) returns int language sql stable security definer set search_path=public as $$
  select (coalesce((select sum(tutar) from bakiye_yukleme where kurye=p_kurye),0)
    - coalesce((select sum(komisyon) from siparis where kurye=p_kurye and durum in ('kabul','alindi','teslim') and not komisyon_odendi),0)
    - coalesce((select sum(ceza) from birakma where kurye=p_kurye and not ceza_odendi),0))::int
$$;
create or replace function public.bakiye_yukle(p_kurye uuid, p_tutar int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if coalesce(p_tutar,0)=0 or abs(p_tutar)>1000000 or not exists(select 1 from profil where id=p_kurye and rol='kurye') then raise exception 'Geçerli bir tutar yaz'; end if;
  insert into bakiye_yukleme(kurye,tutar) values(p_kurye,p_tutar);
end $$;

create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil; t text; n int; acil int; normal int; gunici int; ileri int; kom int;
begin
  -- kurye satırı kilitlenir: aynı anda iki iş alınarak sınır aşılamaz
  select * into k from profil where id=auth.uid() and rol='kurye' and onay for update;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  select tur, komisyon into t, kom from siparis where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba') for update;
  if t is null then raise exception 'Bu iş artık açık değil'; end if;
  select count(*) filter (where tur<>'ileri'), count(*) filter (where tur='oncelikli'), count(*) filter (where tur='standart'), count(*) filter (where tur='aynigun'), count(*) filter (where tur='ileri')
    into n, acil, normal, gunici, ileri from siparis where kurye=k.id and durum in ('kabul','alindi');
  if t<>'ileri' and n>=8 then raise exception 'Aynı anda en fazla 8 iş alabilirsin'; end if;
  if t='oncelikli' then
    if acil>=1 then raise exception 'Aynı anda yalnız 1 acil iş alabilirsin'; end if;
    if n>2 then raise exception 'Acil işi, elinde en fazla 2 iş varken alabilirsin'; end if;
  elsif t='aynigun' then
    if gunici>=5 then raise exception 'Aynı anda en fazla 5 gün içi iş alabilirsin'; end if;
  elsif t='ileri' then
    if ileri>=9 then raise exception 'Aynı anda en fazla 9 ileri tarihli iş alabilirsin'; end if;
  else
    if acil>0 then raise exception 'Acil iş varken yalnız gün içi ve ileri tarihli iş alabilirsin'; end if;
    if normal>=2 then raise exception 'Aynı anda en fazla 2 normal iş alabilirsin'; end if;
  end if;
  if public.bakiye(k.id)-kom < -100 then raise exception 'Bakiyen yetersiz: en fazla eksi 100 liraya inebilirsin. Yükleme için destekten yaz'; end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id;
end $$;

create or replace function public.durak_tamamla(p_durak bigint, p_ad text default '', p_foto text default '') returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis;
begin
  select * into d from durak where id=p_durak;
  select * into s from siparis where id=d.siparis_id for update;
  select * into d from durak where id=p_durak;
  if s.kurye is distinct from auth.uid() or d.bitis is not null or not exists(select 1 from profil where id=auth.uid() and onay) then raise exception 'İşlem yapılamadı'; end if;
  if d.sira=0 and s.durum<>'kabul' then raise exception 'İşlem yapılamadı'; end if;
  if d.sira>0 and s.durum<>'alindi' then raise exception 'İşlem yapılamadı'; end if;
  -- alımda teslim eden, teslimatta teslim alan kişi ve fotoğraf
  if trim(coalesce(p_ad,'')) !~ '\S+\s+\S+' then raise exception 'Kişinin adını ve soyadını yaz'; end if;
  if coalesce(p_foto,'') not like 'data:image/jpeg;base64,%' or length(p_foto)>700000 then raise exception 'Fotoğraf ekle'; end if;
  update durak set teslim_alan=left(trim(p_ad),80) where id=p_durak;
  insert into teslim_foto(durak_id,foto) values(p_durak,p_foto) on conflict(durak_id) do update set foto=excluded.foto;
  update durak set bitis=now() where id=p_durak;
  update siparis set
    durum = case when d.sira=0 then 'alindi' when not exists(select 1 from durak where siparis_id=s.id and sira>0 and bitis is null) then 'teslim' else durum end
    where id=s.id;
  update siparis set teslim_zamani=now() where id=s.id and durum='teslim';
  return 'tamam';
end $$;

-- iş bitince telefonlar duraktan alınır: kurye göremez, gönderen ve yönetici ayrı yoldan görür
create table if not exists public.durak_tel(durak_id bigint primary key references public.durak(id) on delete cascade, tel text not null);
alter table public.durak_tel enable row level security;
create or replace function public.tel_gizle() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.durum in ('teslim','iptal') and new.durum is distinct from old.durum then
    insert into durak_tel select id, tel from durak where siparis_id=new.id and tel<>'' on conflict(durak_id) do update set tel=excluded.tel;
    update durak set tel='' where siparis_id=new.id and tel<>'';
    new.alici_tel := '';
  end if;
  return new;
end $$;
drop trigger if exists tel_gizle on public.siparis;
create trigger tel_gizle before update of durum on public.siparis for each row execute function public.tel_gizle();
insert into public.durak_tel select d.id, d.tel from public.durak d join public.siparis s on s.id=d.siparis_id where s.durum in ('teslim','iptal') and d.tel<>'' on conflict(durak_id) do nothing;
update public.durak d set tel='' from public.siparis s where s.id=d.siparis_id and s.durum in ('teslim','iptal') and d.tel<>'';
update public.siparis set alici_tel='' where durum in ('teslim','iptal') and alici_tel<>'';
create or replace function public.gizli_teller() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(t.durak_id,t.tel),'{}'::jsonb) from durak_tel t join durak d on d.id=t.durak_id join siparis s on s.id=d.siparis_id
  where s.musteri=auth.uid() or yonetici_mi()
$$;
-- müşteri, yalnız süren işindeki kuryenin numarasını görür
create or replace function public.kurye_telleri() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(s.id,p.tel),'{}'::jsonb) from siparis s join profil p on p.id=s.kurye
  where s.musteri=auth.uid() and s.durum in ('kabul','alindi') and p.tel<>''
$$;

create table if not exists public.puan(siparis_id bigint primary key references public.siparis(id) on delete cascade, kurye uuid not null references public.profil(id) on delete cascade,
  musteri uuid not null references public.profil(id) on delete cascade, yildiz int not null check(yildiz between 1 and 5), yorum text not null default '', zaman timestamptz not null default now());
alter table public.puan enable row level security;
drop policy if exists oku on public.puan;
create policy oku on public.puan for select to authenticated using (musteri=auth.uid() or public.yonetici_mi());
create or replace function public.puan_ver(p_id bigint, p_yildiz int, p_yorum text default '') returns void language plpgsql security definer set search_path=public as $$
declare s siparis;
begin
  select * into s from siparis where id=p_id and musteri=auth.uid() and durum='teslim' and kurye is not null;
  if s.id is null or coalesce(p_yildiz,0) not between 1 and 5 then raise exception 'Puan verilemedi'; end if;
  insert into puan(siparis_id,kurye,musteri,yildiz,yorum) values(s.id,s.kurye,auth.uid(),p_yildiz,left(coalesce(p_yorum,''),300)) on conflict do nothing;
  if not found then raise exception 'Bu gönderiye zaten puan verdin'; end if;
end $$;
create or replace function public.puan_ortalamam() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object('ort',round(avg(yildiz),1),'adet',count(*)) from puan where kurye=auth.uid()
$$;

create table if not exists public.adres(id bigint generated always as identity primary key, kullanici uuid not null references public.profil(id) on delete cascade, baslik text not null, veri jsonb not null);
alter table public.adres enable row level security;
drop policy if exists oku on public.adres;
create policy oku on public.adres for select to authenticated using (kullanici=auth.uid());
create or replace function public.adres_kaydet(p_baslik text, p jsonb) returns void language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  if trim(coalesce(p_baslik,''))='' or trim(coalesce(p->>'adres',''))='' or length(p::text)>2000 then raise exception 'Başlık ve adres gerekli'; end if;
  if (select count(*) from adres where kullanici=auth.uid())>=20 then raise exception 'En fazla 20 adres kaydedebilirsin'; end if;
  insert into adres(kullanici,baslik,veri) values(auth.uid(),left(trim(p_baslik),30),p);
end $$;
create or replace function public.adres_sil(p_id bigint) returns void language sql security definer set search_path=public as
$$ delete from adres where id=p_id and kullanici=auth.uid() $$;

-- kullanılmayan atama, teklif ve teslimat kodu işlevleri
drop function if exists public.ata(bigint,uuid);
drop function if exists public.cevapla(bigint,boolean);
drop function if exists public.teslim_al(bigint);
drop function if exists public.teslim_et(bigint,text);

revoke all on public.bakiye_yukleme, public.durak_tel, public.puan, public.adres from anon, authenticated;
grant select on public.bakiye_yukleme, public.puan, public.adres to authenticated;
revoke execute on function public.bakiye(uuid), public.bakiye_yukle(uuid,int), public.tel_gizle(), public.gizli_teller(), public.kurye_telleri(), public.puan_ver(bigint,int,text), public.puan_ortalamam(), public.adres_kaydet(text,jsonb), public.adres_sil(bigint), public.iptal_et(bigint), public.basvur(bigint,boolean), public.durak_tamamla(bigint,text,text) from public, anon, authenticated;
grant execute on function public.bakiye_yukle(uuid,int), public.gizli_teller(), public.kurye_telleri(), public.puan_ver(bigint,int,text), public.puan_ortalamam(), public.adres_kaydet(text,jsonb), public.adres_sil(bigint), public.iptal_et(bigint), public.basvur(bigint,boolean), public.durak_tamamla(bigint,text,text) to authenticated;
commit;
