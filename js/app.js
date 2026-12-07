/* ============================================================
   Platracker — PS5 platinum trophy tracker (PWA)
   Vanilla JS, no build step.
   ============================================================ */

const VERSION = '1.3.0';
const LS_STATE = 'pt.state.v1';     // progress entries {key: {v, t}}
const LS_PREFS = 'pt.prefs.v1';     // device-local prefs (sync url/token etc.)
const DEFAULT_THEME = { a: '#7c8cff', b: '#c56bff', c: '#3fe0d0' };

const GRADE_LABEL = { platinum: 'Platyna', gold: 'Złoto', silver: 'Srebro', bronze: 'Brąz' };
const GRADE_ORDER = { platinum: 0, gold: 1, silver: 2, bronze: 3 };
const CATS = {
  all: 'Wszystkie', story: 'Fabuła', side: 'Postaci', activity: 'Aktywności',
  collect: 'Kolekcje', crime: 'Przestępstwa', misc: 'Różne'
};

/* ---------- Icons ---------- */
const P = {
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  story: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13',
  side: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  activity: 'M5 21V4M5 4h11l-2 4 2 4H5',
  collect: 'M4 7h11v14H4zM9 3h11v14h-5',
  crime: 'M3 9c3-2.2 15-2.2 18 0 0 6-4 9-9 9S3 15 3 9zM7.5 11.5h3M13.5 11.5h3',
  misc: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M15 5l-7 7 7 7',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
  chev: 'M9 5l7 7-7 7',
  x: 'M6 6l12 12M18 6L6 18',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',
  warn: 'M12 3l10 18H2L12 3zM12 10v4M12 17.5h.01',
  map: 'M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14'
};
const icon = (name, cls = '') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${P[name]}"/></svg>`;

/* ---------- Utils ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const now = () => Date.now();
const haptic = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

/* ---------- Persistent state ---------- */
const store = {
  entries: JSON.parse(localStorage.getItem(LS_STATE) || '{}'),
  prefs: Object.assign({ syncUrl: '', token: '', spoilers: true, lastSync: 0 }, JSON.parse(localStorage.getItem(LS_PREFS) || '{}')),
  get(k) { const e = this.entries[k]; return e ? e.v : undefined; },
  set(k, v) { this.entries[k] = { v, t: now() }; this.save(); sync.schedule(); },
  save() { localStorage.setItem(LS_STATE, JSON.stringify(this.entries)); },
  savePrefs() { localStorage.setItem(LS_PREFS, JSON.stringify(this.prefs)); },
  merge(remote) {
    let changed = false;
    for (const [k, e] of Object.entries(remote || {})) {
      const l = this.entries[k];
      if (!l || (e && e.t > l.t)) { this.entries[k] = e; changed = true; }
    }
    if (changed) this.save();
    return changed;
  }
};
const tKey = (g, t) => `${g}:t:${t}`;
const sKey = (g, t, s) => `${g}:s:${t}:${s}`;

/* ---------- Games data ---------- */
const games = new Map();   // id -> game json
let gameOrder = [];

async function loadGames() {
  const idx = await fetchJSON('data/games.json');
  gameOrder = [];
  await Promise.all(idx.games.map(async (g) => {
    try {
      const data = await fetchJSON(g.file);
      games.set(data.id, data);
    } catch (e) { console.warn('Nie udało się wczytać', g.file, e); }
  }));
  gameOrder = idx.games.map((g) => g.id).filter((id) => games.has(id));
}
async function fetchJSON(url) {
  const r = await fetch(url, { cache: 'no-cache' });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

/* ---------- Progress logic ---------- */
function stepVal(g, t, s) { return store.get(sKey(g.id, t.id, s.id)) || 0; }
function stepFrac(s, v) { return s.n ? clamp((v || 0) / s.n, 0, 1) : (v ? 1 : 0); }

function trophyFrac(g, t) {
  if (!t.steps || !t.steps.length) return null;
  const fr = t.steps.map((s) => ({ s, f: stepFrac(s, stepVal(g, t, s)) }));
  if (t.need) {
    const pool = fr.filter((x) => !x.s.x).map((x) => x.f).sort((a, b) => b - a).slice(0, t.need);
    return clamp(pool.reduce((a, b) => a + b, 0) / t.need, 0, 1);
  }
  const act = fr.filter((x) => !x.s.o);
  let f = act.reduce((a, x) => a + x.f, 0) / (act.length || 1);
  if (t.doneBy && t.doneBy.every((id) => fr.find((x) => x.s.id === id)?.f >= 1)) f = 1;
  return f;
}
function derivedDone(g, t) {
  if (t.grade === 'platinum') return g.trophies.filter((x) => x.grade !== 'platinum').every((x) => trophyDone(g, x));
  const f = trophyFrac(g, t);
  return f !== null && f >= 1;
}
function trophyDone(g, t) {
  const m = store.get(tKey(g.id, t.id));
  if (m === 1 || m === true) return true;
  if (m === 0 || m === false) return false;
  return derivedDone(g, t);
}
function gameStats(g) {
  const base = g.trophies.filter((t) => t.grade !== 'platinum');
  let sum = 0, done = 0;
  const grades = { platinum: [0, 0], gold: [0, 0], silver: [0, 0], bronze: [0, 0] };
  for (const t of g.trophies) {
    const d = trophyDone(g, t);
    grades[t.grade][1]++; if (d) grades[t.grade][0]++;
  }
  for (const t of base) {
    const d = trophyDone(g, t);
    if (d) { done++; sum += 1; } else sum += (trophyFrac(g, t) || 0) * 0.95;
  }
  const plat = g.trophies.find((t) => t.grade === 'platinum');
  const platDone = plat ? trophyDone(g, plat) : false;
  const pct = platDone ? 1 : sum / (base.length || 1);
  return { pct, done, total: base.length, grades, platDone };
}
const doneSet = (g) => new Set(g.trophies.filter((t) => trophyDone(g, t)).map((t) => t.id));

/* ---------- Theme ---------- */
function applyTheme(th = DEFAULT_THEME) {
  const r = document.documentElement.style;
  r.setProperty('--a', th.a); r.setProperty('--b', th.b); r.setProperty('--c', th.c);
}

/* ---------- Components ---------- */
function ring(pct, size = 120, stroke = 10, label = '', grad = 'rg') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}">
      <defs><linearGradient id="${grad}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="var(--a)"/><stop offset="100%" stop-color="var(--b)"/></linearGradient></defs>
      <circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/>
      <circle class="bar" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="url(#${grad})" stroke-width="${stroke}"
        stroke-dasharray="${c}" stroke-dashoffset="${c}" data-off="${c * (1 - pct)}"/>
    </svg>
    <div class="label">${label}</div>
  </div>`;
}
function animateRings(root = document) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('.ring .bar', root).forEach((b) => b.setAttribute('stroke-dashoffset', b.dataset.off));
  }));
}

function medal(t, { locked = false } = {}) {
  const glyph = t.grade === 'platinum' ? 'trophy' : (locked ? 'lock' : (t.cat || 'misc'));
  const img = t.icon ? `<img src="${esc(t.icon)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  return `<div class="medal ${t.grade} ${locked ? 'locked' : ''}"><div class="m-bg"></div>${icon(glyph, 'glyph')}${locked ? '' : img}</div>`;
}

