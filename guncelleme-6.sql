-- Peyk güncelleme 6: alımda da ad soyad ve fotoğraf; başvuran kuryeye iş doğrudan verilir.
begin;
create or replace function public.durak_tamamla(p_durak bigint, p_ad text default '', p_foto text default '') returns text language plpgsql security definer set search_path=public as $$
declare d durak; s siparis; y ayar; ek int := 0;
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
  select * into y from ayar where id=1;
  if d.varis is not null then ek := greatest(0, floor(extract(epoch from now()-d.varis)/60)::int - y.bekleme_ucretsiz)*y.bekleme_dk; end if;
  update durak set bitis=now() where id=p_durak;
  update siparis set ucret=ucret+ek, bekleme=bekleme+ek,
    durum = case when d.sira=0 then 'alindi' when not exists(select 1 from durak where siparis_id=s.id and sira>0 and bitis is null) then 'teslim' else durum end
    where id=s.id;
  update siparis set teslim_zamani=now() where id=s.id and durum='teslim';
  return 'tamam';
end $$;

-- ilk başvuran işi alır
create or replace function public.basvur(p_id bigint, p_vazgec boolean default false) returns void language plpgsql security definer set search_path=public as $$
declare k profil;
begin
  select * into k from profil where id=auth.uid() and rol='kurye' and onay;
  if k.id is null then raise exception 'Yetki yok'; end if;
  if p_vazgec then return; end if;
  if not k.musait then raise exception 'Önce çevrimiçi ol'; end if;
  update siparis set kurye=k.id, kurye_ad=k.ad, durum='kabul' where id=p_id and durum='bekliyor' and (arac='motor' or k.arac='araba');
  if not found then raise exception 'Bu iş artık açık değil'; end if;
end $$;
delete from public.basvuru;

revoke execute on function public.durak_tamamla(bigint,text,text), public.basvur(bigint,boolean) from public, anon;
grant execute on function public.durak_tamamla(bigint,text,text), public.basvur(bigint,boolean) to authenticated;
commit;
select 'Güncelleme 6 tamam' as sonuc;
