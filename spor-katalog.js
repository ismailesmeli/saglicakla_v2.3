/* ==========================================================================
   SağlıcakLA — Spor kataloğu (veri dosyası)
   Salon ekipmanları dahil 400+ hareket; her hareketin "verim" puanı,
   bölge içi sıralaması, açıklaması, nasıl yapıldığı ve ipucu vardır.

   Verim puanı (0-100): hareketin hedef bölge için göreli etkinliği.
   Kas gelişimi + kuvvet kazanımı göz önünde tutularak verilmiş
   editoryal bir puanlamadır; kişisel anatomiye göre değişebilir.
   ========================================================================== */
(() => {
  'use strict';

  /* ekipman: etiket + kısa not (kart/detay ekranındaki "neden verimli" metnine girer) */
  const EQ = {
    bb:  { label: 'Bar',              note: 'Ağır yük avantajı; güç gelişimi yüksek.' },
    db:  { label: 'Dambıl',           note: 'Geniş açı ve denge; simetri için iyi.' },
    mc:  { label: 'Makine',           note: 'Sabit hareket yolu; formu korumak kolay.' },
    cb:  { label: 'Kablo',            note: 'Kuvvet her açıda sabit; kas sürekli gergin.' },
    sm:  { label: 'Smith makinesi',   note: 'Bar yolu sabit; ağır yükte güvenli.' },
    ez:  { label: 'EZ bar',           note: 'Bilek dostu açı; kol hareketlerinde rahat.' },
    kb:  { label: 'Kettlebell',       note: 'Denge ve patlayıcılık; kavrama farklı.' },
    bd:  { label: 'Direnç bandı',     note: 'Eklem dostu; ev/seyahat için pratik.' },
    bw:  { label: 'Vücut ağırlığı',   note: 'Ekipmansız; her yerde yapılabilir.' },
    trx: { label: 'TRX',              note: 'Denge ve core katılımı yüksek.' },
    dbu: { label: 'Tek kol dambıl',   note: 'Tek taraflı çalışma; simetri ve denge.' }
  };

  const REGION_EMOJI = {
    'Göğüs': '🏋️', 'Sırt': '🧗', 'Omuz': '🎯', 'Biceps': '💪', 'Triceps': '🦾',
    'Ön kol': '🤝', 'Karın': '🧘', 'Kalça': '🍑', 'Bacak': '🦵', 'Kardiyo': '🏃', 'Mobilite': '🤸'
  };

  const nameFor = (eq, base) => {
    switch (eq) {
      case 'bb': return `Barbell ${base}`;
      case 'db': return `Dambıl ${base}`;
      case 'mc': return `${base} makinesi`;
      case 'cb': return `Kablo ${base}`;
      case 'sm': return `Smith ${base}`;
      case 'ez': return `EZ bar ${base}`;
      case 'kb': return `Kettlebell ${base}`;
      case 'bd': return `Band ${base}`;
      case 'trx': return `TRX ${base}`;
      case 'dbu': return `Tek kol ${base.toLocaleLowerCase('tr-TR')}`;
      default: return base;
    }
  };

  const verdict = score => {
    if (score >= 93) return 'Bu bölge için en verimli seçeneklerden biri.';
    if (score >= 85) return 'Çok yüksek verim; programa rahatça konur.';
    if (score >= 75) return 'Yüksek verim; destekleyici hareket olarak güçlü.';
    if (score >= 65) return 'Orta verim; tamamlayıcı hareket.';
    return 'Temel/ısınma düzeyi; tek başına yeterli değil.';
  };

  /* ------------------------------------------------------------------------
     m(id, ad, bölge, açıklama, adımlar, ipucu, seviye, varyantlar, ek)
     varyant: [ekipman, verimPuanı, (isteğe bağlı ad)]
     ek: { uni:1 → tek kol dambıl varyantı, band:0 → band varyantı ekleme,
           type, met, reps, min }
     ------------------------------------------------------------------------ */
  const m = (id, n, r, d, s, tip, l, v, extra = {}) => ({ id, n, r, d, s, tip, l, v, ...extra });

  const MOVES = [
    /* ================================ GÖĞÜS ============================= */
    m('bench-press', 'Bench press', 'Göğüs',
      'Göğüs gelişiminin altın standardı; hem kuvvet hem hacim.',
      ['Kürek kemiklerini sıkıp sırtüstü uzan.', 'Barı göğsün alt kısmına kontrollü indir.', 'Ayaklardan güç alarak yukarı it.'],
      'Dirsekleri 45° tut; barı boyna değil göğse indir.', 2,
      [['bb', 98], ['db', 95], ['mc', 82, 'Göğüs pres makinesi'], ['sm', 86], ['ez', 88], ['bd', 70]], { uni: 1 }),

    m('incline-press', 'Incline press', 'Göğüs',
      'Üst göğsü öne çıkarır; omuz-göğüs geçişini doldurur.',
      ['Sehpayı 30-40° eğ.', 'Dambıl/barı üst göğse indir.', 'Yukarı ve hafif içe it.'],
      'Açı 45°’yi geçmesin, yoksa yük omuza kayar.', 2,
      [['bb', 94], ['db', 92], ['mc', 80, 'Üst göğüs pres makinesi'], ['sm', 84], ['bd', 68]], { uni: 1 }),

    m('decline-press', 'Decline press', 'Göğüs',
      'Alt göğsü hedefler; bench’te zorlanan bölgeyi tamamlar.',
      ['Sehpayı aşağı eğ.', 'Barı alt göğse indir.', 'Kontrollü yukarı it.'],
      'Baş aşağı pozisyonda ağırlığı abartma.', 3,
      [['bb', 88], ['db', 86], ['mc', 78, 'Alt göğüs pres makinesi'], ['sm', 82]]),

    m('chest-fly', 'Chest fly', 'Göğüs',
      'Kolları açarak göğsü izole eder; esneme hissi yüksek.',
      ['Kollar hafif bükülü, geniş aç.', 'Göğüs hizasında birleştir.', 'Yavaşça aç.'],
      'Ağırlığı değil, gerilimi hissetmeye çalış.', 1,
      [['db', 90], ['cb', 88, 'Kablo fly'], ['mc', 80, 'Pec deck'], ['bd', 66]], { uni: 1 }),

    m('cable-crossover', 'Cable crossover', 'Göğüs',
      'Kuvvet her açıda sabit kaldığı için göğsü sürekli gergin tutar.',
      ['Kabloları yukarıdan tut.', 'Önde birleştir, bir an sık.', 'Kontrollü aç.'],
      'Gövdeyi öne yatırma; hareket göğüsten gelsin.', 2,
      [['cb', 92], ['mc', 78, 'Crossover makinesi'], ['bd', 72]]),

    m('push-up', 'Şınav', 'Göğüs',
      'Ekipmansız göğüs hareketi; core’u da çalıştırır.',
      ['Eller omuz genişliğinde, gövde düz.', 'Dirsek 45° kır, göğüs yere yaklaşsın.', 'İterek yukarı çık.'],
      'Kalça düşmesin; karın sıkı dursun.', 1,
      [['bw', 82], ['trx', 78], ['bd', 72]]),

    m('dip-chest', 'Chest dip', 'Göğüs',
      'Alt göğüs ve triceps için güçlü bileşik hareket.',
      ['Paralel barlara çık, gövdeyi hafif öne yat.', 'Dirsekleri kır ve in.', 'İterek yukarı çık.'],
      'Gövde dikleşirse yük tricepse kayar.', 3,
      [['bw', 88], ['mc', 80, 'Göğüs dip makinesi'], ['bd', 66]]),

    m('pullover', 'Pullover', 'Göğüs',
      'Göğüs ve sırtı birlikte geren nadir hareket.',
      ['Sırtüstü yat, dambılı baş üstünde tut.', 'Kolları hafif bükülü geriye indir.', 'Göğüs hizasına getir.'],
      'Omuzlarını zorlama; açıyı kontrollü artır.', 2,
      [['db', 84], ['cb', 82], ['mc', 74, 'Pullover makinesi']]),

    m('landmine-press', 'Landmine press', 'Göğüs',
      'Omuz dostu itiş; üst göğüs ve ön omzu çalıştırır.',
      ['Barın ucunu tut, göğüs hizasından it.', 'Yukarı ve öne doğru uzat.', 'Kontrollü geri getir.'],
      'Gövdeyi döndürmeden, tek kol çalış.', 2,
      [['bb', 80], ['kb', 76]], { uni: 1 }),

    m('floor-press', 'Floor press', 'Göğüs',
      'Yerden itiş; göğsün alt noktasını ve tricepsi güçlendirir.',
      ['Sırtüstü yere yat.', 'Dambılı göğüs hizasından it.', 'Dirsekler yere değince dur, tekrar it.'],
      'Dirseği yere vurma, kontrollü değdir.', 2,
      [['bb', 78], ['db', 80], ['bd', 70]]),

    m('squeeze-press', 'Squeeze press', 'Göğüs',
      'İki dambılı birbirine bastırarak iç göğsü zorlar.',
      ['İki dambılı göğüs önünde birleştir.', 'Birbirine bastırarak yukarı it.', 'Kontrollü indir.'],
      'Bastırma kuvvetini koru; dambıllar ayrılmasın.', 2,
      [['db', 82], ['bd', 66]], { uni: 0 }),

    m('incline-fly', 'Incline fly', 'Göğüs',
      'Üst göğsü izole eder; estetik görünüm için tercih edilir.',
      ['Sehpayı 30° eğ.', 'Kollar hafif bükülü aç.', 'Üst göğüste birleştir.'],
      'Açıyı göğüs hizasının altına indirme.', 2,
      [['db', 86], ['cb', 84, 'Kablo incline fly'], ['mc', 76, 'Incline fly makinesi']]),

    m('low-cable-fly', 'Low cable fly', 'Göğüs',
      'Aşağıdan yukarı açı; üst göğsü sıkıştırır.',
      ['Kabloları alt noktadan tut.', 'Göğüs hizasında yukarı birleştir.', 'Kontrollü indir.'],
      'Dirsekleri bükmeden, kavisli yol izle.', 2,
      [['cb', 86], ['bd', 68]]),

    m('machine-chest-press', 'Machine chest press', 'Göğüs',
      'Yeni başlayan için en güvenli göğüs itişi.',
      ['Kolları omuz hizasında ayarla.', 'İleri it, dirsekleri kilitleme.', 'Kontrollü geri gel.'],
      'Koltuk yüksekliğini göğüs hizasına ayarla.', 1,
      [['mc', 80], ['sm', 78, 'Smith chest press'], ['bd', 64]]),

    /* ================================= SIRT ============================= */
    m('row', 'Row', 'Sırt',
      'Sırt kalınlığının temeli; kürek kemiği kontrolünü öğretir.',
      ['Gövdeyi sabit tut, ağırlığı göbeğe çek.', 'Kürek kemiğini geriye sık.', 'Kontrollü bırak.'],
      'Gövdeyi sallayarak ağırlık kaldırma.', 2,
      [['bb', 94], ['db', 92], ['mc', 84, 'Sırt çekiş makinesi'], ['cb', 88, 'Kablo row'], ['trx', 80], ['bd', 72]], { uni: 1 }),

    m('lat-pulldown', 'Lat pulldown', 'Sırt',
      'Barfiks çekemeyenler için en iyi sırt genişliği hareketi.',
      ['Barı geniş tut, göğse doğru çek.', 'Dirsekleri gövdeye yaklaştır.', 'Kontrollü yukarı bırak.'],
      'Gövdeyi geriye fazla yatırma.', 1,
      [['mc', 90, 'Lat pulldown makinesi'], ['cb', 88, 'Kablo lat pulldown'], ['bd', 74]]),

    m('pull-up', 'Pull-up', 'Sırt',
      'Sırt genişliği için en verimli vücut ağırlığı hareketi.',
      ['Barı omuz genişliğinden biraz geniş tut.', 'Çeneni barın üstüne getir.', 'Yavaş in.'],
      'Sallanma yok; ilk hedef 3 tekrar.', 3,
      [['bw', 94], ['mc', 86, 'Yardımlı pull-up makinesi'], ['bd', 76]]),

    m('deadlift', 'Deadlift', 'Sırt',
      'Tüm arka zinciri çalıştıran en kapsamlı kuvvet hareketi.',
      ['Barı ayak ortasında tut, sırt düz.', 'Bacak ve kalçayla kaldır.', 'Kalçayı sıkarak dikil.'],
      'Sırt yuvarlanırsa ağırlığı azalt.', 3,
      [['bb', 96], ['db', 88], ['kb', 84], ['sm', 80], ['bd', 62]]),

    m('straight-arm-pulldown', 'Straight arm pulldown', 'Sırt',
      'Sırtı izole eder; latları germeden çalıştırır.',
      ['Kollar düz, barı göğse indir.', 'Latları sık.', 'Kontrollü yukarı bırak.'],
      'Dirsekleri bükme; hareket omuzdan gelsin.', 1,
      [['cb', 82], ['bd', 70]]),

    m('shrug', 'Shrug', 'Sırt',
      'Trapezleri kalınlaştırır; boyun-sırt geçişini doldurur.',
      ['Ağırlıkları yanlarda tut.', 'Omuzları kulaklara doğru kaldır.', 'Bir an bekle, indir.'],
      'Omuz çemberi çizme; düz kaldır.', 1,
      [['bb', 86], ['db', 88], ['mc', 80, 'Shrug makinesi'], ['cb', 84], ['bd', 70]]),

    m('back-extension', 'Back extension', 'Sırt',
      'Alt sırt ve kalçayı güçlendirir; bel sağlığı için önemli.',
      ['Sehpaya yerleş, gövdeyi öne eğ.', 'Kalça ve sırtla doğrul.', 'Tepeye gelince sık.'],
      'Aşırı geriye yaslanma.', 1,
      [['bw', 78], ['mc', 76, 'Back extension makinesi'], ['bd', 62]]),

    m('t-bar-row', 'T-bar row', 'Sırt',
      'Sırt kalınlığı için bar row’un destekli versiyonu.',
      ['Barı göğsüne çek.', 'Kürek kemiklerini sık.', 'Kontrollü indir.'],
      'Bel çukurlaşmasın; gövde sabit.', 2,
      [['bb', 88], ['mc', 84, 'T-bar makinesi']]),

    m('seated-cable-row', 'Seated cable row', 'Sırt',
      'Sabit gerginlik ile orta sırtı hedefler.',
      ['Otur, göğsü dik tut.', 'Kabloyu göbeğe çek.', 'Kontrollü bırak.'],
      'Gövdeyi öne-arkaya sallama.', 1,
      [['cb', 90], ['mc', 86, 'Seated row makinesi']]),

    m('inverted-row', 'Inverted row', 'Sırt',
      'Vücut ağırlığıyla yatay çekiş; barfiks öncesi ideal.',
      ['Barın altına yat, gövde düz.', 'Göğsünü bara çek.', 'Kontrollü in.'],
      'Kalçayı düşürme.', 2,
      [['trx', 82], ['bw', 80]]),

    m('rack-pull', 'Rack pull', 'Sırt',
      'Deadlift’in üst kısmı; tutuş ve sırt gücü.',
      ['Barı diz hizasındaki desteklerden al.', 'Kalçayı sıkarak kaldır.', 'Kontrollü indir.'],
      'Sırtı yuvarlamadan çalış.', 3,
      [['bb', 86], ['sm', 80]]),

    m('meadow-row', 'Meadow row', 'Sırt',
      'Landmine ile tek kol çekiş; alt latları vurur.',
      ['Barın ucunu tut, gövdeyi sabitle.', 'Dirseği geriye çek.', 'Kontrollü bırak.'],
      'Gövdeyi döndürme.', 2,
      [['bb', 84], ['kb', 78]]),

    m('chest-supported-row', 'Chest supported row', 'Sırt',
      'Bel yükü olmadan sırtı çalıştırır.',
      ['Göğsünü sehpaya yasla.', 'Ağırlığı yukarı çek.', 'Kontrollü indir.'],
      'Göğsü sehpadan kaldırma.', 2,
      [['db', 86], ['mc', 84, 'Chest supported row makinesi']]),

    m('single-arm-row', 'Single arm row', 'Sırt',
      'Tek taraflı çekiş; simetri farkını kapatır.',
      ['Bir el ve diz destekte.', 'Dambılı kalçaya doğru çek.', 'Kontrollü indir.'],
      'Gövdeyi döndürme.', 2,
      [['db', 88], ['cb', 86]]),

    m('superman', 'Superman', 'Sırt',
      'Alt sırtı ekipmansız güçlendirir.',
      ['Yüzüstü yat, kollar önde.', 'Kol ve bacakları kaldır.', '2 saniye tut.'],
      'Boynu zorlamadan bakış yerde.', 1,
      [['bw', 70], ['bd', 60]], { type: 'hold' }),

    /* ================================= OMUZ ============================= */
    m('overhead-press', 'Overhead press', 'Omuz',
      'Omuz kuvvetinin temeli; tüm deltoidi çalıştırır.',
      ['Barı omuz hizasında tut.', 'Yukarı it, başını hafif geri al.', 'Kontrollü indir.'],
      'Bel bükülmesin; karın sıkı.', 3,
      [['bb', 92], ['db', 90], ['mc', 82, 'Omuz pres makinesi'], ['sm', 86], ['kb', 80], ['bd', 68]]),

    m('lateral-raise', 'Lateral raise', 'Omuz',
      'Omuz genişliği için en etkili izolasyon.',
      ['Kollar hafif bükülü, yanlara aç.', 'Omuz hizasında dur.', 'Yavaş indir.'],
      'Sallanma yok; ağırlığı küçük tut.', 1,
      [['db', 94], ['cb', 90], ['mc', 82, 'Lateral raise makinesi'], ['bd', 68]]),

    m('front-raise', 'Front raise', 'Omuz',
      'Ön deltoidi hedefler; itiş gücünü destekler.',
      ['Ağırlıkları uyluk önünde tut.', 'Omuz hizasına kaldır.', 'Kontrollü indir.'],
      'Gövdeyi geriye yatırma.', 1,
      [['db', 84], ['cb', 82], ['mc', 74, 'Front raise makinesi'], ['bd', 66]]),

    m('rear-delt-fly', 'Rear delt fly', 'Omuz',
      'Arka omuz için en önemli hareket; duruşu düzeltir.',
      ['Gövdeyi öne eğ, kollar yanlara.', 'Kürek kemiğini sık.', 'Yavaş indir.'],
      'Trapezi devreye sokma; dirsek hafif bükülü.', 1,
      [['db', 88], ['cb', 86, 'Kablo rear delt fly'], ['mc', 80, 'Rear delt makinesi'], ['bd', 70]]),

    m('upright-row', 'Upright row', 'Omuz',
      'Yan omuz ve trapezi birlikte çalıştırır.',
      ['Barı gövdeye yakın tut.', 'Dirsekleri yukarı çek.', 'Kontrollü indir.'],
      'Omuz sıkışırsa geniş tutuş kullan.', 2,
      [['bb', 78], ['ez', 78], ['cb', 80], ['sm', 74]]),

    m('face-pull', 'Face pull', 'Omuz',
      'Arka omuz ve rotator manşet için en iyi tamamlayıcı.',
      ['Bandı/kablovu yüz hizasına sabitle.', 'Dirsekler dışa, yüze çek.', 'Kontrollü bırak.'],
      'Hafif ağırlıkla, her tekrarda sık.', 1,
      [['cb', 86], ['bd', 74]]),

    m('arnold-press', 'Arnold press', 'Omuz',
      'Dönüşlü pres; ön ve yan deltoidi birlikte yorar.',
      ['Dambılları avuç içi sana bakacak tut.', 'Döndürerek yukarı it.', 'Ters yönde indir.'],
      'Dönüşü dirsekten değil omuzdan yap.', 2,
      [['db', 86], ['bd', 64]]),

    m('y-raise', 'Y raise', 'Omuz',
      'Üst trapez ve yan omuz geçişini çalıştırır.',
      ['Kollar Y şeklinde yukarı aç.', 'Tepe noktada sık.', 'Yavaş indir.'],
      'Ağırlığı hafif tut; form bozulmasın.', 2,
      [['cb', 84], ['db', 82], ['bd', 70]]),

    m('handstand-push-up', 'Handstand push-up', 'Omuz',
      'Omuz için en zorlu vücut ağırlığı itişi.',
      ['Duvara yaslanarak ters dur.', 'Başını yere indir.', 'İterek yukarı çık.'],
      'Önce pike şınavla güç topla.', 3,
      [['bw', 84], ['bd', 60]]),

    m('cuban-press', 'Cuban press', 'Omuz',
      'Rotator manşet ve arka omuz sağlığı.',
      ['Dambılları dirsek 90° tut.', 'Dışa döndürüp yukarı it.', 'Ters sırayla indir.'],
      'Çok hafif ağırlıkla çalış.', 2,
      [['db', 72], ['cb', 70]]),

    m('plate-front-raise', 'Plate front raise', 'Omuz',
      'Disk ile ön omuz; kavrama da devreye girer.',
      ['Diski iki elle tut.', 'Omuz hizasına kaldır.', 'Kontrollü indir.'],
      'Gövdeyi sallama.', 1,
      [['bb', 74], ['db', 72]]),

    m('reverse-pec-deck', 'Reverse pec deck', 'Omuz',
      'Arka omzu makinede güvenle izole eder.',
      ['Göğsünü pede yasla.', 'Kolları yanlara aç.', 'Kontrollü kapat.'],
      'Ağırlığı abartma; sıkışmayı hisset.', 1,
      [['mc', 84], ['bd', 68]]),

    /* ================================ BICEPS ============================ */
    m('curl', 'Curl', 'Biceps',
      'Biceps için temel bükme; kol hacminin ana hareketi.',
      ['Dirsekleri gövdeye sabitle.', 'Ağırlığı yukarı bük.', 'Yavaş indir.'],
      'Sallanma yok; dirsek sabit.', 1,
      [['bb', 86], ['db', 88], ['ez', 88], ['cb', 84], ['mc', 78, 'Curl makinesi'], ['bd', 68]], { uni: 1 }),

    m('hammer-curl', 'Hammer curl', 'Biceps',
      'Brachialis’i büyütür; kola kalınlık verir.',
      ['Avuç içleri birbirine baksın.', 'Dirseği bük, yukarı kaldır.', 'Kontrollü indir.'],
      'Bileği çevirme.', 1,
      [['db', 88], ['cb', 84], ['bd', 70]], { uni: 1 }),

    m('preacher-curl', 'Preacher curl', 'Biceps',
      'Kısa başı izole eder; alt kısımda gerginlik yüksek.',
      ['Kolunu sehpaya yasla.', 'Ağırlığı bük.', 'Tam açılmaya yakın dur.'],
      'Alt noktada dirseği kilitleme.', 2,
      [['bb', 84], ['ez', 86], ['mc', 80, 'Preacher makinesi'], ['db', 82], ['bd', 66]], { uni: 1 }),

    m('concentration-curl', 'Concentration curl', 'Biceps',
      'Tek kol izolasyonu; zirve kasılmasını hissetmek için.',
      ['Otur, dirseği uyluğa yasla.', 'Yavaşça bük.', 'Zirvede bekle.'],
      'Hafif ağırlıkla hisse odaklan.', 1,
      [['db', 84], ['cb', 80]], { uni: 0 }),

    m('spider-curl', 'Spider curl', 'Biceps',
      'Sehpada yüzüstü; biceps kısa başını vurur.',
      ['Göğsünü sehpaya yasla.', 'Kollar aşağı sarkık bük.', 'Kontrollü indir.'],
      'Gövdeyi kaldırma.', 2,
      [['db', 82], ['ez', 80], ['cb', 78]]),

    m('incline-curl', 'Incline curl', 'Biceps',
      'Uzun başı gerer; biceps hacmi için çok verimli.',
      ['Sehpayı eğ, kollar aşağı sarkık.', 'Bük, tepeye gelince sık.', 'Yavaş indir.'],
      'Alt noktada esnemeyi hisset.', 2,
      [['db', 86], ['cb', 82], ['bd', 68]], { uni: 1 }),

    m('drag-curl', 'Drag curl', 'Biceps',
      'Dirseği geriye çekerek biceps’i farklı açıdan yükler.',
      ['Barı gövdeye yakın tut.', 'Dirsek geride, yukarı çek.', 'Kontrollü indir.'],
      'Hareket küçük; ağırlığı azalt.', 2,
      [['bb', 78], ['ez', 76]]),

    m('chin-up-biceps', 'Chin-up', 'Biceps',
      'Biceps için en yüksek verimli bileşik hareket.',
      ['Barı avuç içleri sana bakacak tut.', 'Göğsünü bara çek.', 'Yavaş in.'],
      'Sallanmadan, kontrollü in.', 3,
      [['bw', 90], ['mc', 80, 'Yardımlı chin-up makinesi']]),

    m('rope-curl', 'Rope curl', 'Biceps',
      'Kablo ile sabit gerginlik; zirve kasılması güçlü.',
      ['Halatı tut, dirsek sabit.', 'Yukarı bük, uçları aç.', 'Kontrollü indir.'],
      'Omuz öne kaçmasın.', 2,
      [['cb', 82], ['mc', 74, 'Rope curl makinesi']]),

    m('21s', '21s', 'Biceps',
      'Yarım + tam tekrar kombinasyonu; pump etkisi yüksek.',
      ['7 alt yarım, 7 üst yarım, 7 tam tekrar.', 'Ağırlığı hafif tut.', 'Set arası 60 sn dinlen.'],
      'Son haftalarda kullan; her antrenmanda değil.', 2,
      [['ez', 80], ['bb', 78]]),

    /* ================================ TRICEPS =========================== */
    m('pushdown', 'Pushdown', 'Triceps',
      'Triceps için en yaygın izolasyon; dirsek dostu.',
      ['Dirsekleri gövdeye sabitle.', 'Aşağı it, kolları düzleştir.', 'Kontrollü bırak.'],
      'Omuzları sabit tut, gövdeyi sallama.', 1,
      [['cb', 88, 'Kablo pushdown'], ['mc', 80, 'Pushdown makinesi'], ['bd', 70]]),

    m('skull-crusher', 'Skull crusher', 'Triceps',
      'Uzun başı yoğun çalıştırır; triceps hacmi için güçlü.',
      ['Sırtüstü yat, barı alna indir.', 'Dirsekler sabit.', 'İterek yukarı çık.'],
      'Dirsekler dışa açılmasın.', 2,
      [['ez', 88], ['bb', 84], ['db', 82], ['cb', 80]]),

    m('overhead-extension', 'Overhead extension', 'Triceps',
      'Uzun başı gergin tutar; kol kalınlığına katkı.',
      ['Ağırlığı baş üstünde tut.', 'Dirsekleri kır, ense arkasına indir.', 'Yukarı uzat.'],
      'Dirsekler içe kapanmasın.', 2,
      [['db', 86], ['cb', 84, 'Kablo overhead extension'], ['ez', 82], ['bd', 70]]),

    m('close-grip-bench', 'Close grip bench', 'Triceps',
      'Ağır yükle triceps çalışmanın en verimli yolu.',
      ['Elleri omuz genişliğinde tut.', 'Barı göğse indir.', 'İterek yukarı çık.'],
      'Dirsekleri gövdeye yakın tut.', 3,
      [['bb', 86], ['sm', 80], ['ez', 84]]),

    m('triceps-dip', 'Triceps dip', 'Triceps',
      'Vücut ağırlığıyla yüksek verimli triceps hareketi.',
      ['Barlara çık, gövde dik.', 'Dirsekleri kır, in.', 'İterek yukarı çık.'],
      'Omuzları öne çıkarma.', 2,
      [['bw', 88], ['mc', 80, 'Triceps dip makinesi'], ['bd', 66]]),

    m('kickback', 'Kickback', 'Triceps',
      'İzole hareket; kasılmayı hissetmek için iyi.',
      ['Gövdeyi öne eğ, dirseği kaldır.', 'Kolu geriye uzat.', 'Kontrollü geri getir.'],
      'Dirsek sabit kalsın.', 1,
      [['db', 74], ['cb', 78], ['bd', 64]]),

    m('diamond-pushup', 'Diamond push-up', 'Triceps',
      'Eller kalp şeklinde; tricepse yük bindirir.',
      ['Elleri birleştirip elmas yap.', 'Göğsü indir.', 'İterek çık.'],
      'Bilekler zorlanırsa yumruk kullan.', 2,
      [['bw', 84], ['bd', 66]]),

    m('bench-dip', 'Bench dip', 'Triceps',
      'Ekipmansız triceps; evde en pratik seçenek.',
      ['Elleri sandalyeye koy.', 'Dirsekleri kır, in.', 'İterek çık.'],
      'Omuzları aşağıda tut.', 1,
      [['bw', 76], ['bd', 60]]),

    m('rope-overhead', 'Rope overhead extension', 'Triceps',
      'Kablo ile sürekli gerginlik; uzun baş için ideal.',
      ['Halatı baş üstünde tut.', 'Dirsekleri kır.', 'İleri-yukarı uzat.'],
      'Gövdeyi öne yatırma.', 2,
      [['cb', 84], ['mc', 78, 'Overhead makinesi']]),

    /* ================================ ÖN KOL ============================ */
    m('wrist-curl', 'Wrist curl', 'Ön kol',
      'Ön kol fleksörlerini kalınlaştırır; kavramayı güçlendirir.',
      ['Ön kolu uyluğa yasla.', 'Bileği yukarı bük.', 'Yavaş indir.'],
      'Küçük ağırlık, tam hareket.', 1,
      [['bb', 76], ['db', 78], ['ez', 76], ['cb', 72]]),

    m('reverse-wrist-curl', 'Reverse wrist curl', 'Ön kol',
      'Ön kol ekstansörleri; dengeli kol gelişimi.',
      ['Avuç içleri aşağı bakacak tut.', 'Bileği yukarı kaldır.', 'Yavaş indir.'],
      'Ağırlığı çok artırma.', 1,
      [['bb', 74], ['db', 76], ['cb', 70]]),

    m('farmer-carry', 'Farmer carry', 'Ön kol',
      'Kavrama ve core; tüm vücuda yük bindirir.',
      ['İki ağırlığı al, omuzlar geride.', 'Dik yürü.', 'Süre boyunca nefes al.'],
      'Duruşunu bozmadan yürü.', 2,
      [['db', 86], ['kb', 84], ['bd', 68]]),

    m('dead-hang', 'Dead hang', 'Ön kol',
      'Kavrama dayanıklılığı ve omuz sağlığı.',
      ['Barı tut, ayakları kaldır.', 'Omuzları hafif aşağı çek.', 'Sallanmadan dur.'],
      'Süreyi kademeli artır.', 1,
      [['bw', 78], ['bd', 62]], { type: 'hold' }),

    /* ================================ KARIN ============================= */
    m('crunch', 'Crunch', 'Karın',
      'Üst karın için temel hareket.',
      ['Sırtüstü yat, dizler bükülü.', 'Karınla kalk.', 'Kontrollü in.'],
      'Boynu çekme; göğüste eller.', 1,
      [['bw', 80], ['mc', 78, 'Crunch makinesi'], ['cb', 76, 'Kablo crunch'], ['bd', 66]]),
    m('cable-crunch', 'Cable crunch', 'Karın',
      'Kabloyla ağırlıklandırılmış karın çalışması.',
      ['Halatı baş üstünde tut.', 'Karınla öne bükül.', 'Kontrollü dön.'],
      'Kalçayı sabitle.', 2,
      [['cb', 88], ['mc', 80, 'Ağırlıklı crunch makinesi'], ['bd', 68]]),

    m('leg-raise', 'Leg raise', 'Karın',
      'Alt karın için en verimli izolasyon.',
      ['Sırtüstü yat, elleri kalçada.', 'Bacakları kaldır.', 'Yavaş indir.'],
      'Bel yere yapışık kalsın.', 2,
      [['bw', 84], ['mc', 78, 'Leg raise makinesi'], ['bd', 62]]),

    m('hanging-leg-raise', 'Hanging leg raise', 'Karın',
      'Alt karın için en zorlu ve verimli seçenek.',
      ['Bara asıl.', 'Bacakları kalça hizasına kaldır.', 'Kontrollü indir.'],
      'Sallanmayı durdur; önce dizleri bük.', 3,
      [['bw', 90], ['bd', 64]]),

    m('plank', 'Plank', 'Karın',
      'Tüm core’u statik çalıştırır; bel sağlığı için temel.',
      ['Dirsekler omuz altında.', 'Gövde düz.', 'Süre boyunca nefes al.'],
      'Kalça düşmesin.', 1,
      [['bw', 84], ['bd', 70]], { type: 'hold' }),

    m('side-plank', 'Side plank', 'Karın',
      'Yan karın kasları ve denge.',
      ['Yan yat, dirsek omuz altında.', 'Kalçayı kaldır.', 'Süre sonunda taraf değiştir.'],
      'Kalça geriye kaçmasın.', 2,
      [['bw', 80], ['bd', 66]], { type: 'hold' }),

    m('russian-twist', 'Russian twist', 'Karın',
      'Dönüşlü hareket; oblikleri çalıştırır.',
      ['Otur, gövde hafif geri.', 'Sağa-sola dön.', 'Ayaklar yerde veya havada.'],
      'Sadece gövde dönsün.', 2,
      [['bw', 76], ['kb', 80], ['db', 78], ['bd', 66]]),

    m('ab-wheel', 'Ab wheel', 'Karın',
      'Karın için en yüksek verimli ekipmanlardan.',
      ['Tekerleği tut, diz üstü.', 'İleri sürün.', 'Karınla geri çek.'],
      'Bel çöküyorsa mesafeyi kısalt.', 3,
      [['bw', 88], ['mc', 76, 'Ab wheel makinesi']]),

    m('woodchop', 'Woodchop', 'Karın',
      'Çapraz zincir; oblik ve kalça koordinasyonu.',
      ['Kabloyu yukarıdan yana tut.', 'Gövdeyi çapraz bük.', 'Kontrollü dön.'],
      'Kalçadan dön, sadece kollar değil.', 2,
      [['cb', 82], ['mc', 76, 'Rotary torso makinesi'], ['bd', 68]]),

    m('pallof-press', 'Pallof press', 'Karın',
      'Anti-rotasyon; bel için en güvenli core hareketi.',
      ['Kabloyu göğüs hizasında tut.', 'İleri it, dönmeye diren.', 'Geri çek.'],
      'Gövdeyi sabit tut.', 2,
      [['cb', 84], ['bd', 72]]),

    m('dead-bug', 'Dead bug', 'Karın',
      'Bel dostu core kontrolü.',
      ['Sırtüstü yat, kollar yukarı.', 'Karşıt kol-bacak uzat.', 'Merkeze dön.'],
      'Bel yere yapışık kalsın.', 1,
      [['bw', 72], ['bd', 60]]),

    m('mountain-climber', 'Mountain climber', 'Karın',
      'Core + nabız; yağ yakımına da katkı.',
      ['Plank pozisyonunda dur.', 'Dizleri sırayla çek.', 'Tempoyu koru.'],
      'Kalçayı zıplatma.', 2,
      [['bw', 74]]),

    m('reverse-crunch', 'Reverse crunch', 'Karın',
      'Alt karın; kalça kaldırma ile çalışır.',
      ['Sırtüstü yat, bacaklar yukarı.', 'Kalçayı kaldır.', 'Kontrollü indir.'],
      'Momentum kullanma.', 1,
      [['bw', 78], ['mc', 74, 'Reverse crunch makinesi']]),

    m('hollow-hold', 'Hollow hold', 'Karın',
      'Tüm karın zincirini statik zorlar.',
      ['Sırtüstü yat, bel yapışık.', 'Kol ve bacakları kaldır.', 'Süre boyunca tut.'],
      'Bel kalkarsa zorluğu azalt.', 3,
      [['bw', 80]], { type: 'hold' }),

    m('vacuum', 'Vacuum', 'Karın',
      'Derin karın kaslarını çalıştırır; duruş için.',
      ['Nefes ver, karnını içeri çek.', '10 saniye tut.', 'Bırak, tekrar et.'],
      'Aç karnına yapmak daha kolay.', 1,
      [['bw', 62]], { type: 'hold' }),

    m('machine-crunch', 'Machine crunch', 'Karın',
      'Ağırlıklandırılabilir karın hareketi.',
      ['Makineye yerleş.', 'Karınla bük.', 'Kontrollü dön.'],
      'Kollarıyla çekme, karınla çalış.', 1,
      [['mc', 76], ['bd', 62]]),

    /* ================================ KALÇA ============================= */
    m('hip-thrust', 'Hip thrust', 'Kalça',
      'Kalça için en verimli hareket; gluteus maximus’u hedefler.',
      ['Sırtını koltuğa yasla.', 'Kalçayı yukarı it.', 'Tepede sık, yavaş in.'],
      'Kaburgaları açma; çene içeride.', 2,
      [['bb', 92], ['db', 88], ['mc', 84, 'Hip thrust makinesi'], ['sm', 84], ['bd', 70]]),

    m('glute-bridge', 'Glute bridge', 'Kalça',
      'Evde kalça çalışması; beli rahatlatır.',
      ['Sırtüstü yat, dizler bükülü.', 'Kalçayı kaldır.', 'Tepeye gelince sık.'],
      'Bel çukurunu bozma.', 1,
      [['bw', 78], ['db', 82], ['bd', 72], ['mc', 74, 'Bridge makinesi']]),

    m('romanian-deadlift', 'Romanian deadlift', 'Kalça',
      'Hamstring ve kalçayı birlikte gerer; arka zincir kralı.',
      ['Dizler hafif bükülü, sırt düz.', 'Kalçayı geriye vererek eğil.', 'Kalçayı sıkarak doğrul.'],
      'Belden değil kalçadan eğil.', 2,
      [['bb', 94], ['db', 90], ['kb', 84], ['sm', 86], ['bd', 68]]),

    m('bulgarian-split', 'Bulgarian split squat', 'Kalça',
      'Tek bacak yüklenmesi; kalça ve bacak için çok verimli.',
      ['Arka ayağı sehpaya koy.', 'Ön dizi kırıp in.', 'Ön bacakla it.'],
      'Denge için başta duvara yakın çalış.', 3,
      [['db', 88], ['bw', 84], ['sm', 82], ['bb', 86]]),

    m('kickback-kalca', 'Cable kickback', 'Kalça',
      'Kalçayı izole eder; kalça üst kısmını sıkıştırır.',
      ['Kabloyu ayağına tak.', 'Bacağı geriye it.', 'Kontrollü dön.'],
      'Bel çukurlaşmasın.', 1,
      [['cb', 82], ['bd', 74], ['bw', 70], ['mc', 78, 'Kickback makinesi']]),

    m('clamshell', 'Clamshell', 'Kalça',
      'Yan kalça (gluteus medius) için temel hareket.',
      ['Yan yat, dizler bükülü, band tak.', 'Üst dizi aç.', 'Yavaş kapat.'],
      'Kalça dönmesin.', 1,
      [['bd', 78], ['mc', 72, 'Abduction makinesi']]),

    m('hip-abduction', 'Hip abduction', 'Kalça',
      'Yan kalçayı makinede izole eder.',
      ['Makineye otur.', 'Bacakları yanlara aç.', 'Kontrollü kapat.'],
      'Ağırlığı abartma.', 1,
      [['mc', 82], ['bd', 70]]),

    m('sumo-deadlift', 'Sumo deadlift', 'Kalça',
      'Geniş duruş; kalça ve iç bacak ağırlıklı.',
      ['Ayaklar geniş, parmaklar dışa.', 'Barı tut, sırt düz.', 'Kalça ve bacakla kaldır.'],
      'Dizler dışa açık kalsın.', 3,
      [['bb', 88], ['kb', 84], ['db', 82], ['sm', 84]]),

    m('step-up', 'Step-up', 'Kalça',
      'Tek bacak kuvveti ve kalça kontrolü.',
      ['Basamağa tam bas.', 'Yukarı çık.', 'Kontrollü in.'],
      'Sıçrayarak çıkma.', 1,
      [['db', 84], ['bw', 78], ['bb', 82]]),

    m('glute-ham-raise', 'Glute ham raise', 'Kalça',
      'Arka zinciri ağırlıksız zorlar.',
      ['Makineye dizlerini yerleştir.', 'Gövdeyi indir.', 'Hamstring ile doğrul.'],
      'İlk denemede yardım al.', 3,
      [['mc', 82], ['bw', 76]]),

    m('cable-pull-through', 'Cable pull through', 'Kalça',
      'Kalçayı güvenle yükler; bel dostu.',
      ['Kabloyu bacak arasından tut.', 'Kalçayı öne it.', 'Kontrollü geri gel.'],
      'Kolları bükme.', 2,
      [['cb', 86], ['bd', 70]]),

    m('frog-pump', 'Frog pump', 'Kalça',
      'Kalçayı hızlı ve izole pump için.',
      ['Topukları birleştir, dizler açık.', 'Kalçayı kaldır.', 'Kısa tekrarlarla çalış.'],
      'Bel boşluğunu koru.', 1,
      [['bw', 74], ['bd', 66]]),

    /* ================================ BACAK ============================= */
    m('squat', 'Squat', 'Bacak',
      'Bacak gelişiminin temeli; tüm vücudu çalıştırır.',
      ['Ayaklar omuz genişliğinde.', 'Kalçayı geriye vererek çök.', 'Topuklardan it.'],
      'Dizler ayak uçlarını aşmasın, sırt düz.', 2,
      [['bb', 96], ['db', 88], ['sm', 84], ['mc', 80, 'Squat makinesi'], ['kb', 82], ['bw', 76], ['bd', 64]]),

    m('front-squat', 'Front squat', 'Bacak',
      'Ön bacak (quadriceps) ağırlıklı; gövde dik.',
      ['Barı omuz önünde tut.', 'Dik çök.', 'Topuklardan kalk.'],
      'Dirsekler yukarıda kalsın.', 3,
      [['bb', 90], ['kb', 82], ['sm', 84]]),

    m('leg-press', 'Leg press', 'Bacak',
      'Bacak için en güvenli ağır yük hareketi.',
      ['Ayakları platforma koy.', 'Dizleri kır, in.', 'İterek çık.'],
      'Dizleri tam kilitleme.', 1,
      [['mc', 90], ['bd', 66]]),

    m('hack-squat', 'Hack squat', 'Bacak',
      'Makinede squat; quadriceps’i yoğun çalıştırır.',
      ['Sırtı pede yasla.', 'Çök.', 'İterek kalk.'],
      'Topuklar platformdan ayrılmasın.', 2,
      [['mc', 88], ['sm', 82]]),

    m('lunge', 'Lunge', 'Bacak',
      'Tek bacak kuvveti ve denge.',
      ['Bir adım öne çık.', 'Arka dizi indir.', 'Ön bacakla dön.'],
      'Gövde dik kalsın.', 1,
      [['db', 84], ['bb', 86], ['bw', 76], ['kb', 80], ['sm', 78]]),

    m('leg-extension', 'Leg extension', 'Bacak',
      'Quadriceps izolasyonu; diz çevresini güçlendirir.',
      ['Makineye otur.', 'Bacakları uzat.', 'Kontrollü indir.'],
      'Ağırlığı abartma; diz hassas.', 1,
      [['mc', 84], ['bd', 70]]),

    m('leg-curl', 'Leg curl', 'Bacak',
      'Hamstring izolasyonu; arka bacak gelişimi.',
      ['Makineye yat.', 'Topukları kalçaya çek.', 'Kontrollü bırak.'],
      'Kalçayı kaldırma.', 1,
      [['mc', 86], ['db', 78], ['bd', 72]]),

    m('good-morning', 'Good morning', 'Bacak',
      'Arka zincir ve bel stabilizasyonu.',
      ['Barı omuzda tut.', 'Kalçadan eğil.', 'Doğrul.'],
      'Ağırlığı düşük tut.', 3,
      [['bb', 76], ['sm', 72], ['bd', 62]]),

    m('stiff-leg-deadlift', 'Stiff leg deadlift', 'Bacak',
      'Hamstringi maksimum gerer.',
      ['Dizler hafif bükülü.', 'Kalçadan eğil.', 'Kalçayı sıkarak kalk.'],
      'Sırt düz kalsın.', 2,
      [['bb', 86], ['db', 84], ['kb', 80]]),

    m('standing-calf', 'Standing calf raise', 'Bacak',
      'Baldırın gastroknemius kısmını hedefler.',
      ['Parmak ucuna yüksel.', 'Tepeye gelince bekle.', 'Yavaş in.'],
      'Tam açıklıkta çalış.', 1,
      [['bb', 82], ['db', 82], ['mc', 82, 'Calf raise makinesi'], ['bw', 74], ['sm', 78]]),

    m('seated-calf', 'Seated calf raise', 'Bacak',
      'Baldırın soleus kısmını hedefler.',
      ['Makineye otur.', 'Topukları kaldır.', 'Yavaş indir.'],
      'Dizde sürekli bükülü kal.', 1,
      [['mc', 80], ['db', 74], ['bd', 66]]),

    m('box-jump', 'Box jump', 'Bacak',
      'Patlayıcı güç; kalça ve bacak koordinasyonu.',
      ['Kutuya doğru çök.', 'Patlayıcı zıpla.', 'Yumuşak in.'],
      'Kutuyu yükselterek ilerle.', 3,
      [['bw', 80]]),

    m('goblet-squat', 'Goblet squat', 'Bacak',
      'Kettlebell ile squat; formu öğretir.',
      ['Ağırlığı göğüste tut.', 'Çök.', 'İterek kalk.'],
      'Dirsekler içeride kalsın.', 1,
      [['kb', 86], ['db', 84], ['bd', 68]]),

    m('wall-sit', 'Wall sit', 'Bacak',
      'Statik bacak dayanıklılığı.',
      ['Sırtı duvara yasla.', 'Diz 90° çök.', 'Süre boyunca tut.'],
      'Diz 90°’yi geçmesin.', 1,
      [['bw', 70]], { type: 'hold' }),

    m('nordic-curl', 'Nordic curl', 'Bacak',
      'Hamstring için en zorlu vücut ağırlığı hareketi.',
      ['Diz üstü çök, ayaklar sabit.', 'Gövdeyi yavaş indir.', 'Hamstring ile çek.'],
      'İlk setlerde yardım al.', 3,
      [['bw', 84], ['bd', 62]]),

    m('sissy-squat', 'Sissy squat', 'Bacak',
      'Quadriceps’i izole eder; diz açısını zorlar.',
      ['Diz üstü dur, gövdeyi geri yatır.', 'Dizleri bük.', 'Öne doğrul.'],
      'Diz hassasiviyeti varsa atla.', 3,
      [['bw', 72]]),

    m('reverse-lunge', 'Reverse lunge', 'Bacak',
      'Dize daha dost tek bacak hareketi.',
      ['Geri adım at.', 'Dizleri kır.', 'Ön bacakla dön.'],
      'Adımı yeterince uzun al.', 1,
      [['db', 84], ['bw', 76], ['bb', 84]]),

    /* ================================ KARDİYO =========================== */
    m('treadmill-walk', 'Treadmill walk', 'Kardiyo',
      'Düşük etkili, sürdürülebilir kardiyo.',
      ['Eğimi 5-8° yap.', 'Konuşabileceğin tempoda yürü.', '30-45 dk devam et.'],
      'Kollara tutunma; doğal yürü.', 1,
      [['mc', 72]], { type: 'cardio', met: 4.3, min: 35 }),

    m('treadmill-run', 'Treadmill run', 'Kardiyo',
      'Kalp-damar dayanıklılığı; yüksek kalori.',
      ['5 dk ısın.', 'Orta tempoda koş.', '5 dk soğuma yap.'],
      'Temponu konuşabilecek seviyede tut.', 2,
      [['mc', 84]], { type: 'cardio', met: 9.8, min: 25 }),

    m('cycle', 'Cycle', 'Kardiyo',
      'Diz dostu kardiyo; interval için ideal.',
      ['Seleyi ayarla.', 'Dengeli tempo.', 'Son 5 dk hızlan.'],
      'Diz tam açılmasın.', 1,
      [['mc', 82]], { type: 'cardio', met: 7.5, min: 30 }),

    m('elliptical', 'Elliptical', 'Kardiyo',
      'Eklem yükü düşük, tüm vücut kardiyo.',
      ['Kolları da kullan.', 'Sabit tempo.', 'Süreyi kademeli artır.'],
      'Dik dur, eğilme.', 1,
      [['mc', 72]], { type: 'cardio', met: 6.5, min: 30 }),

    m('rower', 'Rower', 'Kardiyo',
      'Kürek makinesi; sırt + kardiyo birlikte.',
      ['Bacakla it, sonra kolla çek.', 'Geri dönüşte sırayı tersine çevir.', 'Tempoyu koru.'],
      'Sırtı yuvarlama.', 2,
      [['mc', 82]], { type: 'cardio', met: 8.5, min: 20 }),

    m('stair-climber', 'Stair climber', 'Kardiyo',
      'Merdiven makinesi; bacak + kardiyo.',
      ['Dik dur.', 'Adımları tam bas.', 'Tempoyu sabit tut.'],
      'Korkuluğa yüklenme.', 2,
      [['mc', 86]], { type: 'cardio', met: 9, min: 20 }),

    m('jump-rope', 'Jump rope', 'Kardiyo',
      'Kısa sürede yüksek kalori; koordinasyon.',
      ['Bilekten çevir.', 'Küçük zıpla.', '30 sn atla, 30 sn dinlen.'],
      'Yükseğe zıplama.', 2,
      [['bw', 88]], { type: 'cardio', met: 11, min: 10 }),

    m('burpee', 'Burpee', 'Kardiyo',
      'Tüm vücut; yüksek yoğunluklu interval.',
      ['Çök, elleri yere koy.', 'Plank yap.', 'Zıplayarak kalk.'],
      'Yorulunca zıplamayı bırak.', 3,
      [['bw', 86]], { type: 'cardio', met: 8, min: 10 }),

    m('shadow-box', 'Shadow box', 'Kardiyo',
      'Evde yumruk kombinasyonları; omuz + kardiyo.',
      ['Duruş al.', 'Kombinasyon at.', '3 dk raunt, 1 dk dinlen.'],
      'Bileği düz tut.', 2,
      [['bw', 74]], { type: 'cardio', met: 7, min: 20 }),

    m('outdoor-run', 'Outdoor run', 'Kardiyo',
      'Açık havada koşu; tempolu dayanıklılık.',
      ['Yavaş başla.', 'Nefes ritmini koru.', 'Son 5 dk yürüyerek bitir.'],
      'Asfaltta kısa adım at.', 2,
      [['bw', 86]], { type: 'cardio', met: 10, min: 30 }),

    m('incline-walk', 'Incline walk', 'Kardiyo',
      'Eğimli yürüyüş; kalça ve kardiyo.',
      ['Eğimi 10-12° yap.', 'Dik yürü.', '30 dk devam et.'],
      'Kollara yüklenme.', 2,
      [['mc', 78]], { type: 'cardio', met: 6, min: 30 }),

    m('assault-bike', 'Air bike', 'Kardiyo',
      'Tüm vücut; kısa ve yoğun intervaller için.',
      ['Kolları it-çek.', '20 sn hızlı, 40 sn yavaş.', '6-8 tur yap.'],
      'Formu bozmadan hızlan.', 3,
      [['mc', 88]], { type: 'cardio', met: 10.5, min: 15 }),

    m('high-knees', 'High knees', 'Kardiyo',
      'Yerinde yüksek diz; ısınma ve nabız.',
      ['Dizleri göğse çek.', 'Kolları salla.', '30 sn hızlı, 30 sn yürü.'],
      'Ayak parmak ucuyla bas.', 1,
      [['bw', 68]], { type: 'cardio', met: 8, min: 10 }),

    /* =============================== MOBİLİTE =========================== */
    m('cat-cow', 'Cat-cow', 'Mobilite',
      'Omurga esnekliği; sırt gerginliğini açar.',
      ['Dört ayak pozisyonuna geç.', 'Nefes alırken çukurlaş.', 'Nefes verirken yuvarla.'],
      'Nefesle uyumlu, yavaş yap.', 1,
      [['bw', 66]], { type: 'mobility', met: 2.5, min: 5 }),

    m('child-pose', 'Child pose', 'Mobilite',
      'Bel ve omuz gevşemesi.',
      ['Diz üstü otur.', 'Kolları öne uzat.', 'Derin nefes al.'],
      'Kalça topuklara yaklaşsın.', 1,
      [['bw', 64]], { type: 'mobility', met: 2, min: 4 }),

    m('hip-flexor-stretch', 'Hip flexor stretch', 'Mobilite',
      'Oturma kaynaklı kalça gerginliğini açar.',
      ['Bir diz yerde.', 'Kalçayı öne it.', '30 sn bekle.'],
      'Bel çukurlaşmasın.', 1,
      [['bw', 68]], { type: 'mobility', met: 2.5, min: 5 }),

    m('hamstring-stretch', 'Hamstring stretch', 'Mobilite',
      'Arka bacak esnekliği; bel yükünü azaltır.',
      ['Bacağı uzat, sırt düz.', 'Kalçadan eğil.', '30 sn bekle.'],
      'Zıplamadan derinleş.', 1,
      [['bw', 66]], { type: 'mobility', met: 2.5, min: 5 }),

    m('thoracic-rotation', 'Thoracic rotation', 'Mobilite',
      'Göğüs omurgası rotasyonu; omuz sağlığı.',
      ['Dört ayak pozisyonunda.', 'Bir eli enseye koy.', 'Gövdeyi döndür.'],
      'Kalça sabit kalsın.', 1,
      [['bw', 68]], { type: 'mobility', met: 2.5, min: 4 }),

    m('ankle-mobility', 'Ankle mobility', 'Mobilite',
      'Ayak bileği hareket açıklığı; squat derinliği.',
      ['Diz duvara yaklaş.', 'Topuk yerde kalsın.', '10 tekrar yap.'],
      'Topuğu kaldırma.', 1,
      [['bw', 66]], { type: 'mobility', met: 2.5, min: 4 }),

    /* ------------------------- ek varyasyonlar --------------------------- */
    m('pendlay-row', 'Pendlay row', 'Sırt',
      'Her tekrarda yerden başlayan row; patlayıcı sırt gücü.',
      ['Barı yerde tut, gövde paralel.', 'Patlayıcı şekilde göğse çek.', 'Her tekrarda yere bırak.'],
      'Sırtı yuvarlamadan çalış.', 3,
      [['bb', 88], ['sm', 80]]),

    m('snatch-grip-row', 'Snatch grip row', 'Sırt',
      'Geniş tutuş; üst sırt ve trapez yüklenir.',
      ['Barı geniş tut.', 'Göğse doğru çek.', 'Kontrollü bırak.'],
      'Tutuş genişledikçe ağırlığı azalt.', 3,
      [['bb', 82]]),

    m('push-press', 'Push press', 'Omuz',
      'Bacak itişiyle ağır omuz presi; güç gelişimi yüksek.',
      ['Barı omuzda tut, hafif çök.', 'Bacakla it, kolları uzat.', 'Kontrollü indir.'],
      'İtişi bacaktan al, belden değil.', 3,
      [['bb', 84], ['kb', 82], ['db', 80]]),

    m('bayesian-curl', 'Bayesian curl', 'Biceps',
      'Arkadan gelen kablo; biceps uzun başını maksimum gerer.',
      ['Kabloyu arkadan tut.', 'Kol öne doğru bük.', 'Yavaş indir.'],
      'Gövdeyi öne yatırma.', 2,
      [['cb', 84], ['bd', 70]]),

    m('tate-press', 'Tate press', 'Triceps',
      'Dirsekleri içe çevirerek tricepsi izole eder.',
      ['Sırtüstü yat, dambılları göğüste tut.', 'Dirsekleri içe kır.', 'Yukarı uzat.'],
      'Hafif ağırlıkla, dirsek sabit.', 2,
      [['db', 82], ['ez', 78]]),

    m('toe-touch', 'Toe touch', 'Karın',
      'Üst karın için kısa ve yoğun hareket.',
      ['Sırtüstü yat, bacaklar dik.', 'Ellerle ayaklara uzan.', 'Kontrollü in.'],
      'Boynu zorlamadan uzan.', 1,
      [['bw', 70]]),

    m('stir-the-pot', 'Stir the pot', 'Karın',
      'Plank üzerinde daire çizme; core stabilizasyonu.',
      ['Dirsekler top üzerinde plank yap.', 'Daireler çiz.', 'Yön değiştir.'],
      'Kalça sabit kalsın.', 2,
      [['bw', 76]], { type: 'hold' }),

    m('single-leg-hip-thrust', 'Single leg hip thrust', 'Kalça',
      'Tek bacak; kalça dengesizliğini kapatır.',
      ['Sırtı koltuğa yasla, tek bacak yerde.', 'Kalçayı kaldır.', 'Kontrollü indir.'],
      'Kalçayı döndürme.', 3,
      [['db', 84], ['bw', 78]], { uni: 0 }),

    m('curtsy-lunge', 'Curtsy lunge', 'Bacak',
      'Çapraz adım; yan kalça ve iç bacak.',
      ['Bir bacakla çapraz geriye adım at.', 'Çök.', 'Ön bacakla dön.'],
      'Dizleri içe kapatma.', 2,
      [['db', 80], ['bd', 66]]),

    m('donkey-calf', 'Donkey calf raise', 'Bacak',
      'Baldırı farklı açıdan yükler.',
      ['Gövdeyi öne eğ, destek al.', 'Parmak ucuna yüksel.', 'Yavaş in.'],
      'Hareketin tamamında geril.', 2,
      [['mc', 76], ['bd', 66]]),

    m('sled-push', 'Sled push', 'Kardiyo',
      'Kızak itme; bacak + kondisyon, eklem dostu.',
      ['Kızağı tut, gövdeyi öne yatır.', 'Adımlayarak it.', '20 m tekrar et.'],
      'Sırtı düz tut.', 3,
      [['mc', 84]], { type: 'cardio', met: 9, min: 15 }),

    m('battle-rope', 'Battle rope', 'Kardiyo',
      'Halat dalgası; omuz dayanıklılığı ve nabız.',
      ['Halatları tut, dizler bükülü.', 'Dalga oluştur.', '20 sn hızlı, 40 sn dinlen.'],
      'Gövdeyi sabit tut.', 2,
      [['mc', 80]], { type: 'cardio', met: 8, min: 12 }),

    m('pigeon-stretch', 'Pigeon stretch', 'Mobilite',
      'Kalça dış rotasyonu ve piriformis esnetme.',
      ['Ön bacağı çapraz yere koy.', 'Gövdeyi öne yatır.', '30 sn bekle.'],
      'Dizde rahatsızlık varsa altına destek koy.', 1,
      [['bw', 66]], { type: 'mobility', met: 2, min: 5 }),

    m('hip-90-90', '90-90 hip switch', 'Mobilite',
      'Kalça iç-dış rotasyonu; oturma gerginliğini çözer.',
      ['90-90 otur.', 'Dizleri diğer tarafa devir.', 'Yavaş tekrarla.'],
      'Sırtı dik tut.', 1,
      [['bw', 66]], { type: 'mobility', met: 2.5, min: 4 }),

    m('shoulder-dislocate', 'Shoulder dislocate', 'Mobilite',
      'Omuz çevresi hareket açıklığı; ısınma için ideal.',
      ['Bandı geniş tut.', 'Baş üstünden arkaya geçir.', 'Kontrollü geri getir.'],
      'Bandı daraltmayı acele etme.', 2,
      [['bd', 64], ['bw', 60]], { type: 'mobility', met: 2.5, min: 4 })
  ];

  /* ----------------------- katalogu üret (varyantlar) --------------------- */
  const catalog = [];

  const push = (mv, eq, score, customName, extraTag) => {
    catalog.push({
      id: `${mv.id}-${eq}`,
      moveId: mv.id,
      name: customName || nameFor(eq, mv.n),
      region: mv.r,
      equip: EQ[eq].label,
      level: mv.l,
      type: mv.type || 'strength',
      met: mv.met || (mv.type === 'hold' ? 3 : 6),
      reps: mv.reps || '8-12',
      minutes: mv.min || 10,
      emoji: REGION_EMOJI[mv.r] || '💪',
      desc: mv.d,
      steps: mv.s,
      tip: mv.tip,
      score: Math.round(score),
      why: `${EQ[eq].note} ${verdict(score)}`
    });
  };

  for (const mv of MOVES) {
    const used = new Set();
    for (const v of mv.v) {
      const [eq, score, custom] = v;
      used.add(eq);
      push(mv, eq, score, custom);
    }

    /* tek kol/taraf varyantı: dambıl varsa ve uygunsa */
    if (mv.uni && used.has('db')) {
      const base = mv.v.find(v => v[0] === 'db')[1];
      push(mv, 'dbu', Math.max(55, base - 4), `Tek kol ${mv.n.toLocaleLowerCase('tr-TR')}`);
    }

    /* band varyantı: bar/dambıl/makine varsa ve zaten band yoksa */
    if (mv.band !== 0 && !used.has('bd') && (used.has('bb') || used.has('db') || used.has('mc'))) {
      const best = Math.max(...mv.v.map(v => v[1]));
      push(mv, 'bd', Math.max(55, best - 26));
    }
  }

  /* --------------------- bölge içi sıralama (verim) ---------------------- */
  const byRegion = {};
  for (const ex of catalog) {
    (byRegion[ex.region] = byRegion[ex.region] || []).push(ex);
  }
  for (const list of Object.values(byRegion)) {
    list.sort((a, b) => b.score - a.score);
    list.forEach((ex, i) => {
      ex.rank = i + 1;
      ex.regionCount = list.length;
    });
  }

  catalog.sort((a, b) => b.score - a.score);

  window.SPOR_EQUIPMENT = EQ;
  window.SPOR_CATALOG = catalog;
})();