const PALM = `<svg viewBox="0 0 100 120" fill="#12061f"><path d="M52 120c2-30 0-52-6-70l4-1c7 20 8 42 6 71z"/><path d="M48 48c-10-14-28-18-44-12 16-2 30 4 40 16zM50 46c-2-16-14-28-30-32 14 6 22 18 26 33zM52 46c6-14 20-22 36-22-14 4-26 12-32 24zM53 49c14-6 30-2 42 10-14-6-28-8-40-6zM47 50c-14 0-28 10-34 24 8-12 20-18 34-20z"/></svg>`;

function cover(g) {
  const th = g.theme || DEFAULT_THEME;
  const gen = `<div class="gen-cover" style="--ga:${th.a};--gb:${th.b};--gc:${th.c}">
      <div class="sky"></div><div class="sun"></div><div class="sea"></div>
      <div class="palm l">${PALM}</div><div class="palm r">${PALM}</div>
      <div class="word"><small>${esc(g.platform || 'PS5')}</small>${esc(g.short || g.title)}</div>
    </div>`;
  const img = g.cover ? `<img src="${esc(g.cover)}" alt="" onerror="this.remove()" style="position:absolute;inset:0">` : '';
  return gen + img + '<div class="shine"></div>';
}

/* ---------- Router ---------- */
let current = { view: 'home', gameId: null };
let navDir = 'fwd';
function go(hash) { navDir = 'fwd'; location.hash = hash; }
window.addEventListener('hashchange', () => route());
function route() {
  const m = location.hash.match(/^#\/g\/([\w-]+)/);
  closeSheet(true);
  if (m && games.has(m[1])) { current = { view: 'game', gameId: m[1] }; renderGame(m[1]); }
  else { current = { view: 'home', gameId: null }; renderHome(); }
  navDir = 'back';
}

/* ---------- Navbar scroll behavior ---------- */
function bindNavbar() {
  const nb = $('.navbar');
  if (!nb) return;
  const on = () => nb.classList.toggle('scrolled', window.scrollY > 36);
  window.onscroll = on; on();
}

/* ---------- Home ---------- */
function renderHome() {
  applyTheme(DEFAULT_THEME);
  const list = gameOrder.map((id) => games.get(id));
  let earned = 0, plats = 0;
  list.forEach((g) => { const s = gameStats(g); earned += s.done + (s.platDone ? 1 : 0); plats += s.platDone ? 1 : 0; });
  const inProgress = list.filter((g) => { const s = gameStats(g); return s.pct > 0 && !s.platDone; }).length;

  $('#app').innerHTML = `
  <section class="view ${navDir === 'back' ? 'back-anim' : ''}">
    <nav class="navbar">
      <div style="width:40px"></div>
      <div class="nav-title">Platracker</div>
      <button class="icon-btn glass pressable" id="btn-settings" aria-label="Ustawienia">${icon('gear')}</button>
    </nav>
    <h1 class="large-title">Platracker</h1>
    <p class="subtitle">Twoja droga do platyn na PS5</p>

    <div class="stats-row">
      <div class="stat glass"><div class="v">${plats}</div><div class="k">Platyny</div></div>
      <div class="stat glass"><div class="v">${earned}</div><div class="k">Trofea</div></div>
      <div class="stat glass"><div class="v">${inProgress}</div><div class="k">W trakcie</div></div>
    </div>

    <div class="section-h"><h2>Gry</h2><button class="sync-pill glass" id="sync-pill" data-s="idle"><span class="sync-dot"></span><span class="sync-txt">Lokalnie</span></button></div>
    <div class="games">
      ${list.map((g) => {
        const s = gameStats(g);
        return `<button class="game-tile pressable" data-go="${g.id}">
          <div class="cover">${cover(g)}
            ${s.platDone
              ? `<div class="ring-badge mini-ring plat" aria-label="Platyna zdobyta">${ring(1, 46, 4, '<span class="plat-ico"></span>', 'rg-' + g.id)}</div>`
              : `<div class="ring-badge mini-ring">${ring(s.pct, 36, 4, `${Math.round(s.pct * 100)}`, 'rg-' + g.id)}</div>`}
          </div>
          <div class="tile-title">${esc(g.title)}</div>
          <div class="tile-sub">${s.done}/${s.total} trofeów · ${Math.round(s.pct * 100)}%</div>
        </button>`;
      }).join('')}
      <button class="game-tile add-tile pressable" id="btn-add">
        <div class="cover"><div class="plus glass">+</div></div>
        <div class="tile-title">Dodaj grę</div>
        <div class="tile-sub">na życzenie</div>
      </button>
    </div>
  </section>`;
  $$('[data-go]').forEach((b) => b.onclick = () => { haptic(); go('#/g/' + b.dataset.go); });
  $('#btn-settings').onclick = openSettings;
  $('#btn-add').onclick = openAddGame;
  $('#sync-pill').onclick = () => sync.now(true);
  sync.paint();
  animateRings();
  bindNavbar();
  window.scrollTo(0, 0);
}

/* ---------- Game view ---------- */
const ui = { filter: 'todo', cat: 'all', roadmapOpen: false };

function renderGame(id) {
  const g = games.get(id);
  applyTheme(g.theme);
  const s = gameStats(g);
  $('#app').innerHTML = `
  <section class="view ${navDir === 'back' ? 'back-anim' : ''}">
    <nav class="navbar">
      <button class="icon-btn glass pressable" id="btn-back" aria-label="Wstecz">${icon('back')}</button>
      <div class="nav-title">${esc(g.title)}</div>
      <button class="sync-pill glass" id="sync-pill" data-s="idle"><span class="sync-dot"></span><span class="sync-txt">Lokalnie</span></button>
    </nav>

    <div class="hero">
      <div class="cover">${cover(g)}</div>
      <div>
        <span class="platform">${esc(g.platform || 'PS5')}</span>
        <h1 style="margin-top:8px">${esc(g.title)}</h1>
        <div class="tile-sub" id="hero-sub" style="margin:0">${s.done} z ${s.total} trofeów</div>
      </div>
    </div>

    <div class="hero-ring-wrap glass" id="ring-wrap">${ringBlock(g, s)}</div>

    ${g.meta ? `<div class="meta-chips">${g.meta.map((m) => `<div class="meta-chip glass"><div class="v">${esc(m.v)}</div><div class="k">${esc(m.k)}</div></div>`).join('')}</div>` : ''}


    ${g.roadmap ? `<div class="disclosure glass ${ui.roadmapOpen ? 'open' : ''}" id="roadmap">
      <button>${icon('map', 'chev-l')}<span style="flex:1;text-align:left;margin-left:10px">Roadmapa do platyny</span>${icon('chev', 'chev')}</button>
      <div class="content"><div>
        ${g.roadmap.map((r, i) => `<div class="road-step"><div class="num">${i + 1}</div><div><h4>${esc(r.title)}</h4><p>${esc(r.body)}</p></div></div>`).join('')}
      </div></div>
    </div>` : ''}

    <div class="segmented glass" id="seg">
      <div class="thumb"></div>
      <button data-f="todo">Do zdobycia</button>
      <button data-f="all">Wszystkie</button>
      <button data-f="done">Zdobyte</button>
    </div>
    <div class="chips" id="chips"></div>
    <div class="trophy-list" id="list"></div>
    ${g.note ? `<div class="note glass bottom">${icon('info')}<div>${esc(g.note)}</div></div>` : ''}
  </section>`;

  $('#btn-back').onclick = () => { navDir = 'back'; history.length > 1 ? history.back() : go('#/'); };
  $('#sync-pill').onclick = () => sync.now(true);
  const rm = $('#roadmap');
  if (rm) $('button', rm).onclick = () => { ui.roadmapOpen = !ui.roadmapOpen; rm.classList.toggle('open', ui.roadmapOpen); haptic(); };
  $$('#seg button').forEach((b) => b.onclick = () => { ui.filter = b.dataset.f; haptic(); paintSeg(); renderList(g); });
  paintSeg();
  renderList(g);
  sync.paint();
  animateRings();
  bindNavbar();
  window.scrollTo(0, 0);
}

function ringBlock(g, s) {
  const pct = Math.round(s.pct * 100);
  return `${ring(s.pct, 132, 12, `${pct}%<small>DO PLATYNY</small>`, 'rg-main')}
    <div class="grades">
      ${['platinum', 'gold', 'silver', 'bronze'].map((gr) => `<div><span class="gdot ${gr}"></span><span class="n"><b>${s.grades[gr][0]}</b>/${s.grades[gr][1]}</span></div>`).join('')}
    </div>`;
}

function paintSeg() {
  const seg = $('#seg'); if (!seg) return;
  const btns = $$('button', seg);
  const i = btns.findIndex((b) => b.dataset.f === ui.filter);
  btns.forEach((b, j) => b.classList.toggle('on', j === i));
  const th = $('.thumb', seg);
  th.style.width = `calc((100% - 6px) / ${btns.length})`;
  th.style.transform = `translateX(${i * 100}%)`;
}

function filteredTrophies(g) {
  return g.trophies
    .filter((t) => ui.cat === 'all' || t.cat === ui.cat)
    .filter((t) => {
      const d = trophyDone(g, t);
      return ui.filter === 'all' || (ui.filter === 'done' ? d : !d);
    })
    .sort((a, b) => {
      // PSN order (as in the data file), platinum always first.
      if (a.grade === 'platinum') return -1; if (b.grade === 'platinum') return 1;
      return 0;
    });
}

function renderChips(g) {
  const counts = {};
  g.trophies.forEach((t) => {
    const d = trophyDone(g, t);
    if (ui.filter === 'all' || (ui.filter === 'done' ? d : !d)) { counts[t.cat] = (counts[t.cat] || 0) + 1; counts.all = (counts.all || 0) + 1; }
  });
  $('#chips').innerHTML = Object.entries({ ...CATS, ...(g.cats || {}) })
    .filter(([k]) => k === 'all' || g.trophies.some((t) => t.cat === k))
    .map(([k, v]) => `<button class="chip ${ui.cat === k ? 'on' : ''}" data-c="${k}">${v}<span class="n">${counts[k] || 0}</span></button>`).join('');
  $$('#chips .chip').forEach((c) => c.onclick = () => { ui.cat = c.dataset.c; haptic(); renderChips(g); renderList(g, true); });
}

function isSpoiler(g, t) { return store.prefs.spoilers && t.hidden && !trophyDone(g, t); }

function rowInner(g, t) {
  const d = trophyDone(g, t);
  const f = trophyFrac(g, t);
  const sp = isSpoiler(g, t);
  const badges = [
    t.missable ? '<span class="badge miss">Przegapialne</span>' : '',
    t.hidden ? '<span class="badge hid">Ukryte</span>' : '',
    t.verify ? '<span class="badge verify">Do weryfikacji</span>' : ''
  ].join('');
  return `${medal(t, { locked: sp })}
    <div style="min-width:0">
      <div class="t-name ${sp ? 'spoiler' : ''}"><span class="gdot ${t.grade}"></span>${esc(t.name)} ${t.nameEn && t.nameEn !== '?' ? `<span class="t-en">(${esc(t.nameEn)})</span>` : ''}</div>
      <div class="t-desc ${sp ? 'spoiler' : ''}">${esc(t.desc)}</div>
      ${badges ? `<div class="badges">${badges}</div>` : ''}
      ${f !== null && !d ? `<div class="pbar"><i style="width:${Math.round(f * 100)}%"></i></div>` : ''}
    </div>
    <span class="check ${d ? 'on' : ''}" role="checkbox" aria-checked="${d}" data-check>${icon('check')}</span>`;
}

function renderList(g, animate = true) {
  renderChips(g);
  const items = filteredTrophies(g);
  const list = $('#list');
  list.innerHTML = items.length
    ? items.map((t, i) => `<div class="trophy glass pressable ${trophyDone(g, t) ? 'done' : ''}" data-t="${t.id}" style="animation-delay:${animate ? Math.min(i * 22, 400) : 0}ms">${rowInner(g, t)}</div>`).join('')
    : `<div class="empty">${ui.filter === 'done' ? 'Jeszcze nic tutaj. Do dzieła! 🎮' : 'Wszystko zdobyte w tej kategorii 🎉'}</div>`;
  $$('.trophy', list).forEach((row) => {
    const t = g.trophies.find((x) => x.id === row.dataset.t);
    row.onclick = (e) => {
      if (e.target.closest('[data-check]')) { toggleTrophy(g, t, e.target.closest('[data-check]')); return; }
      haptic(); openTrophy(g, t);
    };
  });
}

/* Refresh everything that depends on progress without full re-render */
function refreshGame(g) {
  if (current.view !== 'game') return;
  const s = gameStats(g);
  const sub = $('#hero-sub'); if (sub) sub.textContent = `${s.done} z ${s.total} trofeów`;
  const rw = $('#ring-wrap');
  if (rw) {
    const bar = $('.ring .bar', rw);
    const r = (132 - 12) / 2, c = 2 * Math.PI * r;
    bar.setAttribute('stroke-dashoffset', c * (1 - s.pct));
    $('.ring .label', rw).innerHTML = `${Math.round(s.pct * 100)}%<small>DO PLATYNY</small>`;
    $('.grades', rw).innerHTML = ['platinum', 'gold', 'silver', 'bronze'].map((gr) => `<div><span class="gdot ${gr}"></span><span class="n"><b>${s.grades[gr][0]}</b>/${s.grades[gr][1]}</span></div>`).join('');
  }
  $$('#list .trophy').forEach((row) => {
    const t = g.trophies.find((x) => x.id === row.dataset.t);
    const d = trophyDone(g, t);
    const was = row.classList.contains('done');
    row.classList.toggle('done', d);
    row.innerHTML = rowInner(g, t);
    if (d && !was) $('.check', row)?.classList.add('pop');
  });
  renderChips(g);
}

/* ---------- Mutations ---------- */
function mutate(g, fn) {
  const before = doneSet(g);
  fn();
  const after = doneSet(g);
  const gained = [...after].filter((id) => !before.has(id));
  refreshGame(g);
  refreshSheet(g);
  const plat = gained.map((id) => g.trophies.find((x) => x.id === id)).find((t) => t.grade === 'platinum');
  const rest = gained.map((id) => g.trophies.find((x) => x.id === id)).filter((t) => t.grade !== 'platinum');
  if (rest.length > 2) toast(`Zdobyto ${rest.length} trofea`, '🏆');
  else rest.forEach((t, i) => setTimeout(() => trophyToast(t), i * 500));
  if (plat) setTimeout(() => celebratePlatinum(g, plat), rest.length ? 700 : 0);
}

function toggleTrophy(g, t, el) {
  const wasDone = trophyDone(g, t);
  const want = !wasDone;
  mutate(g, () => {
    // If the wanted value equals the derived state, store "auto" (null) so steps keep driving it.
    store.set(tKey(g.id, t.id), derivedDone(g, t) === want ? null : (want ? 1 : 0));
  });
  haptic(want ? 14 : 6);
  if (want && el) burstAt(el);
}

function setStep(g, t, s, v) {
  mutate(g, () => {
    store.set(sKey(g.id, t.id, s.id), v);
    // steps drive the trophy again
    if (store.get(tKey(g.id, t.id)) !== undefined && store.get(tKey(g.id, t.id)) !== null) store.set(tKey(g.id, t.id), null);
  });
}

/* ---------- Bottom sheet ---------- */
let sheetCtx = null;
function openSheet(html, ctx = {}) {
  closeSheet(true);
  const root = $('#sheet-root');
  root.innerHTML = `<div class="scrim"></div>
    <div class="sheet" role="dialog" aria-modal="true">
      <div class="grab"><i></i></div>
      <button class="close" aria-label="Zamknij">${icon('x')}</button>
      <div class="sheet-body">${html}</div>
    </div>`;
  const scrim = $('.scrim', root), sheet = $('.sheet', root);
  requestAnimationFrame(() => { scrim.classList.add('in'); sheet.classList.add('in'); });
  scrim.onclick = () => closeSheet();
  $('.close', sheet).onclick = () => closeSheet();
  document.body.style.overflow = 'hidden';
  sheetCtx = ctx;
  bindSheetDrag(sheet, scrim);
  return sheet;
}
function closeSheet(instant = false) {
  const root = $('#sheet-root');
  const sheet = $('.sheet', root);
  document.body.style.overflow = '';
  sheetCtx = null;
  if (!sheet) return;
  if (instant) { root.innerHTML = ''; return; }
  sheet.style.transition = ''; sheet.classList.remove('in'); $('.scrim', root).classList.remove('in');
  setTimeout(() => { if (!$('.sheet.in', root)) root.innerHTML = ''; }, 480);
}
function bindSheetDrag(sheet, scrim) {
  const body = $('.sheet-body', sheet);
  let y0 = null, dy = 0, t0 = 0;
  const start = (e) => {
    if (e.target.closest('button, input, .counter') && !e.target.closest('.grab')) return;
    if (body.scrollTop > 0 && !e.target.closest('.grab')) return;
    y0 = e.touches ? e.touches[0].clientY : e.clientY; dy = 0; t0 = now();
    sheet.style.transition = 'none';
  };
  const move = (e) => {
    if (y0 === null) return;
    const y = e.touches ? e.touches[0].clientY : e.clientY;
    dy = Math.max(0, y - y0);
    if (dy > 0) { sheet.style.transform = `translateY(${dy}px)`; scrim.style.opacity = String(1 - dy / 600); if (e.cancelable) e.preventDefault(); }
  };
  const end = () => {
    if (y0 === null) return;
    const v = dy / Math.max(1, now() - t0);
    sheet.style.transition = ''; sheet.style.transform = ''; scrim.style.opacity = '';
    if (dy > 140 || v > .7) closeSheet();
    y0 = null;
  };
  sheet.addEventListener('touchstart', start, { passive: true });
  sheet.addEventListener('touchmove', move, { passive: false });
  sheet.addEventListener('touchend', end);
  $('.grab', sheet).addEventListener('mousedown', (e) => { start(e); const mm = (ev) => move(ev); const mu = () => { end(); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); }; window.addEventListener('mousemove', mm); window.addEventListener('mouseup', mu); });
}

