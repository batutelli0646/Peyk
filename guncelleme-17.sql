-- Peyk güncelleme 17: onaylı işletme nakit ödemez; yönetici haftalık toplar; komisyon %10.
begin;
alter table public.ayar add column if not exists isletme_komisyon int not null default 10;
alter table public.siparis add column if not exists veresiye boolean not null default false;
alter table public.siparis add column if not exists tahsil_zamani timestamptz;

create or replace function public.isletme_isi() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if exists(select 1 from isletme where kullanici=new.musteri and durum='onayli') then
    new.veresiye := true;
    -- indirim yine Peyk payından düşer, kuryenin payı azalmaz
    new.komisyon := round((new.ucret+new.indirim)*(select isletme_komisyon from ayar where id=1)/100.0) - new.indirim;
  end if;
  return new;
end $$;
drop trigger if exists isletme_isi on public.siparis;
create trigger isletme_isi before insert on public.siparis for each row execute function public.isletme_isi();

-- nakit işte komisyon bakiyeden düşer; işletme işinde teslim edilince kuryenin payı bakiyeye eklenir
create or replace function public.bakiye(p_kurye uuid) returns int language sql stable security definer set search_path=public as $$
  select (coalesce((select sum(tutar) from bakiye_yukleme where kurye=p_kurye),0)
    - coalesce((select sum(komisyon) from siparis where kurye=p_kurye and not veresiye and durum in ('kabul','alindi','teslim') and not komisyon_odendi),0)
    + coalesce((select sum(ucret-komisyon) from siparis where kurye=p_kurye and veresiye and durum='teslim'),0)
    - coalesce((select sum(ceza) from birakma where kurye=p_kurye and not ceza_odendi),0))::int
$$;

create or replace function public.isletme_tahsil(p_musteri uuid, p_son bigint) returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  update siparis set tahsil_zamani=now() where musteri=p_musteri and veresiye and durum='teslim' and tahsil_zamani is null and id<=p_son;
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
    kg_ucret=kg_ucret || coalesce((select jsonb_object_agg(key,greatest(0,value::int)) from jsonb_each_text(p->'kg') where kg_ucret ? key),'{}'::jsonb)
  where id=1;
end $$;

create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil; t text; n int; acil int; normal int; gunici int; ileri int; kom int;
begin
  -- kurye satırı kilitlenir: aynı anda iki iş alınarak sınır aşılamaz
  select * into k from profil where id=auth.uid() and rol='kurye' and onay for update;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  select tur, case when veresiye then 0 else komisyon end into t, kom from siparis where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba') for update;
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
  if kom>0 and public.bakiye(k.id)-kom < -100 then raise exception 'Bakiyen yetersiz: en fazla eksi 100 liraya inebilirsin. Yükleme için destekten yaz'; end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id;
end $$;

create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',s.komisyon,'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,'veresiye',s.veresiye,
      'duraklar',(select jsonb_agg(jsonb_build_object('sira',d.sira,'ilce',d.ilce,
          'adres',public.adres_gizle(d.adres),'talimat',regexp_replace(d.talimat,'[0-9]+','**','g'),
          'lat',round(coalesce(d.lat,i.lat),3),'lon',round(coalesce(d.lon,i.lon),3),'yaklasik',d.lat is null) order by d.sira)
        from durak d left join ilce i on i.ad=d.ilce where d.siparis_id=s.id)) as j
    from siparis s join profil k on k.id=auth.uid() and k.rol='kurye' and k.onay
    where s.durum='bekliyor' and (s.arac='motor' or k.arac='araba')
      -- elinde acil iş olan kurye yalnız gün içi ve ileri tarihli işleri görür
      and (s.tur in ('aynigun','ileri') or not exists(select 1 from siparis a where a.kurye=k.id and a.durum in ('kabul','alindi') and a.tur='oncelikli'))
    order by s.id desc) x
$$;

revoke execute on function public.isletme_isi(), public.bakiye(uuid), public.isletme_tahsil(uuid,bigint), public.ayar_kaydet(jsonb), public.basvur(bigint,boolean), public.havuz() from public, anon, authenticated;
grant execute on function public.isletme_tahsil(uuid,bigint), public.ayar_kaydet(jsonb), public.basvur(bigint,boolean), public.havuz() to authenticated;
commit;
