// Destek ve bilgi yazıları
const destekEkran=()=>geri('Destek')+`<main class="is"><h1>Merhaba! Nasıl yardımcı olabiliriz?</h1>${btn('alt','Mesajlar',1,'mesajlar')}<b>Sık sorulan sorular</b>${sssListe()}</main>`;
const bilgiEkran=()=>geri('Bilgi ve kurallar')+`<main>${sssListe()}${btn('alt','Hata bildir',0,'mesajlar')}<span class="mut">Peyk Kurye · deneme sürümü. Gerçek kişi bilgisi girme.</span></main>`;