/* ---------- Trophy sheet ---------- */
function guideHTML(blocks = []) {
  return blocks.map((b) => {
    if (typeof b === 'string') return `<p>${esc(b)}</p>`;
    if (b.h) return `<h4>${esc(b.h)}</h4>`;
    if (b.tip) return `<div class="callout tip">${icon('bulb')}<div>${esc(b.tip)}</div></div>`;
    if (b.warn) return `<div class="callout warn">${icon('warn')}<div>${esc(b.warn)}</div></div>`;
    return '';
  }).join('');
}

function stepHTML(g, t, s) {
  const v = stepVal(g, t, s);
  const f = stepFrac(s, v);
  const on = f >= 1;
  const req = s.x ? '<span class="cl-req">Wymaganie</span>' : '';
  if (s.n) {
    return `<div class="cl-item counter-row ${on ? 'on' : ''}" data-s="${s.id}">
      <div style="min-width:0"><div class="cl-t">${req}${esc(s.t)}</div>${s.d ? `<div class="cl-d">${esc(s.d)}</div>` : ''}<div class="cbar"><i style="width:${Math.round(f * 100)}%"></i></div></div>
      <div class="counter"><button data-dec aria-label="Mniej">−</button><button class="val" data-edit style="width:auto;height:auto;background:none">${v}<small>/${s.n}</small></button><button data-inc aria-label="Więcej">+</button></div>
    </div>`;
  }
  return `<button class="cl-item ${on ? 'on' : ''}" data-s="${s.id}">
    <span class="box">${icon('check')}</span>
    <div style="min-width:0"><div class="cl-t">${req}${esc(s.t)}</div>${s.d ? `<div class="cl-d">${esc(s.d)}</div>` : ''}</div>
    <span></span>
  </button>`;
}

