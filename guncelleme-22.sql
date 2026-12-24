-- Peyk güncelleme 22: acil yalnız motor; teslim süresi kurye işi alınca başlar.
begin;
alter table public.siparis add column if not exists kabul_zamani timestamptz;

create or replace function public.acil_kurali() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='INSERT' then
    if new.tur='oncelikli' and new.arac<>'motor' then raise exception 'Acil gönderi yalnız motorla yapılır'; end if;
    return new;
  end if;
  if new.durum='kabul' and old.durum='bekliyor' then
    if new.tur='oncelikli' and not exists(select 1 from profil where id=new.kurye and arac='motor') then raise exception 'Acil işleri yalnız motokuryeler alabilir'; end if;
    new.kabul_zamani := now();
  elsif new.durum='bekliyor' and old.durum='kabul' then new.kabul_zamani := null;
  end if;
  return new;
end $$;
drop trigger if exists acil_kurali on public.siparis;
create trigger acil_kurali before insert or update of durum on public.siparis for each row execute function public.acil_kurali();
revoke execute on function public.acil_kurali() from public, anon, authenticated;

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
      and (s.tur<>'oncelikli' or k.arac='motor')
      -- elinde acil iş olan kurye yalnız gün içi ve ileri tarihli işleri görür
      and (s.tur in ('aynigun','ileri') or not exists(select 1 from siparis a where a.kurye=k.id and a.durum in ('kabul','alindi') and a.tur='oncelikli'))
    order by s.id desc) x
$$;

create or replace function public.siparis_bildir() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if tg_op='UPDATE' and new.durum is not distinct from old.durum then return null; end if;
  if tg_op='UPDATE' and new.durum='kabul' then perform bildir(new.musteri,'Kurye işini aldı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='alindi' then perform bildir(new.musteri,'Kuryen yola çıktı (No. '||new.id||')');
  elsif tg_op='UPDATE' and new.durum='teslim' then
    perform bildir(new.musteri,'Paketin teslim edildi (No. '||new.id||')');
    insert into eposta(siparis_id) values(new.id) on conflict do nothing;
  elsif tg_op='UPDATE' and new.durum='iptal' then
    -- iptali yapan kendisine haber gitmez
    if coalesce(new.kurye,old.kurye) is distinct from auth.uid() and coalesce(new.kurye,old.kurye) is not null then perform bildir(coalesce(new.kurye,old.kurye),'İş iptal edildi (No. '||new.id||')'); end if;
    if new.musteri is distinct from auth.uid() then perform bildir(new.musteri,'Gönderin iptal edildi (No. '||new.id||')'); end if;
  elsif tg_op='UPDATE' and new.durum='bekliyor' and old.durum='kabul' then
    perform bildir(new.musteri,'Kurye işi bıraktı, yeni kurye aranıyor (No. '||new.id||')');
  end if;
  if new.durum='bekliyor' then perform bildir(id,'Yeni iş var') from profil where rol='kurye' and onay and musait and id<>new.musteri and (new.tur<>'oncelikli' or arac='motor'); end if;
  perform gonder_durt();
  return null;
end $$;

-- daha önce açılmış, henüz alınmamış arabalı acil işler motora döner
update public.siparis set arac='motor' where tur='oncelikli' and arac='araba' and durum='bekliyor' and agirlik<=20;
commit;
