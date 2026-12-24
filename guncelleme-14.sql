-- Peyk güncelleme 14: acil iş varken ileri tarihli iş de görülür ve alınır.
begin;
create or replace function public.havuz() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x.j order by x.id desc),'[]'::jsonb) from (
    select s.id, jsonb_build_object('id',s.id,'tur',s.tur,'arac',s.arac,'agirlik',s.agirlik,'icerik',s.icerik,
      'ucret',s.ucret,'komisyon',s.komisyon,'olusturma',s.olusturma,'planli',s.planli,'yukleme',s.yukleme,'odeyen',s.odeyen,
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

create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil; t text; n int; acil int; normal int; gunici int; ileri int;
begin
  -- kurye satırı kilitlenir: aynı anda iki iş alınarak sınır aşılamaz
  select * into k from profil where id=auth.uid() and rol='kurye' and onay for update;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  select tur into t from siparis where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba') for update;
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
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id;
end $$;
revoke execute on function public.havuz(), public.basvur(bigint,boolean) from public, anon;
grant execute on function public.havuz(), public.basvur(bigint,boolean) to authenticated;
commit;