function checklistHTML(g, t) {
  if (!t.steps || !t.steps.length) return '';
  const groups = [];
  t.steps.forEach((s) => {
    const name = s.g || '';
    let gr = groups.find((x) => x.name === name);
    if (!gr) groups.push(gr = { name, steps: [] });
    gr.steps.push(s);
  });
  const cnt = (arr) => arr.filter((s) => stepFrac(s, stepVal(g, t, s)) >= 1).length;
  const needTxt = t.need ? ` · wymagane ${t.need}` : '';
  return `<h3>Checklista${needTxt}</h3>` + groups.map((gr) =>
    `<div class="cl-group">
      <div class="cl-group-h"><span>${esc(gr.name || 'Kroki')}</span><span data-cnt="${esc(gr.name)}">${cnt(gr.steps)}/${gr.steps.length}</span></div>
      ${gr.steps.map((s) => stepHTML(g, t, s)).join('')}
    </div>`).join('');
}

function trophyHeadHTML(g, t) {
  const d = trophyDone(g, t);
  return `<div class="t-head">${medal(t)}
      <div>
        <h2>${esc(t.name)}</h2>
        ${t.nameEn && t.nameEn !== '?' ? `<div class="en">${esc(t.nameEn)}</div>` : ''}
        <div class="grade-l"><span class="gdot ${t.grade}"></span>${GRADE_LABEL[t.grade]}${t.hidden ? ' · ukryte' : ''}${t.missable ? ' · <span style="color:#ff8a8e">przegapialne</span>' : ''}</div>
      </div>
    </div>
    <div class="t-desc-big">${esc(t.desc)}</div>
    <button class="big-toggle ${d ? 'on' : ''}" id="big-toggle">${icon('check')}<span>${d ? 'Zdobyte' : 'Oznacz jako zdobyte'}</span></button>`;
}

