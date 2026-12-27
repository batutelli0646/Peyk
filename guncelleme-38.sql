-- İptal nedeni ve sürücü belgesi geçerlilik tarihi
alter table public.siparis add column if not exists iptal_neden text;
alter table public.profil add column if not exists ehliyet_bitis date;

create or replace function public.iptal_nedeni_yaz(p_id bigint, p_neden text) returns void language plpgsql security definer set search_path=public as $$
begin
  update siparis set iptal_neden=left(trim(p_neden),60), degisti=now()
   where id=p_id and durum='iptal' and iptal_neden is null and (musteri=auth.uid() or public.yonetici_mi());
end $$;

create or replace function public.ehliyet_tarih(p_id uuid, p_tarih date) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.yonetici_mi() then raise exception 'Yetki yok'; end if;
  update profil set ehliyet_bitis=p_tarih where id=p_id and rol='kurye';
end $$;

-- süresi dolan sürücü belgesiyle yeni iş alınamaz ve atanamaz
create or replace function public.ehliyet_kontrol() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.kurye is not null and new.kurye is distinct from old.kurye
     and exists(select 1 from profil where id=new.kurye and ehliyet_bitis < (now() at time zone 'Europe/Istanbul')::date) then
    raise exception 'Sürücü belgesinin süresi dolmuş: yeni iş alınamaz';
  end if;
  return new;
end $$;
drop trigger if exists ehliyet_kontrol on public.siparis;
create trigger ehliyet_kontrol before update of kurye on public.siparis for each row execute function public.ehliyet_kontrol();

revoke execute on function public.iptal_nedeni_yaz(bigint,text), public.ehliyet_tarih(uuid,date), public.ehliyet_kontrol() from public, anon;
grant execute on function public.iptal_nedeni_yaz(bigint,text), public.ehliyet_tarih(uuid,date) to authenticated;
