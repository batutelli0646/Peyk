-- Uygulama içi bildirim kutusu (herkes yalnız kendi bildirimlerini okur) ve indirim tanımlanınca bildirim.
begin;
grant select on public.bildirim to authenticated;
drop policy if exists kendi on public.bildirim;
create policy kendi on public.bildirim for select to authenticated using (kullanici=auth.uid());

create or replace function public.ozel_indirim_ver(p_id uuid, p_yuzde int, p_tutar int, p_adet int, p_not text default '') returns void language plpgsql security definer set search_path=public as $$
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_adet=0 then
    update profil set ozel_yuzde=0, ozel_tutar=0, ozel_kalan=0, ozel_not=null where id=p_id;
    return;
  end if;
  if p_adet<1 or p_adet>100 then raise exception 'Gönderi sayısı 1 ile 100 arası olmalı'; end if;
  if (coalesce(p_yuzde,0)>0)=(coalesce(p_tutar,0)>0) then raise exception 'Yüzde ya da tutar, yalnız birini yaz'; end if;
  if p_yuzde>100 or p_yuzde<0 or p_tutar<0 then raise exception 'Geçersiz indirim'; end if;
  update profil set ozel_yuzde=coalesce(p_yuzde,0), ozel_tutar=coalesce(p_tutar,0), ozel_kalan=p_adet, ozel_not=left(coalesce(p_not,''),100) where id=p_id and rol='musteri';
  if not found then raise exception 'Müşteri bulunamadı'; end if;
  perform bildir(p_id,'Sana özel indirim tanımlandı: '||case when coalesce(p_yuzde,0)>0 then '%'||p_yuzde else p_tutar||'₺' end||', '||p_adet||' gönderi');
  perform gonder_durt();
end $$;

create or replace function public.kurye_indirim(p_id uuid, p_yuzde int) returns void language plpgsql security definer set search_path=public as $$
declare v_eski int;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if p_yuzde is null or p_yuzde<0 or p_yuzde>100 then raise exception 'İndirim 0 ile 100 arası olmalı'; end if;
  select coalesce(komisyon_indirim,0) into v_eski from profil where id=p_id and rol='kurye';
  update profil set komisyon_indirim=p_yuzde where id=p_id and rol='kurye';
  if v_eski is not null and p_yuzde>0 and p_yuzde<>v_eski then
    perform bildir(p_id,'Komisyonunda %'||p_yuzde||' indirim tanımlandı'); perform gonder_durt();
  end if;
end $$;

create or replace function public.indirim_kaydet(p_kod text, p_yuzde int, p_tavan int, p_ilk boolean, p_aktif boolean) returns void language plpgsql security definer set search_path=public as $$
declare v_kod text := upper(trim(p_kod)); v_yeni boolean;
begin
  if not yonetici_mi() then raise exception 'Yetki yok'; end if;
  if v_kod !~ '^[A-Z0-9]{3,20}$' then raise exception 'Kod 3-20 harf/rakam olmalı (Türkçe harf olmadan)'; end if;
  v_yeni := not exists(select 1 from indirim where kod=v_kod);
  insert into indirim values(v_kod,p_yuzde,greatest(0,p_tavan),p_ilk,p_aktif)
  on conflict(kod) do update set yuzde=excluded.yuzde, tavan=excluded.tavan, ilk_gonderi=excluded.ilk_gonderi, aktif=excluded.aktif;
  -- yalnız yeni kod duyurulur; aç/kapat tekrar bildirim yollamaz
  if v_yeni and p_aktif then
    perform bildir(id,'Yeni indirim kodu: '||v_kod||' · %'||p_yuzde||' (en çok '||greatest(0,p_tavan)||'₺'||case when p_ilk then ', ilk gönderide' else '' end||')')
      from profil where rol='musteri' and silindi is null;
    perform gonder_durt();
  end if;
end $$;
commit;