function openTrophy(g, t) {
  const sheet = openSheet(`
    <div id="th-head">${trophyHeadHTML(g, t)}</div>
    ${t.verify ? `<div class="callout warn">${icon('warn')}<div>Opis tego trofeum różni się między źródłami — zweryfikuj w grze.</div></div>` : ''}
    <div class="guide">
      ${t.guide ? `<h3>Poradnik</h3>${guideHTML(t.guide)}` : ''}
      <div id="cl">${checklistHTML(g, t)}</div>
    </div>`, { gameId: g.id, trophyId: t.id });
  bindTrophySheet(g, t, sheet);
}

function bindTrophySheet(g, t, sheet) {
  $('#big-toggle', sheet).onclick = (e) => toggleTrophy(g, t, e.currentTarget);
  $$('.cl-item', sheet).forEach((row) => {
    const s = t.steps.find((x) => x.id === row.dataset.s);
    if (s.n) {
      const step = (d) => { haptic(5); setStep(g, t, s, clamp(stepVal(g, t, s) + d, 0, s.n)); };
      $('[data-dec]', row).onclick = () => step(-1);
      $('[data-inc]', row).onclick = () => step(+1);
      bindRepeat($('[data-inc]', row), () => step(+1));
      bindRepeat($('[data-dec]', row), () => step(-1));
      $('[data-edit]', row).onclick = () => {
        const v = prompt(`${s.t}\nWpisz wartość (0–${s.n}):`, stepVal(g, t, s));
        if (v === null) return;
        const n = parseInt(v, 10);
        if (!isNaN(n)) setStep(g, t, s, clamp(n, 0, s.n));
      };
    } else {
      row.onclick = () => {
        const on = stepFrac(s, stepVal(g, t, s)) >= 1;
        haptic(on ? 5 : 10);
        setStep(g, t, s, on ? 0 : 1);
      };
    }
  });
}
function bindRepeat(btn, fn) {
  let tm = null, iv = null;
  const stop = () => { clearTimeout(tm); clearInterval(iv); tm = iv = null; };
  btn.addEventListener('touchstart', () => { tm = setTimeout(() => { iv = setInterval(fn, 70); }, 420); }, { passive: true });
  ['touchend', 'touchcancel', 'touchmove'].forEach((ev) => btn.addEventListener(ev, stop));
}

