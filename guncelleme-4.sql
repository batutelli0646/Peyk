-- Peyk güncelleme 4: açık iş havuzu, kurye başvurusu, işi bırakma, kurye bilgileri.
begin;
create table if not exists public.basvuru(
  siparis_id bigint not null references public.siparis(id) on delete cascade,
  kurye uuid not null references public.profil(id) on delete cascade,
  zaman timestamptz not null default now(), primary key(siparis_id,kurye));
create table if not exists public.birakma(
  id bigint generated always as identity primary key,
  kurye uuid not null references public.profil(id) on delete cascade,
  siparis_id bigint not null references public.siparis(id) on delete cascade,
  zaman timestamptz not null default now());
create table if not exists public.kurye_bilgi(
  kullanici uuid primary key references public.profil(id) on delete cascade,
  adres text not null default '', vergi_no text not null default '',
  vergi_dairesi text not null default '', iban text not null default '');

alter table public.basvuru enable row level security;
alter table public.birakma enable row level security;
alter table public.kurye_bilgi enable row level security;
drop policy if exists oku on public.basvuru;
create policy oku on public.basvuru for select to authenticated using (kurye=auth.uid() or public.yonetici_mi());
drop policy if exists oku on public.birakma;
create policy oku on public.birakma for select to authenticated using (kurye=auth.uid() or public.yonetici_mi());
drop policy if exists oku on public.kurye_bilgi;
create policy oku on public.kurye_bilgi for select to authenticated using (kullanici=auth.uid() or public.yonetici_mi());
revoke all on public.basvuru, public.birakma, public.kurye_bilgi from anon, authenticated;
grant select on public.basvuru, public.birakma, public.kurye_bilgi to authenticated;

-- atanmamış işler: isim, telefon yok; numaralar gizli, konum yaklaşık
create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',s.komisyon,'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,
      'duraklar',(select jsonb_agg(jsonb_build_object('sira',d.sira,'ilce',d.ilce,
          'adres',regexp_replace(d.adres,'[0-9]+','**','g'),'talimat',regexp_replace(d.talimat,'[0-9]+','**','g'),
          'lat',round(coalesce(d.lat,i.lat),3),'lon',round(coalesce(d.lon,i.lon),3),'yaklasik',d.lat is null) order by d.sira)
        from durak d left join ilce i on i.ad=d.ilce where d.siparis_id=s.id)) as j
    from siparis s join profil k on k.id=auth.uid() and k.rol='kurye' and k.onay
    where s.durum='bekliyor' and (s.arac='motor' or k.arac='araba')
    order by s.id desc limit 50) x
$$;

create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil;
begin
  select * into k from profil where id=auth.uid() and rol='kurye' and onay;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then delete from basvuru where siparis_id=p_id and kurye=k.id; return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  if not exists(select 1 from siparis where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba')) then raise exception 'Bu iş artık açık değil'; end if;
  insert into basvuru(siparis_id,kurye) values(p_id,k.id) on conflict do nothing;
end $$;

-- başvuran kuryeye atanınca ayrıca onay istenmez
create or replace function public.ata(p_id bigint, p_kurye uuid) returns void language plpgsql security definer set search_path=public as $$
declare k profil; o siparis; istekli boolean;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  select * into k from profil where id=p_kurye and rol='kurye' and onay and musait;
  if k.id is null then raise exception 'Kurye müsait değil'; end if;
  select * into o from siparis where id=p_id for update;
  if o.arac='araba' and k.arac<>'araba' then raise exception 'Bu iş için arabalı kurye gerekli'; end if;
  istekli := exists(select 1 from basvuru where siparis_id=p_id and kurye=p_kurye);
  update siparis set kurye=k.id, kurye_ad=k.ad, durum=case when istekli then 'kabul' else 'teklif' end where id=p_id and durum in ('bekliyor','teklif');
  if not found then raise exception 'Bu iş artık atanamaz'; end if;
  delete from basvuru where siparis_id=p_id;
end $$;

-- yalnızca paket alınmadan önce bırakılabilir
create or replace function public.birak(p_id bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set durum='bekliyor', kurye=null, kurye_ad=null where id=p_id and kurye=auth.uid() and durum='kabul';
  if not found then raise exception 'Bu iş artık bırakılamaz, destekten yaz'; end if;
  update durak set varis=null where siparis_id=p_id and bitis is null;
  insert into birakma(kurye,siparis_id) values(auth.uid(),p_id);
end $$;

create or replace function public.kurye_arac_sec(p_arac text) returns void language plpgsql security definer set search_path=public as $$
begin
  if p_arac not in ('motor','araba') then raise exception 'Geçersiz seçim'; end if;
  if exists(select 1 from siparis where kurye=auth.uid() and durum in ('teklif','kabul','alindi')) then raise exception 'Açık işin varken araç değiştirilemez'; end if;
  update profil set arac=p_arac where id=auth.uid() and rol='kurye';
  delete from basvuru where kurye=auth.uid();
end $$;

create or replace function public.kurye_bilgi_kaydet(p jsonb) returns void language plpgsql security definer set search_path=public as $$
declare v_iban text := upper(regexp_replace(coalesce(p->>'iban',''),'\s','','g')); v_no text := trim(coalesce(p->>'vergi_no',''));
begin
  if not exists(select 1 from profil where id=auth.uid() and rol='kurye') then raise exception 'Yetki yok'; end if;
  if v_iban<>'' and v_iban !~ '^TR[0-9]{24}$' then raise exception 'IBAN TR ile başlamalı ve 26 karakter olmalı'; end if;
  if v_no<>'' and v_no !~ '^[0-9]{10,11}$' then raise exception 'Vergi no 10-11 haneli olmalı'; end if;
  insert into kurye_bilgi values(auth.uid(),left(trim(coalesce(p->>'adres','')),200),v_no,left(trim(coalesce(p->>'vergi_dairesi','')),60),v_iban)
  on conflict(kullanici) do update set adres=excluded.adres, vergi_no=excluded.vergi_no, vergi_dairesi=excluded.vergi_dairesi, iban=excluded.iban;
end $$;

revoke execute on function public.havuz(), public.basvur(bigint,boolean), public.ata(bigint,uuid), public.birak(bigint), public.kurye_arac_sec(text), public.kurye_bilgi_kaydet(jsonb) from public, anon;
grant execute on function public.havuz(), public.basvur(bigint,boolean), public.ata(bigint,uuid), public.birak(bigint), public.kurye_arac_sec(text), public.kurye_bilgi_kaydet(jsonb) to authenticated;
commit;
select 'Güncelleme 4 tamam' as sonuc;
