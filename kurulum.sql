-- Peyk kurulumu. Supabase > SQL Editor içine tamamını yapıştırıp bir kez çalıştırın.
create table public.ilce(ad text primary key, lat numeric not null, lon numeric not null);
insert into public.ilce values ('Kadıköy',40.99,29.03),('Üsküdar',41.025,29.02),('Ataşehir',40.983,29.127),('Beşiktaş',41.043,29.007),('Şişli',41.06,28.987),('Levent',41.082,29.013),('Maslak',41.112,29.02),('Beyoğlu',41.033,28.977),('Fatih',41.016,28.95),('Bakırköy',40.98,28.872),('Sarıyer',41.167,29.05),('Maltepe',40.935,29.13),('Kartal',40.89,29.19),('Ümraniye',41.02,29.12);

create table public.ayar(id int primary key default 1 check(id=1), acilis int not null default 120, km int not null default 14, komisyon int not null default 15);
insert into public.ayar default values;

create table public.profil(
  id uuid primary key references auth.users(id) on delete cascade,
  ad text not null default '', tel text not null default '',
  rol text not null default 'musteri' check(rol in ('musteri','kurye','yonetici')),
  onay boolean not null default false, musait boolean not null default true,
  olusturma timestamptz not null default now());

create table public.siparis(
  id bigint generated always as identity (start with 1001) primary key,
  musteri uuid not null references public.profil(id),
  kurye uuid references public.profil(id), kurye_ad text,
  gonderen text not null, alim text not null references public.ilce(ad), teslim text not null references public.ilce(ad),
  alim_adres text not null default '', teslim_adres text not null default '', alici_tel text not null default '', notu text not null default '',
  ucret int not null check(ucret>0), komisyon int not null,
  durum text not null default 'bekliyor' check(durum in ('bekliyor','teklif','kabul','alindi','teslim','iptal')),
  komisyon_odendi boolean not null default false,
  olusturma timestamptz not null default now());

create table public.teslim_kod(siparis_id bigint primary key references public.siparis(id) on delete cascade, kod text not null, deneme int not null default 0);

create function public.yonetici_mi() returns boolean language sql stable security definer set search_path=public as
$$ select exists(select 1 from profil where id=auth.uid() and rol='yonetici') $$;

create function public.yeni_profil() returns trigger language plpgsql security definer set search_path=public as $$
declare r text := case when new.raw_user_meta_data->>'rol'='kurye' then 'kurye' else 'musteri' end;
begin
  insert into profil(id,ad,tel,rol,onay) values(new.id, left(coalesce(new.raw_user_meta_data->>'ad',''),60), left(coalesce(new.raw_user_meta_data->>'tel',''),20), r, r='musteri');
  return new;
end $$;
create trigger peyk_yeni_profil after insert on auth.users for each row execute function public.yeni_profil();

alter table public.ilce enable row level security;
alter table public.ayar enable row level security;
alter table public.profil enable row level security;
alter table public.siparis enable row level security;
alter table public.teslim_kod enable row level security;

create policy oku on public.ilce for select to authenticated using (true);
create policy oku on public.ayar for select to authenticated using (true);
create policy oku on public.profil for select to authenticated using (id=auth.uid() or public.yonetici_mi());
create policy oku on public.siparis for select to authenticated using (musteri=auth.uid() or kurye=auth.uid() or public.yonetici_mi());
create policy oku on public.teslim_kod for select to authenticated using (public.yonetici_mi() or exists(select 1 from public.siparis s where s.id=siparis_id and s.musteri=auth.uid()));

revoke all on public.ilce, public.ayar, public.profil, public.siparis, public.teslim_kod from anon, authenticated;
grant select on public.ilce, public.ayar, public.profil, public.siparis, public.teslim_kod to authenticated;