function refreshSheet(g) {
  if (!sheetCtx || sheetCtx.gameId !== g.id || !sheetCtx.trophyId) return;
  const t = g.trophies.find((x) => x.id === sheetCtx.trophyId);
  const sheet = $('#sheet-root .sheet'); if (!sheet) return;
  const d = trophyDone(g, t);
  const bt = $('#big-toggle', sheet);
  bt.classList.toggle('on', d); $('span', bt).textContent = d ? 'Zdobyte' : 'Oznacz jako zdobyte';
  $('.t-head .medal', sheet)?.classList.toggle('pop', d);
  (t.steps || []).forEach((s) => {
    const row = $(`.cl-item[data-s="${CSS.escape(s.id)}"]`, sheet); if (!row) return;
    const v = stepVal(g, t, s), f = stepFrac(s, v);
    row.classList.toggle('on', f >= 1);
    if (s.n) {
      $('[data-edit]', row).innerHTML = `${v}<small>/${s.n}</small>`;
      $('.cbar i', row).style.width = `${Math.round(f * 100)}%`;
    }
  });
  // group counters
  const groups = {};
  (t.steps || []).forEach((s) => { const k = s.g || ''; (groups[k] = groups[k] || []).push(s); });
  $$('[data-cnt]', sheet).forEach((el) => {
    const arr = groups[el.dataset.cnt] || [];
    el.textContent = `${arr.filter((s) => stepFrac(s, stepVal(g, t, s)) >= 1).length}/${arr.length}`;
  });
}

