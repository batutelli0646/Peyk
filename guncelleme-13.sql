-- Peyk güncelleme 13: ileri tarihli işler ayrı grup; en fazla 9, toplam 8 sınırına sayılmaz.
begin;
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
    if acil>0 then raise exception 'Acil iş varken yalnız gün içi iş alabilirsin'; end if;
    if ileri>=9 then raise exception 'Aynı anda en fazla 9 ileri tarihli iş alabilirsin'; end if;
  else
    if acil>0 then raise exception 'Acil iş varken yalnız gün içi iş alabilirsin'; end if;
    if normal>=2 then raise exception 'Aynı anda en fazla 2 normal iş alabilirsin'; end if;
  end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id;
end $$;
revoke execute on function public.basvur(bigint,boolean) from public, anon;
grant execute on function public.basvur(bigint,boolean) to authenticated;
commit;