create function public.yeni_siparis(p_gonderen text, p_alim text, p_teslim text, p_alim_adres text, p_teslim_adres text, p_tel text, p_not text, p_ucret int default null)
returns bigint language plpgsql security definer set search_path=public as $$
declare a ilce; b ilce; y ayar; mesafe numeric; f int; sid bigint;
begin
  if auth.uid() is null then raise exception 'Giriş gerekli'; end if;
  if trim(p_gonderen)='' or trim(p_teslim_adres)='' then raise exception 'Gönderen ve teslim adresi gerekli'; end if;
  if (select count(*) from siparis where musteri=auth.uid() and durum='bekliyor')>=20 and not yonetici_mi() then raise exception 'Bekleyen gönderi sınırına ulaşıldı'; end if;
  select * into a from ilce where ad=p_alim; select * into b from ilce where ad=p_teslim; select * into y from ayar where id=1;
  if a.ad is null or b.ad is null then raise exception 'İlçe bulunamadı'; end if;
  mesafe := greatest(2, sqrt(power((b.lon-a.lon)*cos(radians((a.lat+b.lat)/2))::numeric,2)+power(b.lat-a.lat,2))*3.14159265/180*8600);
  f := round((y.acilis + y.km*mesafe)/5)*5;
  if p_ucret is not null and yonetici_mi() then f := p_ucret; end if;
  insert into siparis(musteri,gonderen,alim,teslim,alim_adres,teslim_adres,alici_tel,notu,ucret,komisyon)
  values(auth.uid(),left(p_gonderen,80),p_alim,p_teslim,left(p_alim_adres,200),left(p_teslim_adres,200),left(p_tel,20),left(p_not,200),f,round(f*y.komisyon/100.0))
  returning id into sid;
  insert into teslim_kod(siparis_id,kod) values(sid,(1000+floor(random()*9000))::int::text);
  return sid;
end $$;

create function public.ata(p_id bigint, p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
declare k profil;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into k from profil where id=p_kurye and rol='kurye' and onay and musait;
  if k.id is null then raise exception 'Kurye müsait değil'; end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='teklif' where id=p_id and durum in ('bekliyor','teklif');
  if not found then raise exception 'Bu iş artık atanamaz'; end if;
end $$;

create function public.cevapla(p_id bigint, p_kabul boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not exists(select 1 from profil where id=auth.uid() and rol='kurye' and onay) then raise exception 'Yetki yok'; end if;
  update siparis set durum=case when p_kabul then 'kabul' else 'bekliyor' end,
    kurye=case when p_kabul then kurye end, kurye_ad=case when p_kabul then kurye_ad end
  where id=p_id and kurye=auth.uid() and durum='teklif';
  if not found then raise exception 'Teklif artık geçerli değil'; end if;
end $$;

create function public.teslim_al(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='alindi' where id=p_id and kurye=auth.uid() and durum='kabul'
    and exists(select 1 from profil where id=auth.uid() and onay);
  if not found then raise exception 'İşlem yapılamadı'; end if;
end $$;

create function public.teslim_et(p_id bigint, p_kod text) returns text language plpgsql security definer set search_path=public as $$
declare k teslim_kod;
begin
  if not exists(select 1 from siparis s join profil p on p.id=s.kurye where s.id=p_id and s.kurye=auth.uid() and s.durum='alindi' and p.onay) then raise exception 'İşlem yapılamadı'; end if;
  select * into k from teslim_kod where siparis_id=p_id for update;
  if k.deneme>=5 then return 'kilit'; end if;
  if k.kod<>trim(p_kod) then update teslim_kod set deneme=deneme+1 where siparis_id=p_id; return 'yanlis'; end if;
  update siparis set durum='teslim' where id=p_id;
  return 'tamam';
end $$;

create function public.yonetici_teslim(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update siparis set durum='teslim' where id=p_id and durum in ('kabul','alindi');
end $$;

create function public.iptal_et(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='iptal' where id=p_id and
    ((musteri=auth.uid() and durum in ('bekliyor','teklif')) or (yonetici_mi() and durum<>'teslim'));
  if not found then raise exception 'Bu gönderi artık iptal edilemez'; end if;
end $$;

create function public.musaitlik(p boolean) returns void language sql security definer set search_path=public as
$$ update profil set musait=p where id=auth.uid() $$;

create function public.kurye_onay(p_id uuid, p_onay boolean) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update profil set onay=p_onay where id=p_id and rol='kurye';
end $$;

create function public.komisyon_tahsil(p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update siparis set komisyon_odendi=true where kurye=p_kurye and durum='teslim';
end $$;

create function public.ayar_kaydet(p_acilis int, p_km int, p_komisyon int) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update ayar set acilis=greatest(0,p_acilis), km=greatest(0,p_km), komisyon=least(100,greatest(0,p_komisyon)) where id=1;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.yonetici_mi(), public.yeni_siparis(text,text,text,text,text,text,text,int), public.ata(bigint,uuid), public.cevapla(bigint,boolean), public.teslim_al(bigint), public.teslim_et(bigint,text), public.yonetici_teslim(bigint), public.iptal_et(bigint), public.musaitlik(boolean), public.kurye_onay(uuid,boolean), public.komisyon_tahsil(uuid), public.ayar_kaydet(int,int,int) to authenticated;