/* ---------- Settings ---------- */
function openSettings() {
  const p = store.prefs;
  const sheet = openSheet(`
    <h2 style="margin:8px 0 18px;font-size:24px">Ustawienia</h2>

    <div class="form-h">Synchronizacja (Google)</div>
    <div class="form-group">
      <div class="form-row"><label>URL</label><input id="s-url" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(p.syncUrl)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="form-row"><label>Token</label><input id="s-token" type="password" placeholder="Twój sekretny token" value="${esc(p.token)}" autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <button class="form-row btn" id="s-save">Zapisz i synchronizuj</button>
    </div>
    <p class="form-cap" id="s-status">${syncStatusText()}</p>

    <div class="form-h">Wyświetlanie</div>
    <div class="form-group">
      <div class="form-row"><span style="flex:1">Ukrywaj nazwy ukrytych trofeów</span><button class="switch ${p.spoilers ? 'on' : ''}" id="s-spoil" aria-label="Spoilery"><i></i></button></div>
    </div>
    <p class="form-cap">Nazwy i opisy ukrytych (fabularnych) trofeów są rozmyte, dopóki ich nie zdobędziesz. Pełny opis zawsze zobaczysz po otwarciu trofeum.</p>

    <div class="form-h">Kopia zapasowa</div>
    <div class="form-group">
      <button class="form-row btn" id="s-export">Eksportuj postęp (plik JSON)</button>
      <button class="form-row btn" id="s-import">Importuj postęp z pliku</button>
    </div>
    <input type="file" id="s-file" accept="application/json,.json" hidden>

    <div class="form-group">
      <button class="form-row btn danger" id="s-reset">Wyczyść postęp na tym urządzeniu</button>
    </div>
    <p class="form-cap" style="text-align:center">Platracker v${VERSION}</p>
  `);
  $('#s-save', sheet).onclick = async () => {
    p.syncUrl = $('#s-url', sheet).value.trim();
    p.token = $('#s-token', sheet).value.trim();
    store.savePrefs();
    await sync.now(true);
    $('#s-status', sheet).textContent = syncStatusText();
  };
  $('#s-spoil', sheet).onclick = (e) => {
    p.spoilers = !p.spoilers; store.savePrefs(); e.currentTarget.classList.toggle('on', p.spoilers); haptic();
    if (current.view === 'game') refreshGame(games.get(current.gameId));
  };
  $('#s-export', sheet).onclick = () => {
    const blob = new Blob([JSON.stringify({ app: 'platyna', version: VERSION, exported: new Date().toISOString(), entries: store.entries }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `platyna-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  $('#s-import', sheet).onclick = () => $('#s-file', sheet).click();
  $('#s-file', sheet).onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      store.merge(j.entries || {}); sync.schedule(); toast('Zaimportowano postęp', '✓'); rerender();
    } catch { toast('Nieprawidłowy plik', '!'); }
  };
  $('#s-reset', sheet).onclick = () => {
    if (!confirm('Na pewno wyczyścić cały postęp na tym urządzeniu? (Dane w Google zostaną nienaruszone, ale przy następnej synchronizacji wrócą.)')) return;
    store.entries = {}; store.save(); closeSheet(); rerender();
  };
}

function openAddGame() {
  openSheet(`
    <h2 style="margin:8px 0 10px;font-size:24px">Dodaj grę</h2>
    <div class="guide">
      <p>Gry dodajemy na życzenie — napisz do Claude'a np. <b>„Dodaj Ghost of Yōtei do trackera”</b>. Claude przygotuje listę trofeów z poradnikami i checklistami i wrzuci ją do repozytorium. Po chwili gra pojawi się tu na wszystkich Twoich urządzeniach.</p>
      <div class="callout tip">${icon('bulb')}<div>Każda gra to jeden plik w folderze <code>data/games/</code> oraz wpis w <code>data/games.json</code>.</div></div>
    </div>`);
}

function rerender() {
  if (current.view === 'game') renderGame(current.gameId); else renderHome();
}

/* ---------- Toasts ---------- */
function trophyToast(t) {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `${medal(t)}<div><div class="k"><span class="gdot ${t.grade}"></span>Zdobyto trofeum · ${GRADE_LABEL[t.grade]}</div><div class="n">${esc(t.name)}</div></div>`;
  root.appendChild(el);
  haptic([10, 40, 10]);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 420); }, 3200);
}
function toast(text, sym = '') {
  const root = $('#toast-root');
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.gridTemplateColumns = '1fr';
  el.innerHTML = `<div class="n" style="text-align:center">${esc(sym ? sym + '  ' : '')}${esc(text)}</div>`;
  root.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 420); }, 2400);
}

/* ---------- Effects: bursts & fireworks ---------- */
const fx = (() => {
  const cv = $('#fx'); const ctx = cv.getContext('2d');
  let parts = [], rockets = [], running = false, dpr = 1, until = 0;
  function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  size(); addEventListener('resize', size);
  const palette = () => {
    const cs = getComputedStyle(document.documentElement);
    return [cs.getPropertyValue('--a').trim(), cs.getPropertyValue('--b').trim(), cs.getPropertyValue('--c').trim(), '#ffffff', '#ffe27a', '#cfe0ff'];
  };
  function spawnBurst(x, y, n = 60, speed = 5, colors = palette(), opts = {}) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + Math.random() * .3;
      const v = speed * (0.5 + Math.random() * 0.7);
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opts.up || 0),
        life: 1, decay: opts.decay || (0.012 + Math.random() * .012), color: colors[(Math.random() * colors.length) | 0],
        size: opts.size || (1.6 + Math.random() * 1.8), g: opts.g ?? .06, trail: opts.trail ?? true, rect: opts.rect
      });
    }
    start();
  }
  function rocket() {
    const x = innerWidth * (0.15 + Math.random() * 0.7);
    rockets.push({ x, y: innerHeight + 10, vx: (Math.random() - .5) * 1.2, vy: -(9 + Math.random() * 4.5), ty: innerHeight * (0.15 + Math.random() * 0.3), color: palette()[(Math.random() * 6) | 0] });
    start();
  }
  function start() { if (!running) { running = true; requestAnimationFrame(tick); } }
  function tick() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = 'lighter';
    rockets = rockets.filter((r) => {
      r.x += r.vx; r.y += r.vy; r.vy += .12;
      ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(r.x, r.y, 2.2, 0, 7); ctx.fill();
      if (r.vy >= -1 || r.y <= r.ty) {
        const cols = Math.random() < .5 ? [r.color, '#fff'] : palette();
        spawnBurst(r.x, r.y, 70 + (Math.random() * 50 | 0), 4.2 + Math.random() * 2.5, cols, { g: .045 });
        return false;
      }
      return true;
    });
    parts = parts.filter((p) => {
      p.vx *= .985; p.vy = p.vy * .985 + p.g; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) return false;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      if (p.rect) { ctx.fillRect(p.x, p.y, p.size * 2, p.size); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (0.6 + p.life * 0.6), 0, 7); ctx.fill(); }
      return true;
    });
    ctx.globalAlpha = 1;
    if (now() < until && Math.random() < .06) rocket();
    if (parts.length || rockets.length || now() < until) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  return {
    burst(x, y) { spawnBurst(x, y, 26, 3.2, palette(), { decay: .03, size: 2, g: .12, up: 1.2 }); },
    show(ms = 6000) { until = now() + ms; for (let i = 0; i < 4; i++) setTimeout(rocket, i * 260); start(); }
  };
})();
function burstAt(el) {
  const r = el.getBoundingClientRect();
  fx.burst(r.left + r.width / 2, r.top + r.height / 2);
}
function celebratePlatinum(g, t) {
  fx.show(7000);
  haptic([20, 60, 20, 60, 40]);
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.innerHTML = `<div class="card glass">${medal(t)}<h2>PLATYNA!</h2><p>${esc(g.title)}<br><b>${esc(t.name)}</b></p><button class="big-toggle" style="margin:0">Świetnie! 🏆</button></div>`;
  document.body.appendChild(el);
  const close = () => { el.style.transition = 'opacity .4s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 400); };
  $('button', el).onclick = close;
  el.onclick = (e) => { if (e.target === el) close(); };
}

/* ---------- Sync with Google Apps Script ---------- */
const sync = {
  state: 'idle', timer: null, busy: false, err: '',
  schedule() { clearTimeout(this.timer); if (store.prefs.syncUrl) this.timer = setTimeout(() => this.now(), 1500); },
  paint() {
    const pill = $('#sync-pill'); if (!pill) return;
    const has = !!store.prefs.syncUrl;
    const s = !has ? 'idle' : this.state;
    pill.dataset.s = s;
    $('.sync-txt', pill).textContent = !has ? 'Lokalnie' : s === 'busy' ? 'Synchronizuję…' : s === 'err' ? 'Błąd synchr.' : 'Zsynchronizowano';
  },
  async now(manual = false) {
    const { syncUrl, token } = store.prefs;
    if (!syncUrl) { if (manual) openSettings(); return; }
    if (this.busy) return;
    this.busy = true; this.state = 'busy'; this.paint();
    try {
      const res = await fetch(syncUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },  // avoids CORS preflight
        body: JSON.stringify({ token, data: store.entries }),
        redirect: 'follow'
      });
      const j = await res.json();
      if (!j.ok) throw new Error(j.error || 'Błąd serwera');
      const changed = store.merge(j.data);
      store.prefs.lastSync = now(); store.savePrefs();
      this.state = 'ok'; this.err = '';
      if (changed) rerenderSoft();
      if (manual) toast('Zsynchronizowano', '✓');
    } catch (e) {
      this.state = 'err'; this.err = String(e.message || e);
      if (manual) toast('Błąd synchronizacji: ' + this.err, '!');
    } finally {
      this.busy = false; this.paint();
    }
  }
};
function syncStatusText() {
  const p = store.prefs;
  if (!p.syncUrl) return 'Bez synchronizacji postęp zapisuje się tylko na tym urządzeniu. Instrukcja konfiguracji jest w pliku README w repozytorium.';
  if (sync.state === 'err') return 'Ostatnia synchronizacja nie powiodła się: ' + sync.err;
  return p.lastSync ? `Ostatnia synchronizacja: ${new Date(p.lastSync).toLocaleString('pl-PL')}` : 'Jeszcze nie synchronizowano.';
}
function rerenderSoft() {
  if (current.view === 'game') { const g = games.get(current.gameId); refreshGame(g); refreshSheet(g); }
  else if (!sheetCtx) renderHome();
}

/* ---------- Boot ---------- */
async function boot() {
  try { await loadGames(); }
  catch (e) {
    $('#app').innerHTML = `<section class="view"><h1 class="large-title">Platracker</h1><p class="subtitle">Nie udało się wczytać danych gier. Sprawdź połączenie i odśwież.</p></section>`;
    return;
  }
  route();
  sync.now();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync.now(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
boot();
