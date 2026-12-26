// Supabase Edge Function. Yalnız veritabanı dürtebilir (x-peyk anahtarı); kuyruktakini gönderir, veri döndürmez.
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';
import nodemailer from 'npm:nodemailer@6.9.16';
import { calistir } from './is.js';

Deno.serve(async (istek) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // anahtar tablosu henüz kurulmadıysa (güncelleme 36) eskisi gibi çalışır
  const { data: ic } = await db.from('ic_anahtar').select('anahtar').eq('id', 1).maybeSingle();
  if (ic && istek.headers.get('x-peyk') !== ic.anahtar) return new Response('yetkisiz', { status: 401 });
  const sifre = Deno.env.get('SMTP_SIFRE'); // Gmail uygulama şifresi; yoksa e-postalar kuyrukta bekler
  const kullanici = Deno.env.get('SMTP_KULLANICI') || 'peykdestek@gmail.com';
  const t = sifre ? nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: kullanici, pass: sifre } }) : null;
  const posta = t && ((to: string, subject: string, html: string) => t.sendMail({ from: `Peyk <${kullanici}>`, to, subject, html }));
  try {
    await calistir({ db, push: webpush, posta });
    return new Response('tamam');
  } catch (e) {
    console.error(e);
    return new Response('hata', { status: 500 });
  }
});
