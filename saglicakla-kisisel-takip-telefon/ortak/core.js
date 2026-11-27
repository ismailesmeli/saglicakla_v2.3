/* ==========================================================================
   SağlıcakLA — ortak çekirdek (SK)
   Depolama, gün modeli, tarih/format yardımcıları, tema ve bildirim.
   Tüm modüller (beslenme, spor, launcher) aynı veriyi bu katman üzerinden
   okur/yazar; böylece sayfalar ayrı olsa da veri tek yerde kalır.
   ========================================================================== */
(() => {
  'use strict';

  const KEY = 'saglicakla-modern-v1';           // eski sürümle aynı anahtar
  const WEEKDAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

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
  const trLower = s => String(s).toLocaleLowerCase('tr-TR');
  const uid = () => (window.crypto?.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------ gün modeli ------------------------------ */
  const defaultHabits = () => ([
    { name: 'Sabah su iç', done: false },
    { name: 'Biraz hareket et', done: false },
    { name: 'Kendime zaman ayır', done: false }
  ]);

  const defaultTargets = { calories: 2000, protein: 100, carbs: 220, fat: 70, water: 8, steps: 8000 };
  const defaultProfile = () => ({ age: '', sex: '', height: '', weight: '', bodyFat: '', goal: 'lose' });

  // Bir günün tüm alanları. workouts: spor modülünün kayıtları.
  const baseDay = () => ({
    meals: [], water: 0, steps: 0, minutes: {},
    habits: defaultHabits(), mood: '', workouts: [], activities: []
  });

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

  /* -------------------------------- depo --------------------------------- */
  function loadState() {
    let stored = null;
    try { stored = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { stored = null; }

    const state = {
      name: '',
      profile: defaultProfile(),
      targets: { ...defaultTargets },
      apiKey: '',
      dark: window.matchMedia('(prefers-color-scheme: dark)').matches,
      days: {},
      ...(stored || {})
    };
    state.targets = { ...defaultTargets, ...(stored?.targets || {}) };
    state.profile = { ...defaultProfile(), ...(stored?.profile || {}) };
    state.days = (stored && typeof stored.days === 'object') ? { ...stored.days } : {};
    if (stored && !stored.days) state.days[today] = pickDay(stored);   // çok eski sürüm taşıması

    for (const day of Object.values(state.days)) {
      if (!day || typeof day !== 'object') continue;
      if (!Array.isArray(day.meals)) day.meals = [];
      if (!Array.isArray(day.workouts)) day.workouts = [];
      if (!Array.isArray(day.activities)) day.activities = [];
    }

    // ?theme=dark / ?theme=light  (hızlı test ve paylaşım için)
    const theme = new URLSearchParams(location.search).get('theme');
    if (theme === 'dark') state.dark = true;
    if (theme === 'light') state.dark = false;

    return state;
  }

  let state = loadState();

  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch { toast('Tarayıcı alanı dolu olabilir. Verilerini yedekle.'); return false; }
  }

  const dayOf = key => {
    if (!state.days[key]) state.days[key] = baseDay();
    const day = state.days[key];
    if (!Array.isArray(day.workouts)) day.workouts = [];
    if (!Array.isArray(day.activities)) day.activities = [];
    if (!Array.isArray(day.meals)) day.meals = [];
    return day;
  };

  /* -------------------------------- tema ---------------------------------- */
  function applyTheme() {
    document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
    document.body.classList.toggle('dark-mode', state.dark);
    const icon = document.querySelector('#themeButton use');
    if (icon) icon.setAttribute('href', state.dark ? '#i-sun' : '#i-moon');
    const btn = document.getElementById('themeButton');
    if (btn) btn.setAttribute('aria-label', state.dark ? 'Açık görünüme geç' : 'Koyu görünüme geç');
  }

  function toggleTheme() {
    state.dark = !state.dark;
    saveState();
    applyTheme();
    return state.dark;
  }

  /* ------------------------------- bildirim ------------------------------- */
  let toastTimer = null;
  let toastActionFn = null;
  function hideToast() {
    document.getElementById('toast')?.classList.remove('is-visible');
  }

  function toast(message, options = {}) {
    const box = document.getElementById('toast');
    if (!box) return;
    const text = document.getElementById('toastText');
    if (text) text.textContent = message;
    const action = document.getElementById('toastAction');
    toastActionFn = typeof options.onAction === 'function' ? options.onAction : null;
    if (action) action.hidden = !toastActionFn;
    box.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, options.duration ?? (toastActionFn ? 5200 : 3000));
  }

  const toastActionButton = document.getElementById('toastAction');
  if (toastActionButton) {
    toastActionButton.addEventListener('click', () => {
      const action = toastActionFn;
      hideToast();
      if (action) action();
    });
  }

  /* ------------------------------ dışa aktarım ---------------------------- */
  window.SK = {
    KEY, WEEKDAYS, today, pad, localDate, num, clamp, fmt, esc,
    parseKey, weekdayKey, dayLabel, trLower, uid, reduceMotion,
    defaultHabits, defaultTargets, defaultProfile, baseDay, pickDay,
    get state() { return state; },
    saveState, dayOf, applyTheme, toggleTheme, toast, hideToast,
    // sekmeler arası senkron: başka sekmede kayıt olursa haberdar ol
    onExternalChange(fn) {
      window.addEventListener('storage', event => {
        if (event.key !== KEY || !event.newValue) return;
        try { state = loadState(); fn?.(); } catch { /* yoksay */ }
      });
    }
  };
})();

