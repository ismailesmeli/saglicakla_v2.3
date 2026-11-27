/* ==========================================================================
   SağlıcakLA — uygulama mantığı
   Veriler yalnızca bu tarayıcıda (localStorage) tutulur, sunucu yoktur.
   ========================================================================== */
(() => {
  'use strict';

  /* ----------------------------- sabitler --------------------------------- */
  const KEY = 'saglicakla-modern-v1';         // eski sürümle aynı anahtar: kayıtlar korunur
  const RING_C = 2 * Math.PI * 78;            // kalori halkası çevresi
  const MINI_C = 2 * Math.PI * 22;            // adım halkası çevresi
  const WATER_ML = 250;                       // bir bardak
  const GEMINI_MODEL = 'gemini-2.5-flash';    // gerekirse buradan değiştir
  const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  const PAGE_LABELS = { overview: 'Genel Bakış', nutrition: 'Beslenme', movement: 'Hareket', habits: 'Alışkanlıklar', insights: 'İlerlemem' };
  const ACTIVITY_TYPES = {
    walk: { label: 'Tempolu yürüyüş', met: 4.3 }, run: { label: 'Koşu', met: 8.3 },
    bike: { label: 'Bisiklet', met: 6.8 }, swim: { label: 'Yüzme', met: 6 },
    strength: { label: 'Kuvvet antrenmanı', met: 5 }, other: { label: 'Diğer aktivite', met: 4 }
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------ yardımcılar ----------------------------- */
  const pad = n => String(n).padStart(2, '0');
  const localDate = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = localDate(new Date());
  const num = n => { const v = Number(n); return Number.isFinite(v) ? v : 0; };
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const fmt = n => Math.round(num(n)).toLocaleString('tr-TR');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const parseKey = key => new Date(`${key}T12:00:00`);
  const weekdayKey = key => WEEKDAYS[(parseKey(key).getDay() + 6) % 7];
  const dayLabel = key => parseKey(key).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const uid = () => (window.crypto?.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  const trLower = s => String(s).toLocaleLowerCase('tr-TR');

  /* -------------------------------- durum --------------------------------- */
  const defaultHabits = () => ([
    { name: 'Sabah su iç', done: false },
    { name: 'Biraz hareket et', done: false },
    { name: 'Kendime zaman ayır', done: false }
  ]);

  const defaultProfile = () => ({ age: '', sex: '', height: '', weight: '', bodyFat: '', goal: 'lose' });
  const baseDay = () => ({ meals: [], water: 0, steps: 0, minutes: {}, habits: defaultHabits(), mood: '', workouts: [], activities: [] });

  const defaults = {
    name: '',
    targets: { calories: 2000, protein: 100, carbs: 220, fat: 70, water: 8, steps: 8000 },
    apiKey: '',
    aiProvider: 'gemini',
    geminiApiKey: '',
    grokApiKey: '',
    profile: defaultProfile(),
    dark: window.matchMedia('(prefers-color-scheme: dark)').matches,
    days: {}
  };

  const pickDay = (src = {}) => ({
    meals: Array.isArray(src.meals) ? src.meals : [],
    water: clamp(num(src.water), 0, 30),
    steps: Math.max(0, num(src.steps)),
    minutes: src.minutes && typeof src.minutes === 'object' ? src.minutes : {},
    habits: Array.isArray(src.habits) && src.habits.length ? src.habits : defaultHabits(),
    mood: typeof src.mood === 'string' ? src.mood : '',
    workouts: Array.isArray(src.workouts) ? src.workouts : [],
    activities: Array.isArray(src.activities) ? src.activities : []
  });

  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { stored = null; }

  const state = { ...defaults, ...(stored || {}) };
  state.targets = { ...defaults.targets, ...(stored?.targets || {}) };
  state.profile = { ...defaultProfile(), ...(stored?.profile || {}) };
  state.days = (stored && typeof stored.days === 'object') ? { ...stored.days } : {};

  // eski sürümde günler yoktu: mevcut kayıtları bugüne taşı
  if (stored && !stored.days) state.days[today] = pickDay(stored);

  // eksik öğün kimliklerini tamamla
  for (const day of Object.values(state.days)) {
    if (!day || !Array.isArray(day.meals)) continue;
    for (const meal of day.meals) if (!meal.id) meal.id = uid();
  }

  let activeDate = today;
  let editId = null;
  let entryMode = 'meal';
  let chartRange = 'week';
  let aiEstimate = null;
  let photoData = null;
  const photoMime = 'image/jpeg';

  Object.assign(state, pickDay(state.days[today] || baseDay()));

  /* url parametresi: ?theme=dark  (ekran görüntüsü / test için de yararlı) */
  const themeParam = new URLSearchParams(location.search).get('theme');
  if (themeParam === 'dark') state.dark = true;
  if (themeParam === 'light') state.dark = false;

  /* ------------------------------- depolama ------------------------------- */
  function save() {
    state.days[activeDate] = pickDay(state);
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      toast('Tarayıcı alanı dolu olabilir. Ayarlardan yedek al.');
    }
  }

  /* ------------------------------ biçimlendirme --------------------------- */
  const numberCache = new WeakMap();
  function setNumber(el, value) {
    if (!el) return;
    const target = Math.round(num(value));
    const from = numberCache.get(el);
    numberCache.set(el, target);
    if (reduceMotion || from === undefined || from === target) { el.textContent = fmt(target); return; }
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / 520);
      el.textContent = fmt(from + (target - from) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };
  const setWidth = (sel, ratio) => { const el = $(sel); if (el) el.style.width = `${clamp(ratio, 0, 1) * 100}%`; };

  /* --------------------------------- toast -------------------------------- */
  let toastTimer = null;
  let toastActionFn = null;

  function hideToast() {
    $('#toast').classList.remove('is-visible');
    toastActionFn = null;
  }

  function toast(message, opts = {}) {
    setText('#toastText', message);
    const action = $('#toastAction');
    toastActionFn = typeof opts.onAction === 'function' ? opts.onAction : null;
    action.hidden = !toastActionFn;
    $('#toast').classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, opts.duration ?? (toastActionFn ? 5200 : 3000));
  }

  /* --------------------------------- tema --------------------------------- */
  function applyTheme() {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    document.body.classList.toggle('dark-mode', state.dark);
    $('#themeButton use')?.setAttribute('href', state.dark ? '#i-sun' : '#i-moon');
    $('#themeButton')?.setAttribute('aria-label', state.dark ? 'Açık görünüme geç' : 'Koyu görünüme geç');
  }

  /* ------------------------------- hesaplar ------------------------------- */
  function totals() {
    return state.meals.reduce((a, m) => ({
      cal: a.cal + num(m.cal),
      protein: a.protein + num(m.protein),
      carbs: a.carbs + num(m.carbs),
      fat: a.fat + num(m.fat)
    }), { cal: 0, protein: 0, carbs: 0, fat: 0 });
  }

  const habitDone = () => state.habits.filter(h => h.done).length;

  /* --------------------- kişisel enerji / aktivite hesabı ----------------- */
  const profileComplete = p => ['age', 'height', 'weight'].every(key => num(p?.[key]) > 0) && ['female', 'male'].includes(p?.sex);
  const bmr = p => {
    if (!profileComplete(p)) return 0;
    // Mifflin–St Jeor: dinlenme enerjisi için yalnızca tahmini başlangıç noktasıdır.
    return 10 * num(p.weight) + 6.25 * num(p.height) - 5 * num(p.age) + (p.sex === 'male' ? 5 : -161);
  };
  const personalTargets = p => {
    const goalAdjustment = p.goal === 'lose' ? -400 : p.goal === 'gain' ? 300 : 0;
    const floor = p.sex === 'male' ? 1500 : 1200;
    const calories = Math.max(floor, Math.round(bmr(p) * 1.2 + goalAdjustment));
    const protein = Math.round(num(p.weight) * (p.goal === 'lose' ? 1.8 : p.goal === 'gain' ? 1.7 : 1.6));
    const fat = Math.max(40, Math.round(calories * .25 / 9));
    const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
    const water = clamp(Math.round(num(p.weight) * .033 / .25), 5, 16);
    return { calories, protein, carbs, fat, water, steps: 8000 };
  };
  const activityKcal = (type, minutes, weight = num(state.profile?.weight)) => {
    const met = ACTIVITY_TYPES[type]?.met || ACTIVITY_TYPES.other.met;
    if (!weight || !minutes) return 0;
    return Math.round(met * weight * num(minutes) / 60);
  };
  const burnedCalories = () => state.activities.reduce((sum, item) => sum + num(item.kcal), 0) + state.workouts.reduce((sum, item) => sum + num(item.kcal), 0);
  const profileSummary = p => {
    if (!profileComplete(p)) return 'Yaş, cinsiyet, boy ve kilo bilgilerini girince kişisel hesap açılır.';
    const targets = personalTargets(p);
    return `Tahmini BMR: ${fmt(bmr(p))} kcal · hareketsiz gün hedefi: ${fmt(targets.calories)} kcal · protein önerisi: ${fmt(targets.protein)} g. Aktivite kaydı bu hedefe ek harcama olarak yansır.`;
  };

  /* -------------------------------- render -------------------------------- */
  function renderAll() {
    save();
    renderDate();
    renderNutrition();
    renderWater();
    renderActivity();
    renderMeals();
    renderHabits();
    renderMood();
    renderProgress();
    renderChart();
    applyTheme();
  }

  function renderDate() {
    const isToday = activeDate === today;
    const label = dayLabel(activeDate);
    setText('#longDate', isToday ? `BUGÜN · ${label.toLocaleUpperCase('tr-TR')}` : label.toLocaleUpperCase('tr-TR'));
    setText('#shortDate', isToday ? 'Bugün' : parseKey(activeDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }));

    const input = $('#dateSelector');
    input.value = activeDate;
    input.max = today;

    const hour = new Date().getHours();
    let greeting;
    if (isToday) {
      greeting = hour < 11 ? 'Günaydın' : hour < 18 ? 'Merhaba' : 'İyi akşamlar';
      greeting += state.name ? `, ${state.name}` : ', güzel bir gün olsun';
    } else {
      greeting = label.charAt(0).toLocaleUpperCase('tr-TR') + label.slice(1);
    }
    setText('#greetingText', greeting);

    $('#prevDay').disabled = false;
    $('#nextDay').disabled = isToday;
    $('#todayBtn').classList.toggle('is-hidden', isToday);

    $('#profileName').textContent = state.name || 'Merhaba!';
    const initial = (state.name || 'A').slice(0, 1).toLocaleUpperCase('tr-TR');
    $$('.avatar, .top-avatar').forEach(el => { el.textContent = initial; });
    $('#profileCta').hidden = profileComplete(state.profile);
  }

  function renderNutrition() {
    const t = totals();
    const g = state.targets;

    const burned = burnedCalories();
    const net = Math.max(0, t.cal - burned);
    setNumber($('#calories'), net);
    setText('#targetCalories', fmt(g.calories));
    setText('#takenCalories', fmt(t.cal));
    setText('#burnedCalories', fmt(burned));
    setText('#leftCalories', fmt(Math.abs(g.calories - net)));
    setText('#calorieStatus', net <= g.calories ? 'kcal hedefe kalan' : 'kcal hedef üstünde');

    setNumber($('#protein'), t.protein);
    setNumber($('#carbs'), t.carbs);
    setNumber($('#fat'), t.fat);
    setText('#proteinTarget', ` / ${fmt(g.protein)} g`);
    setText('#carbsTarget', ` / ${fmt(g.carbs)} g`);
    setText('#fatTarget', ` / ${fmt(g.fat)} g`);

    const calRatio = clamp(net / Math.max(1, g.calories), 0, 1);
    const ring = $('#calorieRing');
    if (ring) {
      ring.style.strokeDashoffset = RING_C * (1 - calRatio);
      ring.style.opacity = net > 0 ? '1' : '0';   // 0 kcal'de yuvarlak uç nokta görünmesin
    }
    setWidth('#calorieBar', calRatio);

    setWidth('#proteinBar', t.protein / Math.max(1, g.protein));
    setWidth('#carbsBar', t.carbs / Math.max(1, g.carbs));
    setWidth('#fatBar', t.fat / Math.max(1, g.fat));
  }

  function renderWater() {
    const g = Math.max(1, state.targets.water);
    const w = state.water;

    setNumber($('#waterCount'), w);
    setText('#waterTarget', fmt(g));
    setText('#waterBadge', `${w} / ${fmt(g)}`);
    setNumber($('#waterMl'), w * WATER_ML);
    const fill = $('#waterFill');
    if (fill) fill.style.height = `${clamp(w / g, 0, 1) * 100}%`;

    const dots = $('#waterDots');
    if (dots.dataset.count !== String(g)) {
      dots.dataset.count = String(g);
      dots.innerHTML = Array.from({ length: g }, (_, i) => `<button type="button" class="wdot" data-water="${i + 1}" aria-label="${i + 1} bardak"></button>`).join('');
    }
    $$('.wdot', dots).forEach((dot, i) => {
      const on = i < w;
      dot.classList.toggle('is-on', on);
      dot.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    $('#removeWater').disabled = w === 0;

    // bardak doldukça yazı rengini değiştir (kontrast)
    const glass = $('.glass');
    if (glass) glass.classList.toggle('is-full', w / g >= 0.45);
  }

  function renderActivity() {
    const g = state.targets;
    setNumber($('#steps'), state.steps);
    setText('#stepsTarget', `/ ${fmt(g.steps)} adım`);

    const ratio = clamp(state.steps / Math.max(1, g.steps), 0, 1);
    setText('#stepsPercent', `%${Math.round(ratio * 100)}`);
    const ring = $('#stepsRing');
    if (ring) ring.style.strokeDashoffset = MINI_C * (1 - ratio);

    const minutes = num(state.minutes[weekdayKey(activeDate)]);
    setText('#minutesToday', `${fmt(minutes)} dk`);

    const week = weekPoints();
    const totalMinutes = week.reduce((a, p) => a + p.value, 0);
    setText('#weekDays', fmt(week.filter(p => p.value > 0).length));
    setText('#weekMinutesTotal', fmt(totalMinutes));
    setText('#weekAvg', fmt(totalMinutes / 7));

    const burned = burnedCalories();
    setText('#activityBurned', `${fmt(burned)} kcal`);
    const list = $('#activityList');
    const entries = [...state.activities, ...state.workouts.map(w => ({ ...w, source: 'workout' }))];
    list.innerHTML = entries.length ? entries.slice().reverse().map(item => `
      <div class="activity-row"><span>${esc(item.name || ACTIVITY_TYPES[item.type]?.label || 'Aktivite')}</span><small>${fmt(item.minutes)} dk · ${fmt(item.kcal)} kcal</small>${item.source ? '' : `<button type="button" data-delete-activity="${esc(item.id)}" aria-label="Aktiviteyi sil">×</button>`}</div>`).join('')
      : '<p class="hint activity-empty">Henüz aktivite eklemedin. Süre ve tür girince kişisel kalori tahmini burada görünür.</p>';
  }

  const EMOJI_HINTS = [
    [/yumurta|omlet/, '🍳'], [/yulaf|granola|müsli/, '🥣'], [/salata|yeşil|roka/, '🥗'],
    [/çorba/, '🍲'], [/tavuk|hindi|et|biftek|köfte/, '🍗'], [/balık|somon|ton/, '🐟'],
    [/ekmek|tost|sandviç/, '🍞'], [/pirinç|pilav|makarna|bulgur/, '🍚'],
    [/süt|yoğurt|kefir|ayran/, '🥛'], [/kahve|latte/, '☕'], [/çay/, '🍵'],
    [/kuruyemiş|badem|fıstık|ceviz/, '🥜'], [/meyve|elma|muz|çilek|portakal/, '🍎'],
    [/pizza/, '🍕'], [/tatlı|çikolata|kek|kurabiye|dondurma/, '🍫'], [/patates/, '🥔'],
    [/sebze|brokoli|domates|salatalık/, '🥦']
  ];

  function guessEmoji(name) {
    const low = trLower(name || '');
    for (const [re, emoji] of EMOJI_HINTS) if (re.test(low)) return emoji;
    return '🥗';
  }

  function renderMeals() {
    const q = $('#mealSearch').value.trim();
    const needle = trLower(q);
    const list = $('#mealList');
    const filtered = needle ? state.meals.filter(m => trLower(m.name).includes(needle)) : state.meals;

    if (!filtered.length) {
      list.innerHTML = needle
        ? `<div class="meal-empty"><svg class="ico"><use href="#i-search"/></svg><b>Eşleşen öğün yok</b><span>“${esc(q)}” için sonuç bulunamadı.</span></div>`
        : `<div class="meal-empty"><svg class="ico"><use href="#i-bowl"/></svg><b>Henüz öğün eklemedin</b><span>İlk kaydını ekleyerek güne başla 🌱</span></div>`;
      return;
    }

    list.innerHTML = filtered.slice().reverse().map(m => `
      <div class="meal-item">
        <span class="meal-emoji" aria-hidden="true">${esc(m.emoji || guessEmoji(m.name))}</span>
        <div class="meal-info">
          <b title="${esc(m.name)}">${esc(m.name)}</b>
          <small class="macros-full">${fmt(m.protein)} g protein · ${fmt(m.carbs)} g karbonhidrat · ${fmt(m.fat)} g yağ</small>
          <small class="macros-compact">P ${fmt(m.protein)} · K ${fmt(m.carbs)} · Y ${fmt(m.fat)}</small>
        </div>
        <span class="meal-cal">${fmt(m.cal)} kcal</span>
        <div class="meal-tools">
          <button class="row-btn" type="button" data-edit="${esc(m.id)}" aria-label="${esc(m.name)} öğününü düzenle"><svg class="ico"><use href="#i-edit"/></svg></button>
          <button class="row-btn danger" type="button" data-delete="${esc(m.id)}" aria-label="${esc(m.name)} öğününü sil"><svg class="ico"><use href="#i-trash"/></svg></button>
        </div>
      </div>`).join('');
  }

  function renderHabits() {
    const list = $('#habitList');
    list.innerHTML = state.habits.length
      ? state.habits.map((h, i) => `
        <label class="habit ${h.done ? 'done' : ''}">
          <input type="checkbox" data-habit="${i}" ${h.done ? 'checked' : ''} aria-label="${esc(h.name)}">
          <span class="habit-name">${esc(h.name)}</span>
          <button class="habit-remove" type="button" data-remove-habit="${i}" aria-label="${esc(h.name)} alışkanlığını sil">×</button>
        </label>`).join('')
      : `<p class="hint" style="padding:14px 4px">Henüz alışkanlık yok. Küçük bir söz ekle.</p>`;

    const done = habitDone();
    const total = state.habits.length;
    setText('#habitCount', `${done} / ${total}`);
    setWidth('#habitProgress', total ? done / total : 0);
  }

  function renderMood() {
    $$('.mood-choice').forEach(b => {
      const on = b.dataset.mood === state.mood;
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    setText('#moodCaption', state.mood ? `${state.mood} hissediyorsun` : 'Birini seç');
  }

  function renderProgress() {
    const t = totals();
    const g = state.targets;
    const net = Math.max(0, t.cal - burnedCalories());
    const parts = [
      clamp(net / Math.max(1, g.calories), 0, 1),
      clamp(state.water / Math.max(1, g.water), 0, 1),
      clamp(state.steps / Math.max(1, g.steps), 0, 1),
      state.habits.length ? habitDone() / state.habits.length : 0
    ];
    const pct = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length * 100);
    setText('#dayProgressLabel', `%${pct}`);
    setWidth('#dayProgress', pct / 100);
  }

  function renderChart() {
    const points = chartRange === 'month' ? monthPoints() : weekPoints();
    const max = Math.max(60, ...points.map(p => p.value));

    $('#weeklyChart').innerHTML = points.map(p => `
      <div class="chart-day ${p.today ? 'is-today' : ''}" title="${esc(p.title)}">
        <span class="chart-bar ${p.today ? 'today' : ''}" style="height:${clamp(p.value / max * 100, 2, 100)}%"></span>
        <small>${esc(p.label)}</small>
      </div>`).join('');

    const total = points.reduce((a, b) => a + b.value, 0);
    setText('#weeklyTotal', `${chartRange === 'week' ? 'Bu hafta' : 'Bu ay'}: ${fmt(total)} dk`);
  }

  function minutesFor(key) {
    const day = state.days[key];
    const value = day?.minutes?.[weekdayKey(key)];
    if (value !== undefined) return num(value);
    return key === activeDate ? num(state.minutes[weekdayKey(key)]) : 0;
  }

  function weekPoints() {
    const anchor = parseKey(activeDate);
    const monday = new Date(anchor);
    monday.setDate(anchor.getDate() - ((anchor.getDay() + 6) % 7));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const key = localDate(d);
      return {
        label: WEEKDAYS[i],
        value: key === activeDate ? num(state.minutes[WEEKDAYS[i]]) : minutesFor(key),
        today: key === today,
        title: `${dayLabel(key)} · ${fmt(key === activeDate ? num(state.minutes[WEEKDAYS[i]]) : minutesFor(key))} dk`
      };
    });
  }

  function monthPoints() {
    const anchor = parseKey(activeDate);
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: daysInMonth }, (_, i) => {
      const d = new Date(year, month, i + 1);
      const key = localDate(d);
      const value = key === activeDate ? num(state.minutes[weekdayKey(key)]) : minutesFor(key);
      return {
        label: (i % 5 === 0 || i === daysInMonth - 1) ? String(i + 1) : '',
        value,
        today: key === today,
        title: `${dayLabel(key)} · ${fmt(value)} dk`
      };
    });
  }

  /* ------------------------------- tarih ---------------------------------- */
  function goToDate(key) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || key > today) return;
    save();                                  // mevcut günü kaydet
    activeDate = key;
    Object.assign(state, pickDay(state.days[key] || baseDay()));
    $('#mealSearch').value = '';
    renderAll();
  }

  function shiftDay(delta) {
    const d = parseKey(activeDate);
    d.setDate(d.getDate() + delta);
    const key = localDate(d);
    if (key > today) return;
    goToDate(key);
  }

  /* ------------------------------- diyaloglar ----------------------------- */
  const entryDialog = $('#entryDialog');
  const settingsDialog = $('#settingsDialog');
  const photoDialog = $('#photoDialog');
  const recipeDialog = $('#recipeDialog');

  function enableFields(selector, enabled) {
    const box = $(selector);
    box.style.display = enabled ? 'block' : 'none';
    $$('input, select', box).forEach(input => { input.disabled = !enabled; });
  }

  function openEntry(mode = 'meal') {
    entryMode = mode;
    editId = null;
    enableFields('#mealFields', mode === 'meal');
    enableFields('#activityFields', mode === 'activity');
    enableFields('#habitFields', mode === 'habit');

    setText('#dialogTitle', mode === 'meal' ? 'Öğün ekle' : mode === 'activity' ? 'Aktivite ekle' : 'Alışkanlık ekle');
    setText('#dialogKicker', mode === 'meal' ? 'BESLENME' : mode === 'activity' ? 'HAREKET' : 'KENDİME SÖZÜM');

    $('#entryForm').reset();
    if (mode === 'activity') { $('#entryForm').elements.minutes.value = 20; updateActivityEstimate(); }
    entryDialog.showModal();
    setTimeout(() => {
      const first = entryDialog.querySelector('input:not([disabled])');
      first?.focus({ preventScroll: true });
    }, 60);
  }

  function editMeal(id) {
    const meal = state.meals.find(m => m.id === id);
    if (!meal) return;
    openEntry('meal');
    editId = id;
    setText('#dialogTitle', 'Öğünü düzenle');
    const form = $('#entryForm');
    for (const key of ['name', 'cal', 'protein', 'carbs', 'fat']) form.elements[key].value = meal[key] ?? '';
  }

  function deleteMeal(id) {
    const index = state.meals.findIndex(m => m.id === id);
    if (index < 0) return;
    const [meal] = state.meals.splice(index, 1);
    save();
    renderAll();
    toast(`“${meal.name}” silindi`, {
      onAction: () => {
        state.meals.splice(index, 0, meal);
        save();
        renderAll();
        toast('Kayıt geri getirildi');
      }
    });
  }

  /* -------------------------------- su ------------------------------------ */
  function addWater(amount = 1) {
    const before = state.water;
    state.water = clamp(state.water + amount, 0, 30);
    if (state.water === before) return;
    save();
    renderAll();
    if (state.water === state.targets.water && before < state.targets.water) {
      toast('Günlük su hedefin tamamlandı 💧');
    }
  }

  /* ------------------------------ olay bağları ---------------------------- */
  // panel içi bağlantılar
  $$('[data-go]').forEach(btn => btn.addEventListener('click', () => {
    const go = btn.dataset.go;
    if (go === 'nutrition') openEntry('meal');
    else if (go === 'movement') openEntry('activity');
  }));

  // menü / mobil menü
  document.addEventListener('click', event => {
    const navBtn = event.target.closest('[data-view]');
    if (!navBtn) return;
    setView(navBtn.dataset.view);
  });

  function setView(view) {
    $$('.nav-item, .tab').forEach(el => el.classList.toggle('is-active', el.dataset.view === view));
    setText('#pageName', PAGE_LABELS[view] || 'Genel Bakış');

    document.body.dataset.view = view;
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  // üst bar
  $('#prevDay').addEventListener('click', () => shiftDay(-1));
  $('#nextDay').addEventListener('click', () => shiftDay(1));
  $('#todayBtn').addEventListener('click', () => goToDate(today));
  $('#dateSelector').addEventListener('change', event => {
    if (event.target.value) goToDate(event.target.value);
    else event.target.value = activeDate;
  });

  $('#themeButton').addEventListener('click', () => {
    state.dark = !state.dark;
    save();
    applyTheme();
    toast(state.dark ? 'Koyu görünüm açık 🌙' : 'Açık görünüm açık ☀️');
  });

  $('#settingsButton').addEventListener('click', openSettings);
  $('#profileBtn').addEventListener('click', openSettings);
  $('#startProfile').addEventListener('click', openSettings);
  $('#addWater').addEventListener('click', () => addWater(1));
  $('#removeWater').addEventListener('click', () => addWater(-1));

  $('#waterDots').addEventListener('click', event => {
    const dot = event.target.closest('[data-water]');
    if (!dot) return;
    const value = num(dot.dataset.water);
    addWater(value === state.water ? -1 : value - state.water);
  });

  // öğünler
  $('#addMeal').addEventListener('click', () => openEntry('meal'));
  $('#addHabit').addEventListener('click', () => openEntry('habit'));
  $('#mealSearch').addEventListener('input', renderMeals);
  $('#clearMealSearch').addEventListener('click', () => {
    $('#mealSearch').value = '';
    renderMeals();
    $('#mealSearch').focus();
  });

  $('#mealList').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit]');
    if (edit) return editMeal(edit.dataset.edit);
    const del = event.target.closest('[data-delete]');
    if (del) return deleteMeal(del.dataset.delete);
  });

  $('#activityList').addEventListener('click', event => {
    const button = event.target.closest('[data-delete-activity]');
    if (!button) return;
    const index = state.activities.findIndex(item => item.id === button.dataset.deleteActivity);
    if (index < 0) return;
    const [removed] = state.activities.splice(index, 1);
    const key = weekdayKey(activeDate);
    state.minutes[key] = Math.max(0, num(state.minutes[key]) - num(removed.minutes));
    state.steps = Math.max(0, num(state.steps) - num(removed.steps));
    save(); renderAll();
    toast(`${removed.name} silindi`, { onAction: () => {
      state.activities.splice(index, 0, removed);
      state.minutes[key] = num(state.minutes[key]) + num(removed.minutes);
      state.steps += num(removed.steps);
      save(); renderAll(); toast('Aktivite geri getirildi');
    }});
  });

  // alışkanlıklar
  $('#habitList').addEventListener('change', event => {
    const box = event.target.closest('[data-habit]');
    if (!box) return;
    state.habits[num(box.dataset.habit)].done = box.checked;
    save();
    renderAll();
  });

  $('#habitList').addEventListener('click', event => {
    const remove = event.target.closest('[data-remove-habit]');
    if (!remove) return;
    event.preventDefault();
    event.stopPropagation();
    const index = num(remove.dataset.removeHabit);
    const [habit] = state.habits.splice(index, 1);
    save();
    renderAll();
    toast(`“${habit.name}” kaldırıldı`, {
      onAction: () => {
        state.habits.splice(index, 0, habit);
        save();
        renderAll();
        toast('Alışkanlık geri getirildi');
      }
    });
  });

  // ruh hali
  $$('.mood-choice').forEach(btn => btn.addEventListener('click', () => {
    state.mood = state.mood === btn.dataset.mood ? '' : btn.dataset.mood;
    save();
    renderAll();
  }));

  // grafik aralığı
  $('#trendRange').addEventListener('change', event => {
    chartRange = event.target.value;
    renderChart();
  });

  // form gönderimi
  $('#entryForm').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    if (entryMode === 'meal') {
      const name = String(data.get('name') || '').trim().slice(0, 60);
      if (!name) { toast('Öğün adı gerekli'); form.elements.name.focus(); return; }
      const meal = {
        name,
        cal: clamp(num(data.get('cal')), 0, 10000),
        protein: clamp(num(data.get('protein')), 0, 1000),
        carbs: clamp(num(data.get('carbs')), 0, 1000),
        fat: clamp(num(data.get('fat')), 0, 1000)
      };
      if (editId) {
        const existing = state.meals.find(m => m.id === editId);
        if (existing) Object.assign(existing, meal);
        toast('Öğün güncellendi');
      } else {
        state.meals.push({ id: uid(), emoji: guessEmoji(name), ...meal });
        toast('Öğün eklendi 🌿');
      }
    } else if (entryMode === 'activity') {
      const minutes = clamp(num(data.get('minutes')), 0, 600);
      const steps = Math.max(0, num(data.get('stepAdd')));
      const type = String(data.get('activityType') || 'other');
      const activity = ACTIVITY_TYPES[type] || ACTIVITY_TYPES.other;
      const name = String(data.get('activityName') || '').trim().slice(0, 60) || activity.label;
      const key = weekdayKey(activeDate);
      state.minutes[key] = num(state.minutes[key]) + minutes;
      state.steps += steps;
      const kcal = activityKcal(type, minutes);
      state.activities.push({ id: uid(), name, type, minutes, steps, kcal });
      toast(minutes ? `${fmt(minutes)} dk ${activity.label} · ${fmt(kcal)} kcal eklendi ✨` : 'Adımlar eklendi ✨');
    } else {
      const name = String(data.get('habitName') || '').trim().slice(0, 60);
      if (!name) { toast('Alışkanlık adı gerekli'); form.elements.habitName.focus(); return; }
      state.habits.push({ name, done: false });
      toast('Yeni alışkanlık eklendi ✓');
    }

    entryDialog.close();
    renderAll();
  });

  $('#cancelDialog').addEventListener('click', () => entryDialog.close());

  /* -------------------------------- ayarlar ------------------------------- */
  function openSettings() {
    const form = $('#settingsForm');
    const t = state.targets;
    form.elements.targetCalories.value = t.calories;
    form.elements.targetProtein.value = t.protein;
    form.elements.targetCarbs.value = t.carbs;
    form.elements.targetFat.value = t.fat;
    form.elements.targetWater.value = t.water;
    form.elements.targetSteps.value = t.steps;
    form.elements.aiProvider.value = state.aiProvider || 'gemini';
    form.elements.geminiApiKey.value = state.geminiApiKey || state.apiKey || '';
    form.elements.grokApiKey.value = state.grokApiKey || '';
    form.elements.profileName.value = state.name;
    form.elements.profileAge.value = state.profile.age || '';
    form.elements.profileSex.value = state.profile.sex || '';
    form.elements.profileHeight.value = state.profile.height || '';
    form.elements.profileWeight.value = state.profile.weight || '';
    form.elements.profileBodyFat.value = state.profile.bodyFat || '';
    form.elements.profileGoal.value = state.profile.goal || 'lose';
    setText('#profileEstimate', profileSummary(state.profile));
    form.elements.geminiApiKey.type = 'password';
    form.elements.grokApiKey.type = 'password';
    setText('#toggleApiKey', 'Göster');
    setText('#apiStatus', (state.geminiApiKey || state.apiKey || state.grokApiKey) ? 'Anahtar(lar) bu tarayıcıda kayıtlı' : 'Anahtar eklenmedi');
    settingsDialog.showModal();
  }

  $('#cancelSettings').addEventListener('click', () => settingsDialog.close());

  $('#toggleApiKey').addEventListener('click', () => {
    const inputs = [$('#settingsForm').elements.geminiApiKey, $('#settingsForm').elements.grokApiKey];
    const show = inputs.some(input => input.type === 'password');
    inputs.forEach(input => { input.type = show ? 'text' : 'password'; });
    setText('#toggleApiKey', show ? 'Gizle' : 'Göster');
  });

  $('#settingsForm').addEventListener('submit', event => {
    event.preventDefault();
    const el = event.currentTarget.elements;
    const manualTargets = {
      calories: clamp(num(el.targetCalories.value), 500, 10000) || 2000,
      protein: clamp(num(el.targetProtein.value), 0, 1000),
      carbs: clamp(num(el.targetCarbs.value), 0, 1000),
      fat: clamp(num(el.targetFat.value), 0, 1000),
      water: clamp(num(el.targetWater.value), 1, 30) || 8,
      steps: clamp(num(el.targetSteps.value), 100, 100000) || 8000
    };
    state.profile = {
      age: clamp(num(el.profileAge.value), 18, 100) || '',
      sex: ['female', 'male'].includes(el.profileSex.value) ? el.profileSex.value : '',
      height: clamp(num(el.profileHeight.value), 120, 230) || '',
      weight: clamp(num(el.profileWeight.value), 30, 350) || '',
      bodyFat: clamp(num(el.profileBodyFat.value), 2, 70) || '',
      goal: ['lose', 'maintain', 'gain'].includes(el.profileGoal.value) ? el.profileGoal.value : 'lose'
    };
    state.targets = profileComplete(state.profile) ? personalTargets(state.profile) : manualTargets;
    state.aiProvider = el.aiProvider.value === 'grok' ? 'grok' : 'gemini';
    state.geminiApiKey = el.geminiApiKey.value.trim();
    state.grokApiKey = el.grokApiKey.value.trim();
    state.apiKey = state.geminiApiKey; // eski fotoğraf tahminiyle geriye dönük uyumluluk
    state.name = el.profileName.value.trim().slice(0, 24);
    save();
    settingsDialog.close();
    renderAll();
    toast(profileComplete(state.profile) ? 'Profilün ve kişisel hedeflerin kaydedildi ✓' : 'Ayarların kaydedildi ✓');
  });

  function updateActivityEstimate() {
    const form = $('#entryForm');
    const type = form.elements.activityType.value;
    const minutes = clamp(num(form.elements.minutes.value), 0, 600);
    const box = $('#activityEstimate');
    if (!profileComplete(state.profile)) { box.textContent = 'Kişisel kalori tahmini için Ayarlar’dan yaş, cinsiyet, boy ve kilo bilgini gir.'; return; }
    box.textContent = `${ACTIVITY_TYPES[type]?.label || 'Aktivite'} · ${fmt(minutes)} dk için yaklaşık ${fmt(activityKcal(type, minutes))} kcal harcama.`;
  }
  $('#activityType').addEventListener('change', updateActivityEstimate);
  $('#entryForm').elements.minutes.addEventListener('input', updateActivityEstimate);

  /* ------------------------------ yedekleme ------------------------------- */
  function exportBackup() {
    const backup = { ...state, days: state.days, apiKey: '', geminiApiKey: '', grokApiKey: '', exportedAt: new Date().toISOString(), format: 'saglicakla-backup-v1' };
    state.days[activeDate] = pickDay(state);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `saglicakla-yedek-${today}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    toast('Yedek dosyan indirildi ↓');
  }

  function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (data.format !== 'saglicakla-backup-v1' || !data.days || !data.targets) throw new Error('format');
        if (!confirm('Geri yükleme mevcut SağlıcakLA verilerinin üzerine yazacak. Devam edilsin mi?')) return;

        const savedAiSettings = { apiKey: state.apiKey, aiProvider: state.aiProvider, geminiApiKey: state.geminiApiKey, grokApiKey: state.grokApiKey };
        for (const key of Object.keys(state)) delete state[key];
        Object.assign(state, defaults, data);
        Object.assign(state, savedAiSettings);
        state.targets = { ...defaults.targets, ...data.targets };
        state.days = data.days;
        for (const day of Object.values(state.days)) {
          for (const meal of (day.meals || [])) if (!meal.id) meal.id = uid();
        }
        activeDate = today;
        Object.assign(state, pickDay(state.days[today] || baseDay()));
        save();
        settingsDialog.close();
        renderAll();
        toast('Yedek geri yüklendi ✓');
      } catch {
        toast('Bu dosya geçerli bir SağlıcakLA yedeği değil');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsText(file);
  }

  $('#exportData').addEventListener('click', exportBackup);
  $('#importData').addEventListener('change', importBackup);

  /* -------------------------------- tarifler ------------------------------ */
  const recipes = [
    { name: 'Yoğurtlu yulaf kasesi', emoji: '🥣', cal: 320, protein: 18, carbs: 43, fat: 8 },
    { name: 'Avokadolu yumurta tost', emoji: '🥑', cal: 390, protein: 19, carbs: 35, fat: 20 },
    { name: 'Mercimek çorbası', emoji: '🍲', cal: 260, protein: 14, carbs: 38, fat: 5 },
    { name: 'Tavuklu yeşil salata', emoji: '🥗', cal: 360, protein: 34, carbs: 18, fat: 16 },
    { name: 'Muzlu kefir', emoji: '🍌', cal: 210, protein: 10, carbs: 32, fat: 5 },
    { name: 'Nohutlu sebze kasesi', emoji: '🧆', cal: 410, protein: 17, carbs: 57, fat: 12 },
    { name: 'Peynirli omlet', emoji: '🍳', cal: 330, protein: 25, carbs: 5, fat: 23 },
    { name: 'Fıstık ezmeli elma', emoji: '🍎', cal: 190, protein: 5, carbs: 24, fat: 10 },
    { name: 'Haşlanmış yumurta (1 adet)', emoji: '🥚', cal: 78, protein: 6, carbs: 1, fat: 5 },
    { name: 'Muz (1 orta boy)', emoji: '🍌', cal: 105, protein: 1, carbs: 27, fat: 0 },
    { name: 'Sade yoğurt (200 g)', emoji: '🥛', cal: 120, protein: 10, carbs: 9, fat: 5 },
    { name: 'Pişmiş pirinç (150 g)', emoji: '🍚', cal: 195, protein: 4, carbs: 43, fat: 0 },
    { name: 'Izgara tavuk göğsü (120 g)', emoji: '🍗', cal: 198, protein: 37, carbs: 0, fat: 4 },
    { name: 'Elma (1 orta boy)', emoji: '🍏', cal: 95, protein: 1, carbs: 25, fat: 0 },
    { name: 'Badem (20 g)', emoji: '🥜', cal: 116, protein: 4, carbs: 4, fat: 10 },
    { name: 'Haşlanmış mercimek (150 g)', emoji: '🫘', cal: 174, protein: 14, carbs: 30, fat: 1 }
  ];

  function renderRecipes() {
    const needle = trLower($('#recipeSearch').value.trim());
    const filtered = recipes.filter(r => trLower(r.name).includes(needle));
    $('#recipeList').innerHTML = filtered.length
      ? filtered.map((r, i) => `
        <button class="recipe-item" type="button" data-recipe="${recipes.indexOf(r)}">
          <span aria-hidden="true">${r.emoji}</span>
          <span><b>${esc(r.name)}</b><small>${fmt(r.cal)} kcal · ${fmt(r.protein)} g protein · yaklaşık porsiyon</small></span>
          <i aria-hidden="true">＋</i>
        </button>`).join('')
      : `<p class="hint" style="padding:14px">Yemek veya tarif bulunamadı.</p>`;
  }

  $('#recipeButton').addEventListener('click', () => {
    $('#recipeSearch').value = '';
    renderRecipes();
    recipeDialog.showModal();
  });

  $('#closeRecipes').addEventListener('click', () => recipeDialog.close());
  $('#recipeSearch').addEventListener('input', renderRecipes);

  $('#recipeList').addEventListener('click', event => {
    const item = event.target.closest('[data-recipe]');
    if (!item) return;
    const r = recipes[num(item.dataset.recipe)];
    if (!r) return;
    state.meals.push({ id: uid(), name: r.name, cal: r.cal, protein: r.protein, carbs: r.carbs, fat: r.fat, emoji: r.emoji });
    save();
    renderAll();
    recipeDialog.close();
    toast('Yemek öğünlerine eklendi ✓');
  });

  /* ------------------------------ fotoğraf tahmini ------------------------ */
  $('#photoMealButton').addEventListener('click', () => {
    aiEstimate = null;
    photoData = null;
    $('#photoResult').textContent = '';
    $('#photoPreview').innerHTML = '';
    $('#foodPhoto').value = '';
    photoDialog.showModal();
  });

  $('#openSettingsForApi').addEventListener('click', () => {
    photoDialog.close();
    openSettings();
  });

  $('#foodPhoto').addEventListener('change', previewPhoto);
  $('#analyzePhoto').addEventListener('click', analyzePhoto);

  function previewPhoto(event) {
    const file = event.target.files?.[0];
    photoData = null;
    aiEstimate = null;
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8 * 1024 * 1024) {
      toast('JPG, PNG veya WEBP biçiminde ve 8 MB’tan küçük bir fotoğraf seç');
      event.target.value = '';
      return;
    }

    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(blob => {
        URL.revokeObjectURL(url);
        if (!blob) { toast('Fotoğraf okunamadı'); return; }
        const reader = new FileReader();
        reader.onload = () => {
          photoData = String(reader.result).split(',')[1];
          $('#photoPreview').innerHTML = `<img src="${reader.result}" alt="Seçilen yemek fotoğrafı">`;
        };
        reader.readAsDataURL(blob);
      }, 'image/jpeg', 0.82);
    };
    image.onerror = () => { URL.revokeObjectURL(url); toast('Fotoğraf açılamadı'); };
    image.src = url;
  }

  const PHOTO_PROMPT = [
    'Fotoğraftaki hazır yemeği incele ve görünen tek bir porsiyon için besin tahmini yap.',
    'Sadece JSON döndür: {"name": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "confidence": "low"|"medium"|"high", "note": string}.',
    'Tahminler yaklaşık olsun; yemek anlaşılmıyorsa note alanında bunu belirt. Sağlık iddiası yazma.'
  ].join(' ');

  function parseEstimate(text) {
    if (!text) return null;
    const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim();
    try { return JSON.parse(cleaned); } catch { /* devam */ }
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) return null;
    try { return JSON.parse(match[0]); } catch { return null; }
  }

  async function requestFoodEstimate(foodName, imageBase64 = null) {
    const provider = state.aiProvider || 'gemini';
    const apiKey = provider === 'grok' ? state.grokApiKey : (state.geminiApiKey || state.apiKey);
    if (!apiKey) throw new Error('Ayarlar bölümüne seçtiğin sağlayıcının API anahtarını ekle.');
    const prompt = `Tek porsiyon için yaklaşık besin tahmini yap. ${foodName ? `Yemek adı: ${foodName}.` : ''} ${imageBase64 ? 'Fotoğraftaki yemeği tanı.' : ''} Yalnızca şu alanları içeren JSON döndür: {"name":"...","calories":number,"protein_g":number,"carbs_g":number,"fat_g":number,"confidence":"low|medium|high","note":"porsiyon varsayımı"}.`;
    let response, answer;
    if (provider === 'grok') {
      const content = imageBase64
        ? [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: `data:${photoMime};base64,${imageBase64}` } }]
        : prompt;
      response = await fetch('https://api.x.ai/v1/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model: 'grok-4.7', messages: [{ role: 'user', content }], temperature: 0.2, response_format: { type: 'json_object' } }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || `Grok yanıtı ${response.status}`);
      answer = result?.choices?.[0]?.message?.content || '';
    } else {
      const parts = [{ text: prompt }];
      if (imageBase64) parts.push({ inline_data: { mime_type: photoMime, data: imageBase64 } });
      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey }, body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: 0.2, response_mime_type: 'application/json', maxOutputTokens: 500 } }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.error?.message || `Gemini yanıtı ${response.status}`);
      answer = result?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
    }
    const estimate = parseEstimate(answer);
    if (!estimate || !Number.isFinite(Number(estimate.calories))) throw new Error('Yapay zekâ yanıtı okunamadı. Tekrar deneyebilirsin.');
    return estimate;
  }

  $('#estimateMealText').addEventListener('click', async event => {
    const form = $('#entryForm');
    const nameInput = form.elements.name;
    const name = nameInput.value.trim();
    if (!name) { toast('Önce yemek adını yaz'); nameInput.focus(); return; }
    const button = event.currentTarget;
    button.disabled = true;
    setText('#mealAiStatus', 'Besin değerleri hesaplanıyor…');
    try {
      const e = await requestFoodEstimate(name);
      form.elements.name.value = String(e.name || name).slice(0, 60);
      form.elements.cal.value = Math.max(0, Math.round(num(e.calories)));
      form.elements.protein.value = Math.max(0, Math.round(num(e.protein_g)));
      form.elements.carbs.value = Math.max(0, Math.round(num(e.carbs_g)));
      form.elements.fat.value = Math.max(0, Math.round(num(e.fat_g)));
      setText('#mealAiStatus', `Tahmin dolduruldu · güven: ${e.confidence || 'belirsiz'}. Kaydetmeden önce kontrol et.`);
    } catch (error) { setText('#mealAiStatus', error.message); }
    finally { button.disabled = false; }
  });

  function renderEstimate() {
    const e = aiEstimate;
    const confidence = { low: 'düşük', medium: 'orta', high: 'yüksek' }[String(e.confidence || '').toLowerCase()] || e.confidence || '—';
    $('#photoResult').innerHTML = `
      <div class="ai-result">
        <b>${esc(e.name || 'Tahmin')}</b>
        <div class="ai-result-grid">
          <span>${fmt(e.calories)} kcal</span>
          <span>${fmt(e.protein_g)} g protein</span>
          <span>${fmt(e.carbs_g)} g karbonhidrat</span>
          <span>${fmt(e.fat_g)} g yağ</span>
        </div>
        <small>Güven: ${esc(confidence)}${e.note ? ' · ' + esc(e.note) : ''}</small>
        <button type="button" class="btn btn-primary" id="addAiMeal">Öğünlerime ekle</button>
      </div>`;
    $('#addAiMeal').addEventListener('click', () => {
      state.meals.push({
        id: uid(),
        name: String(e.name || 'Fotoğraftan tahmin').slice(0, 60),
        cal: num(e.calories),
        protein: num(e.protein_g),
        carbs: num(e.carbs_g),
        fat: num(e.fat_g),
        emoji: guessEmoji(e.name)
      });
      save();
      renderAll();
      photoDialog.close();
      toast('Tahmini öğün eklendi, değerleri düzenleyebilirsin');
    });
  }

  async function analyzePhoto() {
    const selectedKey = state.aiProvider === 'grok' ? state.grokApiKey : (state.geminiApiKey || state.apiKey);
    if (!selectedKey) { toast('Önce ayarlardan seçtiğin sağlayıcının API anahtarını ekle'); return; }
    if (!photoData) { toast('Önce bir yemek fotoğrafı seç'); return; }

    const button = $('#analyzePhoto');
    button.disabled = true;
    button.textContent = 'Analiz ediliyor…';
    $('#photoResult').innerHTML = '<p class="hint">Fotoğraf inceleniyor, birkaç saniye sürebilir…</p>';

    try {
      aiEstimate = await requestFoodEstimate('', photoData);
      renderEstimate();
    } catch (error) {
      $('#photoResult').innerHTML = `<p class="hint">Analiz yapılamadı: ${esc(error.message)}</p><p class="hint">API anahtarını ve internet bağlantını kontrol et.</p>`;
    } finally {
      button.disabled = false;
      button.innerHTML = 'Fotoğrafı analiz et <svg class="ico"><use href="#i-sparkle"/></svg>';
    }
  }

  /* ------------------------------- diyalog kapatma ------------------------ */
  $$('.dialog').forEach(dialog => {
    // arka plana tıklayınca kapat
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    $$('.close-btn', dialog).forEach(btn => btn.addEventListener('click', () => dialog.close()));
  });

  /* ------------------------------- kısayollar ----------------------------- */
  document.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || event.target.isContentEditable) return;
    if (document.querySelector('dialog[open]')) return;

    const key = event.key.toLowerCase();
    const views = ['overview', 'nutrition', 'movement', 'habits', 'insights'];

    if (key >= '1' && key <= '5') { setView(views[num(key) - 1]); return; }
    if (key === 'n') { event.preventDefault(); openEntry('meal'); return; }
    if (key === 'w') { event.preventDefault(); addWater(1); return; }
    if (key === 't') { event.preventDefault(); $('#themeButton').click(); return; }
    if (key === 'arrowleft') { shiftDay(-1); return; }
    if (key === 'arrowright') { shiftDay(1); return; }
    if (key === 'escape') { hideToast(); }
  });

  $('#toastAction').addEventListener('click', () => {
    const action = toastActionFn;
    hideToast();
    if (action) action();
  });

  /* --------------------------------- başlat ------------------------------- */
  renderAll();
})();


