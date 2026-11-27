SAĞLICAKLA — kişisel iyi yaşam takip uygulaması
===============================================

BAŞLATMA
index.html dosyasını açın. Karşınıza modül seçim ekranı gelir:
  • Beslenme & Günlük  → öğünler, su, alışkanlıklar, günün ilerlemesi
  • Spor & Hareket     → hareket kataloğu, set/tekrar, haftalık grafik
Kurulum, sunucu veya hesap gerekmez. Tüm kayıtlar bu tarayıcıda saklanır.

TELEFONA KURMA (ÖNERİLEN: GITHUB PAGES)
1. Bu klasörün içeriğini GitHub'da boş bir depoya yükleyin. `index.html` doğrudan
   depo kökünde kalmalı; dosyalar ek klasöre taşınmamalıdır.
2. GitHub → Settings → Pages → Deploy from a branch → `main` / `root` seçin.
3. GitHub'ın verdiği https:// adresini telefonda açın. Chrome/Android'de menüden
   “Ana ekrana ekle” veya “Uygulamayı yükle” seçin. iPhone/Safari'de Paylaş →
   “Ana Ekrana Ekle” seçin.
4. İlk açılıştan sonra uygulama çevrimdışı kullanım için önbelleğe alınır.

ZIP İLE TEST
ZIP dosyasını telefona çıkarıp `index.html` ile açabilirsiniz; ancak çevrimdışı
kurulum/PWA davranışı tarayıcı güvenliği nedeniyle yalnızca HTTPS veya localhost
üzerinde etkinleşir. Kalıcı kullanım için GitHub Pages bağlantısını kullanın.

MODÜL YAPISI (dosyalar ayrı, veri ortak)
index.html        açılış / modül seçim ekranı
beslenme.html     beslenme modülü sayfası
beslenme.js       beslenme modülünün mantığı
spor.html         spor modülü sayfası
spor.css          spora özel stiller
spor.js           spor modülünün mantığı
spor-katalog.js   420 hareketlik veri dosyası (verim puanı + bölge sıralaması)
launcher.css      açılış ekranının stilleri
ortak/app.css     tüm modüllerin ortak tasarımı (renk, tipografi, kart, form)
ortak/core.js     ortak çekirdek: depolama, gün modeli, tema, bildirim
app.webmanifest   telefona yüklenebilir web uygulaması tanımı
sw.js             çevrimdışı önbellek

Modüller birbirine normal bağlantıyla geçer (<a href="spor.html">), bu yüzden
dosya:// üzerinde de çalışır. Sayfalar ayrı olsa da tek bir kayıt deposunu
(localStorage anahtarı: saglicakla-modern-v1) kullanırlar. Bir günün verisi:

  days["2026-10-27"] = {
    meals, water, steps, minutes, habits, mood, workouts
  }

Spor modülüne eklenen bir antrenman hem day.workouts içine yazılır hem de
day.minutes ve day.steps alanlarına işlenir; böylece beslenme ekranındaki
"Bugün kendin için" paneli ve ilerleme çubuğu otomatik güncellenir.

İNTERNET GEREKTİREN TEK ŞEYLER
- Google Fonts (Manrope + DM Sans). Bağlantı yoksa sistem yazı tipine düşer.
- Gemini veya Grok ile yemek adından ve fotoğraftan besin tahmini (kendi API anahtarınız gerekir).

NELER VAR
- Kişisel profil: yaş, cinsiyet, boy, kilo, isteğe bağlı yağ oranı ve hedef; BMR tabanlı günlük hedef önerisi
- Yürüyüş, koşu, bisiklet, yüzme ve kuvvet antrenmanı için süre + adım kaydı; kilo bazlı yaklaşık aktivite kalorisi ve net kalori görünümü
- Ayrı Bilgi merkezi: kalori, BMR, MET, makrolar ve kayıtların doğru okunması hakkında 10 açıklayıcı kart
- Gün gün kayıt: öğün, su, adım, hareket dakikası, alışkanlık, ruh hali
- Spor: 420 hareketlik salon kataloğu (11 bölge), bölge · ekipman · seviye ·
  tür filtreleri, arama ve sıralama (verim / isim / seviye)
- Her harekette "verim puanı" (0-100) ve bölge içi sıralaması (#1 Göğüs gibi),
  açıklama + "nasıl yapılır" adımları + ipucu; verim puanı kas gelişimi ve
  kuvvet kazanımı göz önünde tutularak verilmiş editoryal bir puandır
- Hareket detayında hedef bölge, ekipman, seviye, hareket türü ve puan açıklaması;
  her kayıt için set/tekrar, dinlenme, tempo ve RIR ayarları
- Set/tekrar/ağırlık veya süre/mesafe kaydı, yaklaşık kalori hesabı
- Haftalık "genel verim" yüzdesi: aktif gün, dakika, set ve seri oranlarının
  ağırlıklı ortalaması (hedefler: 5 gün · 150 dk · 60 set · 3 gün seri)
- Bugün / geçmiş gün arasında gezinme (‹ › okları, tarih seçici)
- Öğün ekleme-düzenleme-silme + geri alma, kayıtlarda arama
- Kalori, makro, su ve adım hedefleri
- Haftalık ve aylık hareket grafiği
- Tarif arama, JSON yedek indirme / geri yükleme
- Açık / koyu görünüm (tercih hatırlanır), mobil alt menü

KLAVYE KISAYOLLARI
1–5      bölümler arasında geçiş (açılışta: 1 beslenme, 2 spor)
N        yeni öğün          W  bir bardak su
T        açık/koyu görünüm  ←/→  önceki / sonraki gün

YAPAY ZEKÂ API ANAHTARLARI
Ayarlar → "Yapay zekâ sağlayıcısı" bölümünden Gemini veya Grok'u seçip anahtarını
ekleyin. Anahtarlar bu tarayıcıda saklanır ve JSON yedeğine dahil edilmez. Yemek
adından veya fotoğraftan tahmin yaklaşık değerdir; kaydetmeden önce kontrol edin.

GİZLİLİK VE SINIRLAR
Tarayıcı verilerini temizlemek kayıtları ve API anahtarlarını silebilir; düzenli
yedek alın. API anahtarı tarayıcı depolamasında tutulur; uygulamada bir sunucu
katmanı olmadığı için sağlayıcı isteklerinde doğrudan kullanılır.
Fotoğraftan elde edilen besin değerleri ve spor kalori tahminleri yaklaşık
değerlerdir. Profilde kilo yoksa spor kaydı 70 kg varsayımıyla hesaplanır.
Uygulama tıbbi öneri veya teşhis sunmaz.
Kişisel aktivite tahminleri kaydedilmiş kilo bilgisiyle yapılır; tempo, kondisyon,
zemin ve ölçüm hataları sonucu değiştirebilir. Uygulama hesapları tıbbi öneri,
teşhis veya tedavi yerine geçmez.
