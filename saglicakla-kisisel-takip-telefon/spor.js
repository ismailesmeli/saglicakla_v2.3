/* ==========================================================================
   SağlıcakLA — Spor modülü
   • 60+ hareketlik katalog: bölge · ekipman · seviye · tür + arama filtreleri
   • Her hareket kartı: açıklama, seviye noktaları, bölge/ekipman
   • Detay + kayıt formu aynı pencerede (nasıl yapılır + ipucu)
   • Haftalık "genel verim" yüzdesi (gün · dakika · set · seri)
   • Kayıtlar SK (ortak/core.js) üzerinden gün nesnesine yazılır
   ========================================================================== */
(() => {
  'use strict';

  const { state, today, fmt, num, clamp, esc, uid, dayLabel, weekdayKey, WEEKDAYS, dayOf, saveState, applyTheme, toast, trLower } = SK;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  /* ============================== KATALOG ================================= */
  /* Veri spor-katalog.js içinde: 420 hareket, verim puanı (0-100) ve
     bölge içi sıralama ile birlikte gelir. */
  const CATALOG = window.SPOR_CATALOG || [];
  const REGIONS = ['Tümü', 'Göğüs', 'Sırt', 'Omuz', 'Biceps', 'Triceps', 'Ön kol', 'Karın', 'Kalça', 'Bacak', 'Kardiyo', 'Mobilite'];
  const LEVELS = { 1: 'Başlangıç', 2: 'Orta', 3: 'İleri' };
  const LEVEL_DOTS = { 1: '●○○', 2: '●●○', 3: '●●●' };
  const TYPES = { strength: 'Kuvvet', hold: 'Süre / core', cardio: 'Kardiyo', mobility: 'Mobilite' };
  const GOALS = { days: 5, minutes: 150, sets: 60, streak: 3 };
  const RING_C = 2 * Math.PI * 55;               // verim halkası (r = 55)

  /* ================================ DURUM ================================= */
  let activeDate = today;
  let current = null;
  let page = 1;                    // katalogda gösterilen sayfa (48'lik)
  let sortBy = 'score';            // score | name | level
  const PAGE = 48;
  const filter = { region: 'Tümü', level: 0, equip: '', type: '', q: '' };

  const day = () => dayOf(activeDate);
  const workouts = () => day().workouts;
  const findEx = id => CATALOG.find(ex => ex.id === id);

  function sortList(list) {
    const copy = list.slice();
    if (sortBy === 'name') return copy.sort((a, b) => a.name.localeCompare(b.name, 'tr'));
    if (sortBy === 'level') return copy.sort((a, b) => a.level - b.level || b.score - a.score);
    return copy.sort((a, b) => b.score - a.score);
  }

  /* ================================ RENDER ================================ */
  function render() {
    renderDate();
    renderStats();
    renderVerim();
    renderList();
    renderChart();
    renderCatalog();
    renderProfile();
    applyTheme();
  }

  function renderDate() {
    const isToday = activeDate === today;
    const label = dayLabel(activeDate);
    $('#longDate').textContent = isToday ? `BUGÜN · ${label.toLocaleUpperCase('tr-TR')}` : label.toLocaleUpperCase('tr-TR');
    $('#shortDate').textContent = isToday ? 'Bugün' : SK.parseKey(activeDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
    $('#dateSelector').value = activeDate;
    $('#dateSelector').max = today;
    $('#nextDay').disabled = isToday;
    $('#todayBtn').classList.toggle('is-hidden', isToday);

    const list = workouts();
    $('#greetingText').textContent = isToday
      ? (list.length ? 'Bugün güzel bir iş çıkardın' : 'Bugün ne yapıyoruz?')
      : label.charAt(0).toLocaleUpperCase('tr-TR') + label.slice(1);
  }

  function renderProfile() {
    const initial = (state.name || 'A').slice(0, 1).toLocaleUpperCase('tr-TR');
    $('#profileName').textContent = state.name || 'Merhaba!';
    $$('.avatar, .top-avatar').forEach(el => { el.textContent = initial; });
  }

  function sumOf(list) {
    return list.reduce((acc, w) => ({
      minutes: acc.minutes + num(w.minutes),
      sets: acc.sets + num(w.sets),
      reps: acc.reps + num(w.sets) * num(w.reps),
      kcal: acc.kcal + num(w.kcal)
    }), { minutes: 0, sets: 0, reps: 0, kcal: 0 });
  }

  function renderStats() {
    const s = sumOf(workouts());
    $('#statMinutes').textContent = fmt(s.minutes);
    $('#statSets').textContent = fmt(s.sets);
    $('#statKcal').textContent = fmt(s.kcal);
    $('#statStreak').textContent = fmt(streak());
  }

  function streak() {
    let count = 0;
    const cursor = new Date(`${today}T12:00:00`);
    if (!(state.days[today]?.workouts || []).length) cursor.setDate(cursor.getDate() - 1);
    while (count < 400) {
      const key = SK.localDate(cursor);
      if ((state.days[key]?.workouts || []).length) { count++; cursor.setDate(cursor.getDate() - 1); }
      else break;
    }
    return count;
  }

  /* -------------------------------- verim --------------------------------- */
  function weekRange() {
    const anchor = SK.parseKey(activeDate);
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return SK.localDate(d);
    });
  }

  function weekTotals() {
    let days = 0, minutes = 0, sets = 0, kcal = 0;
    for (const key of weekRange()) {
      const list = key === activeDate ? workouts() : (state.days[key]?.workouts || []);
      if (list.length) days++;
      const s = sumOf(list);
      minutes += s.minutes;
      sets += s.sets;
      kcal += s.kcal;
    }
    return { days, minutes, sets, kcal };
  }

  function renderVerim() {
    const w = weekTotals();
    const streakValue = streak();
    const parts = [
      { label: 'Aktif gün', value: w.days, goal: GOALS.days, unit: 'gün', pct: clamp(w.days / GOALS.days, 0, 1), weight: 0.35 },
      { label: 'Dakika', value: w.minutes, goal: GOALS.minutes, unit: 'dk', pct: clamp(w.minutes / GOALS.minutes, 0, 1), weight: 0.35 },
      { label: 'Set', value: w.sets, goal: GOALS.sets, unit: 'set', pct: clamp(w.sets / GOALS.sets, 0, 1), weight: 0.18 },
      { label: 'Seri', value: streakValue, goal: GOALS.streak, unit: 'gün', pct: clamp(streakValue / GOALS.streak, 0, 1), weight: 0.12 }
    ];

    const score = Math.round(parts.reduce((a, p) => a + p.pct * p.weight, 0) * 100);
    $('#verimPct').textContent = `%${score}`;
    const ring = $('#verimRing');
    if (ring) {
      ring.style.strokeDashoffset = RING_C * (1 - score / 100);
      ring.style.opacity = score > 0 ? '1' : '0';   // %0'da yuvarlak uç nokta görünmesin
    }

    $('#verimMetrics').innerHTML = parts.map(p => `
      <div class="verim-metric">
        <div class="vm-top"><span>${p.label}</span><b>${fmt(p.value)}<small> / ${fmt(p.goal)} ${p.unit}</small></b></div>
        <div class="bar"><span style="width:${Math.round(p.pct * 100)}%"></span></div>
      </div>`).join('');

    const note = $('#verimNote');
    if (score >= 85) note.textContent = 'Harika gidiyorsun — bu ritmi koru.';
    else if (score >= 60) note.textContent = 'İyi gidiyorsun; bir antrenman daha ekleyince hedef tamam.';
    else if (score >= 30) note.textContent = 'Başladın, devamı gelecek. Bugün 15 dakika yeter.';
    else note.textContent = 'Bu hafta kayıt yok. Katalogdan küçük bir hareketle başla.';
  }

  /* --------------------------------- liste -------------------------------- */
  function renderList() {
    const list = workouts().slice().reverse();
    const box = $('#workoutList');

    if (!list.length) {
      box.innerHTML = `<div class="workout-empty"><svg class="ico"><use href="#i-dumbbell"/></svg><b>Henüz antrenman yok</b><span>Aşağıdaki katalogdan bir hareket seçerek başla.</span></div>`;
      return;
    }

    box.innerHTML = list.map(w => {
      const detail = (w.type === 'cardio' || w.type === 'mobility')
        ? [`${fmt(w.minutes)} dk`, w.distance ? `${num(w.distance).toLocaleString('tr-TR')} km` : ''].filter(Boolean).join(' · ')
        : [`${fmt(w.sets)} set × ${fmt(w.reps)} ${w.type === 'hold' ? 'sn' : 'tekrar'}`, w.weight ? `${fmt(w.weight)} kg` : '', `${fmt(w.minutes)} dk`].filter(Boolean).join(' · ');
      const trainingSettings = [w.restSeconds != null ? `${fmt(w.restSeconds)} sn dinlenme` : '', w.tempo ? `tempo ${w.tempo}` : '', w.rir != null ? `RIR ${fmt(w.rir)}` : ''].filter(Boolean).join(' · ');

      return `
        <div class="meal-item">
          <span class="meal-emoji" aria-hidden="true">${esc(w.emoji || '💪')}</span>
          <div class="meal-info">
            <b title="${esc(w.name)}">${esc(w.name)}</b>
            <small>${esc(detail)}${trainingSettings ? ' · ' + esc(trainingSettings) : ''}${w.note ? ' · ' + esc(w.note) : ''}</small>
          </div>
          <span class="meal-cal">${fmt(w.kcal)} kcal</span>
          <div class="meal-tools">
            <button class="row-btn danger" type="button" data-del="${esc(w.id)}" aria-label="${esc(w.name)} kaydını sil"><svg class="ico"><use href="#i-trash"/></svg></button>
          </div>
        </div>`;
    }).join('');
  }

  function renderChart() {
    const points = weekRange().map((key, i) => {
      const list = key === activeDate ? workouts() : (state.days[key]?.workouts || []);
      const value = sumOf(list).minutes;
      return { label: WEEKDAYS[i], value, today: key === today, title: `${dayLabel(key)} · ${fmt(value)} dk` };
    });

    const max = Math.max(90, ...points.map(p => p.value));
    $('#weeklyChart').innerHTML = points.map(p => `
      <div class="chart-day ${p.today ? 'is-today' : ''}" title="${esc(p.title)}">
        <span class="chart-bar ${p.today ? 'today' : ''}" style="height:${clamp(p.value / max * 100, 2, 100)}%"></span>
        <small>${esc(p.label)}</small>
      </div>`).join('');

    const total = points.reduce((a, p) => a + p.value, 0);
    $('#weeklyTotal').textContent = `${fmt(total)} dk`;
    $('#chartWeek').textContent = `Bu hafta · ${points.filter(p => p.value > 0).length} gün`;
  }

  /* -------------------------------- katalog ------------------------------- */
  function matches(ex) {
    if (filter.region !== 'Tümü' && ex.region !== filter.region) return false;
    if (filter.level && ex.level !== Number(filter.level)) return false;
    if (filter.equip && ex.equip !== filter.equip) return false;
    if (filter.type && ex.type !== filter.type) return false;
    if (filter.q) {
      const hay = trLower(`${ex.name} ${ex.region} ${ex.equip} ${ex.desc}`);
      if (!hay.includes(filter.q)) return false;
    }
    return true;
  }

  function renderCatalog() {
    const chips = $('#regionFilters');
    if (chips.dataset.ready !== '1') {
      chips.innerHTML = REGIONS.map(r =>
        `<button type="button" class="filter-chip ${r === 'Tümü' ? 'is-on' : ''}" data-region="${esc(r)}">${esc(r)}</button>`).join('');
      chips.dataset.ready = '1';
    }
    $$('.filter-chip', chips).forEach(chip => chip.classList.toggle('is-on', chip.dataset.region === filter.region));

    const equip = $('#equipFilter');
    if (equip.dataset.ready !== '1') {
      const values = [...new Set(CATALOG.map(ex => ex.equip))].sort((a, b) => a.localeCompare(b, 'tr'));
      equip.innerHTML = '<option value="">Ekipman: tümü</option>' + values.map(v => `<option value="${esc(v)}">${esc(v)}</option>`).join('');
      equip.dataset.ready = '1';
    }

    const list = sortList(CATALOG.filter(matches));
    const shown = list.slice(0, page * PAGE);
    $('#catalogCount').textContent = `${list.length} / ${CATALOG.length} hareket`;

    $('#catalogGrid').innerHTML = shown.map(ex => {
      const tone = ex.score >= 90 ? 'is-best' : ex.score >= 80 ? 'is-good' : ex.score >= 70 ? 'is-mid' : 'is-low';
      const rankBadge = ex.rank <= 3
        ? `<span class="ex-rank"><svg class="ico"><use href="#i-trophy"/></svg> #${ex.rank} ${esc(ex.region)}</span>`
        : `<span class="ex-type">${esc(TYPES[ex.type] || 'Kuvvet')}</span>`;
      return `
      <button type="button" class="ex-card" data-ex="${esc(ex.id)}" data-region="${esc(ex.region)}"
        aria-label="${esc(ex.name)} — ${esc(ex.region)}, ${esc(ex.equip)}, verim ${ex.score}">
        <span class="ex-top">
          <span class="ex-emoji" aria-hidden="true">${esc(ex.emoji)}</span>
          <span class="ex-verim ${tone}" title="Verim puanı: ${ex.score}/100">%${ex.score}</span>
        </span>
        <b class="ex-name">${esc(ex.name)}</b>
        <span class="ex-meta">${esc(ex.region)} · ${esc(ex.equip)} · ${esc(LEVELS[ex.level] || 'Orta')}</span>
        <span class="ex-desc">${esc(ex.desc)}</span>
        <span class="ex-foot">${rankBadge}<span class="ex-plus" aria-hidden="true">＋ Ayarla</span></span>
      </button>`;
    }).join('');

    const more = $('#loadMore');
    more.hidden = shown.length >= list.length;
    $('#catalogHint').textContent = list.length ? `${shown.length} / ${list.length} gösteriliyor` : '';
    $('#catalogEmpty').hidden = list.length > 0;
  }

  /* --------------------------------- form --------------------------------- */
  const logDialog = $('#logDialog');

  function openLog(ex) {
    current = ex;
    const form = $('#logForm');
    form.reset();

    $('#logTitle').textContent = ex.name;
    $('#logEmoji').textContent = ex.emoji;
    $('#logKicker').textContent = TYPES[ex.type].toUpperCase();
    $('#logMeta').innerHTML = `
      <span class="log-chip">${esc(ex.region)}</span>
      <span class="log-chip">${esc(ex.equip)}</span>
      <span class="log-chip log-chip--level">${LEVELS[ex.level] || 'Orta'}</span>`;

    const tone = ex.score >= 90 ? 'is-best' : ex.score >= 80 ? 'is-good' : ex.score >= 70 ? 'is-mid' : 'is-low';
    $('#logVerim').innerHTML = `
      <span class="log-verim-score ${tone}">%${ex.score}</span>
      <span class="log-verim-text">verim puanı · <b>${esc(ex.region)}</b> bölgesinde <b>#${ex.rank}</b> / ${ex.regionCount}</span>`;

    const scoreMeaning = ex.score >= 90 ? 'Hedef bölge için kataloğun en etkili seçeneklerinden biri.' : ex.score >= 80 ? 'Hedef bölgeyi güçlü biçimde çalıştıran iyi bir seçenek.' : ex.score >= 70 ? 'Programda tamamlayıcı veya çeşitlilik sağlayan hareket.' : 'Daha hafif yoğunluk, beceri veya hareket çeşitliliği için uygun.';
    const primaryCue = ex.type === 'cardio' ? 'Ritim ve süreyi kademeli artır; konuşmayı tamamen kesen yoğunlukta uzun süre kalma.' : ex.type === 'mobility' ? 'Rahat hareket aralığında kal; esnetmeyi zorlama ve kontrollü nefes al.' : ex.type === 'hold' ? 'Gövde pozisyonunu koru; form bozulmadan seti bitir.' : 'Hareket boyunca kontrollü iniş yap; ağırlığı yalnızca formun bozulmadığı ölçüde artır.';
    $('#exerciseEfficiency').innerHTML = `
      <div class="efficiency-heading"><b>Verimlilik ayrıntısı</b><span>${scoreMeaning}</span></div>
      <div class="efficiency-bar" role="img" aria-label="Katalog verim puanı ${ex.score} / 100"><i style="width:${clamp(ex.score, 0, 100)}%"></i></div>
      <div class="efficiency-facts"><span><small>Hedef bölge</small><b>${esc(ex.region)}</b></span><span><small>Ekipman</small><b>${esc(ex.equip)}</b></span><span><small>Seviye</small><b>${esc(LEVELS[ex.level] || 'Orta')}</b></span><span><small>Tür</small><b>${esc(TYPES[ex.type] || 'Kuvvet')}</b></span></div>
      <p>${esc(primaryCue)}</p><small class="efficiency-disclaimer">Puan katalogdaki editoryal karşılaştırmadır; kişisel sonuç veya tıbbi değerlendirme değildir.</small>`;

    $('#logDesc').textContent = ex.desc;
    $('#logWhy').textContent = ex.why;
    $('#logSteps').innerHTML = ex.steps.map(s => `<li>${esc(s)}</li>`).join('');
    $('#logTip').innerHTML = `<b>İpucu:</b> ${esc(ex.tip)}`;

    const isCardio = ex.type === 'cardio' || ex.type === 'mobility';
    $('#strengthFields').style.display = isCardio ? 'none' : 'block';
    $('#cardioFields').style.display = isCardio ? 'block' : 'none';
    $$('#strengthFields input', form).forEach(input => { input.disabled = isCardio; });
    $$('#cardioFields input', form).forEach(input => { input.disabled = !isCardio; });

    const distanceField = form.elements.distance.closest('.field');
    if (distanceField) distanceField.style.display = ex.type === 'cardio' ? 'block' : 'none';

    form.elements.sets.value = 3;
    const repsMatch = String(ex.reps || '').match(/\d+/);
    form.elements.reps.value = repsMatch ? Number(repsMatch[0]) : (ex.type === 'hold' ? 30 : 12);
    form.elements.weight.value = 0;
    form.elements.minutes.value = ex.minutes;
    form.elements.cardioMinutes.value = ex.minutes;
    form.elements.distance.value = 0;
    form.elements.note.value = '';
    form.elements.restSeconds.value = ex.type === 'cardio' || ex.type === 'mobility' ? 0 : 90;
    form.elements.tempo.value = ex.type === 'cardio' || ex.type === 'mobility' ? 'rahat' : '2-1-2';
    form.elements.rir.value = '2';
    $('#repsField').firstChild.textContent = ex.type === 'hold' ? 'Saniye' : 'Tekrar';

    logDialog.showModal();
    setTimeout(() => logDialog.querySelector('input:not([disabled])')?.focus({ preventScroll: true }), 60);
  }

  // Profildeki kilo varsa kalori tahmini kişiselleşir; profil yoksa 70 kg başlangıç değeri kullanılır.
  const bodyWeight = () => clamp(num(state.profile?.weight) || 70, 30, 350);
  const estimateKcal = (met, minutes) => Math.round(met * minutes * 3.5 * bodyWeight() / 200);

  $('#logForm').addEventListener('submit', event => {
    event.preventDefault();
    if (!current) return;
    const form = event.currentTarget;
    const ex = current;
    const isCardio = ex.type === 'cardio' || ex.type === 'mobility';

    const minutes = clamp(num(isCardio ? form.elements.cardioMinutes.value : form.elements.minutes.value), 0, 600);
    if (minutes <= 0) { toast('Süre girmelisin'); form.elements[isCardio ? 'cardioMinutes' : 'minutes'].focus(); return; }

    const sets = isCardio ? 0 : clamp(num(form.elements.sets.value), 0, 50);
    const reps = isCardio ? 0 : clamp(num(form.elements.reps.value), 0, 500);
    const weight = isCardio ? 0 : clamp(num(form.elements.weight.value), 0, 300);
    const distance = ex.type === 'cardio' ? clamp(num(form.elements.distance.value), 0, 500) : 0;

    const entry = {
      id: uid(), exId: ex.id, name: ex.name, emoji: ex.emoji, type: ex.type,
      sets, reps, weight, distance, minutes,
      kcal: estimateKcal(ex.met, minutes),
      restSeconds: clamp(num(form.elements.restSeconds.value), 0, 900),
      tempo: String(form.elements.tempo.value || '').trim().slice(0, 12),
      rir: clamp(num(form.elements.rir.value), 0, 3),
      note: String(form.elements.note.value || '').trim().slice(0, 80),
      at: new Date().toISOString()
    };

    const d = day();
    d.workouts.push(entry);
    const key = weekdayKey(activeDate);
    d.minutes[key] = num(d.minutes[key]) + minutes;
    if (distance > 0) d.steps = Math.max(0, num(d.steps) + Math.round(distance * 1300));

    saveState();
    logDialog.close();
    render();
    toast(`${ex.name} kaydedildi ✓ ${fmt(entry.kcal)} kcal`);
  });

  /* ============================== ETKİLEŞİM =============================== */
  $('#catalogGrid').addEventListener('click', event => {
    const card = event.target.closest('[data-ex]');
    if (!card) return;
    const ex = findEx(card.dataset.ex);
    if (ex) openLog(ex);
  });

  $('#regionFilters').addEventListener('click', event => {
    const chip = event.target.closest('[data-region]');
    if (!chip) return;
    filter.region = chip.dataset.region;
    page = 1;
    renderCatalog();
  });

  $('#exSearch').addEventListener('input', event => {
    filter.q = trLower(event.target.value.trim());
    page = 1;
    renderCatalog();
  });

  $('#clearExSearch').addEventListener('click', () => {
    $('#exSearch').value = '';
    filter.q = '';
    page = 1;
    renderCatalog();
    $('#exSearch').focus();
  });

  $('#levelFilter').addEventListener('change', event => { filter.level = Number(event.target.value); page = 1; renderCatalog(); });
  $('#equipFilter').addEventListener('change', event => { filter.equip = event.target.value; page = 1; renderCatalog(); });
  $('#typeFilter').addEventListener('change', event => { filter.type = event.target.value; page = 1; renderCatalog(); });
  $('#sortFilter').addEventListener('change', event => { sortBy = event.target.value; page = 1; renderCatalog(); });

  $('#loadMore').addEventListener('click', () => { page += 1; renderCatalog(); });

  $('#resetFilters').addEventListener('click', () => {
    Object.assign(filter, { region: 'Tümü', level: 0, equip: '', type: '', q: '' });
    $('#exSearch').value = '';
    $('#levelFilter').value = '0';
    $('#equipFilter').value = '';
    $('#typeFilter').value = '';
    sortBy = 'score';
    $('#sortFilter').value = 'score';
    page = 1;
    renderCatalog();
  });

  const goCatalog = () => $('#catalog').scrollIntoView({ behavior: SK.reduceMotion ? 'auto' : 'smooth', block: 'start' });
  $('#addWorkoutBtn').addEventListener('click', goCatalog);
  $('#addWorkoutBtn2').addEventListener('click', goCatalog);

  $('#workoutList').addEventListener('click', event => {
    const btn = event.target.closest('[data-del]');
    if (!btn) return;
    const index = day().workouts.findIndex(w => w.id === btn.dataset.del);
    if (index < 0) return;

    const [removed] = day().workouts.splice(index, 1);
    const key = weekdayKey(activeDate);
    day().minutes[key] = Math.max(0, num(day().minutes[key]) - num(removed.minutes));
    if (num(removed.distance) > 0) day().steps = Math.max(0, num(day().steps) - Math.round(num(removed.distance) * 1300));
    saveState();
    render();

    toast(`${removed.name} silindi`, {
      onAction: () => {
        day().workouts.splice(index, 0, removed);
        day().minutes[key] = num(day().minutes[key]) + num(removed.minutes);
        if (num(removed.distance) > 0) day().steps = num(day().steps) + Math.round(num(removed.distance) * 1300);
        saveState();
        render();
        toast('Kayıt geri getirildi');
      }
    });
  });

  $('#cancelLog').addEventListener('click', () => logDialog.close());
  $$('[data-close]', logDialog).forEach(btn => btn.addEventListener('click', () => logDialog.close()));
  logDialog.addEventListener('click', event => { if (event.target === logDialog) logDialog.close(); });

  /* tarih gezinme */
  function goToDate(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key > today) return;
    activeDate = key;
    render();
  }

  function shiftDay(delta) {
    const d = SK.parseKey(activeDate);
    d.setDate(d.getDate() + delta);
    const key = SK.localDate(d);
    if (key > today) return;
    goToDate(key);
  }

  $('#prevDay').addEventListener('click', () => shiftDay(-1));
  $('#nextDay').addEventListener('click', () => shiftDay(1));
  $('#todayBtn').addEventListener('click', () => goToDate(today));
  $('#dateSelector').addEventListener('change', event => {
    if (event.target.value) goToDate(event.target.value);
    else event.target.value = activeDate;
  });
  $('#themeButton').addEventListener('click', () => {
    const dark = SK.toggleTheme();
    toast(dark ? 'Koyu görünüm açık 🌙' : 'Açık görünüm açık ☀️', { duration: 1600 });
  });

  /* bölüm bağlantıları */
  function scrollToSection(id) {
    $(`#${id}`)?.scrollIntoView({ behavior: SK.reduceMotion ? 'auto' : 'smooth', block: 'start' });
    $$('.nav-item, .tab').forEach(el => {
      if (el.dataset.sporView) el.classList.toggle('is-active', el.dataset.sporView === id);
      else if (el.getAttribute('href') === `#${id}`) el.classList.toggle('is-active', true);
    });
  }

  $$('[data-spor-view]').forEach(link => {
    link.addEventListener('click', event => { event.preventDefault(); scrollToSection(link.dataset.sporView); });
  });

  $$('.tab').forEach(tab => {
    tab.addEventListener('click', event => {
      const href = tab.getAttribute('href') || '';
      if (!href.startsWith('#')) return;
      event.preventDefault();
      scrollToSection(href.slice(1));
    });
  });

  /* başlat */
  render();
})();

