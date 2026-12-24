/* mnv — site behaviour. Vanilla JS, no framework.
   One persistent shell (loader, transition panels, cursor, grid guides); each page lives in #app and is swapped on navigation. */
(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
const DPR = Math.min(2, devicePixelRatio || 1);
const root = document.documentElement;
const wait = ms => new Promise(r => setTimeout(r, ms));
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------- shared ticker: one rAF for everything ---------- */
const tickers = new Set();
let lenis = null;
function frame(t) { if (lenis) lenis.raf(t); tickers.forEach(f => f(t)); requestAnimationFrame(frame); }
if (!RM && window.Lenis) lenis = new Lenis({ lerp: .1, smoothWheel: true });
requestAnimationFrame(frame);
const scrollY = () => lenis ? lenis.scroll : window.scrollY;

/* ---------- per-page lifecycle ---------- */
let page = null;   // { ac: AbortController, obs: [], ticks: [] }
function pageScope() {
  const s = { ac: new AbortController(), obs: [], ticks: [] };
  s.on = (el, ev, fn, o = {}) => el.addEventListener(ev, fn, { ...o, signal: s.ac.signal });
  s.tick = fn => { tickers.add(fn); s.ticks.push(fn); };
  s.io = (fn, opt) => { const o = new IntersectionObserver(fn, opt); s.obs.push(o); return o; };
  return s;
}
function teardown() { if (!page) return; page.ac.abort(); page.obs.forEach(o => o.disconnect()); page.ticks.forEach(f => tickers.delete(f)); page = null; }

/* ---------- shell: clock, grid guides, cursor ---------- */
function clocks() { const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); $$('[data-clock]').forEach(el => el.textContent = f.format(new Date())); }
setInterval(clocks, 10000);
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(e.target.tagName)) root.classList.toggle('show-grid'); });

const cur = $('.cursor'), curLabel = cur && $('b', cur);
const ptr = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, in: false };
addEventListener('pointermove', e => { ptr.vx = e.clientX - ptr.x; ptr.x = e.clientX; ptr.y = e.clientY; ptr.in = true; }, { passive: true });
if (FINE && cur && !RM) {
  root.classList.add('has-cursor');
  const c = { x: ptr.x, y: ptr.y };
  tickers.add(() => { c.x = lerp(c.x, ptr.x, .22); c.y = lerp(c.y, ptr.y, .22); cur.style.transform = `translate3d(${c.x}px,${c.y}px,0)`; });
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('[data-cursor]');
    cur.classList.toggle('big', !!t);
    if (t) curLabel.textContent = t.dataset.cursor;
    cur.classList.toggle('inv', !!e.target.closest('.dark') && !t);
  });
}

/* ---------- transition panels ---------- */
const panels = $$('.panels i');
function panelsTo(cover, { origin = cover ? 'bottom' : 'top', dur = 700 } = {}) {
  if (RM) return Promise.resolve();
  const n = panels.length;
  return Promise.all(panels.map((p, i) => {
    const d = (cover ? i : (n - 1 - i)) * 32;
    p.style.transformOrigin = origin;
    return p.animate([{ transform: `scaleY(${cover ? 0 : 1})` }, { transform: `scaleY(${cover ? 1 : 0})` }],
      { duration: dur, delay: d, easing: 'cubic-bezier(.77,0,.18,1)', fill: 'forwards' }).finished;
  }));
}

/* ---------- reveals ---------- */
function splitText(el) {
  if (el.dataset.split === 'done') return;
  let i = 0, wi = 0;
  const byWord = el.textContent.trim().length > 36;   // long lines rise word by word so they finish quickly
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(part => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.append(' '); return; }
        const w = document.createElement('span'); w.className = 'sw';
        [...part].forEach(ch => { const c = document.createElement('span'); c.className = 'sc'; c.textContent = ch; c.style.setProperty('--i', byWord ? wi * 3 : i++); w.append(c); }); wi++;
        frag.append(w);
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1 && !n.classList.contains('nosplit')) walk(n);
  });
  walk(el); el.dataset.split = 'done';
}
function reveals(s, scope) {
  $$('.split', scope).forEach(splitText);
  const io = s.io(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15, rootMargin: '0px 0px -5% 0px' });
  $$('.split, .fade, .line-in, .sk', scope).forEach(el => { if (!el.closest('[data-intro]')) io.observe(el); });
}
const playIntro = scope => $$('[data-intro] .split, [data-intro] .fade, [data-intro] .line-in, [data-intro].split, [data-intro].fade', scope).forEach(el => el.classList.add('in'));

/* ---------- magnetic buttons ---------- */
function magnets(s, scope) {
  if (!FINE || RM) return;
  $$('.btn, [data-mag]', scope).forEach(el => {
    s.on(el, 'pointermove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .22}px, ${(e.clientY - r.top - r.height / 2) * .3}px)`; });
    s.on(el, 'pointerleave', () => { el.animate([{ transform: el.style.transform || 'none' }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)' }); el.style.transform = ''; });
  });
}

/* =========================== HOME =========================== */
function kineticName(s, scope) {
  const name = $('.name', scope); if (!name) return;
  const rows = $$('.row', name);
  const REST = 86, MIN = 62, MAX = 125;
  rows.forEach(r => { if (!r.dataset.done) { r.innerHTML = [...r.textContent.trim()].map(c => `<span class="ch">${c}</span>`).join(''); r.dataset.done = 1; } });
  const chars = rows.map(r => $$('.ch', r).map(el => ({ el, w: REST, t: REST })));
  // size each row so it spans the full width at the resting width
  const measure = txt => {
    const m = document.createElement('span');
    m.style.cssText = `position:absolute;visibility:hidden;white-space:nowrap;font-size:100px;font-weight:850;letter-spacing:-.02em;font-variation-settings:"wdth" ${REST};text-transform:uppercase`;
    m.textContent = txt; name.append(m); const w = m.getBoundingClientRect().width; m.remove(); return w;
  };
  // wide screens: one line, both words share the width; tall screens: two stacked lines, each full width
  const fit = () => {
    const W = name.clientWidth, one = innerWidth / innerHeight > 1.05, ws = rows.map(r => measure(r.textContent));
    name.classList.toggle('one', one);
    if (one) { const gap = W * .025, fs = (W - gap) / ws.reduce((a, b) => a + b, 0) * 100 * .99; rows.forEach((r, i) => { r.style.fontSize = fs + 'px'; r.style.width = (ws[i] * fs / 100) + 'px'; }); }
    else rows.forEach((r, i) => { r.style.fontSize = (W / ws[i] * 100 * .985) + 'px'; r.style.width = ''; });
  };
  fit();
  s.on(window, 'resize', fit);
  if (document.fonts) document.fonts.ready.then(fit);
  let hover = 0;
  const hero = name.closest('.hero') || name;
  s.on(hero, 'pointerenter', () => hover = 1); s.on(hero, 'pointerleave', () => hover = 0);
  let hk = 0;
  s.tick(t => {
    hk = lerp(hk, hover && FINE ? 1 : 0, .06);
    const rect = name.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > innerHeight) return;
    chars.forEach((row, ri) => {
      const raw = row.map((c, i) => {
        const r = c.el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const near = Math.exp(-Math.pow((ptr.x - cx) / (rect.width * .16), 2)) * Math.exp(-Math.pow((ptr.y - cy) / (rect.height * 1.1), 2));
        const wave = RM ? 0 : Math.sin(t / 1300 + i * .9 + ri * 1.7) * 16;
        return lerp(REST + wave, MIN + (MAX - MIN) * near, hk);
      });
      const shift = REST - raw.reduce((a, b) => a + b, 0) / raw.length;     // keep the row's total width steady
      row.forEach((c, i) => { c.t = clamp(raw[i] + shift, MIN, MAX); c.w = lerp(c.w, c.t, .14); c.el.style.setProperty('--w', c.w.toFixed(1)); });
    });
  });
}

// Hairline graph: drifting nodes, edges to near neighbours, red packets hopping node to node.
function graph(s, scope) {
  const cv = $('#graph', scope); if (!cv) return;
  const g = cv.getContext('2d'); let W = 0, H = 0, nodes = [], packets = [];
  const size = () => {
    const r = cv.getBoundingClientRect(); W = r.width; H = r.height;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0);
    const n = Math.round(clamp(W * H / 15000, 36, 110));
    nodes = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18, nb: [] }));
    packets = Array.from({ length: 4 }, () => ({ a: (Math.random() * n) | 0, b: 0, t: 1 }));
  };
  size(); s.on(window, 'resize', size);
  let vis = true; s.io(es => vis = es[0].isIntersecting).observe(cv);
  s.tick(() => {
    if (!vis || !W) return;
    const R = Math.min(170, W * .16), R2 = R * R;
    const r = cv.getBoundingClientRect(), mx = ptr.x - r.left, my = ptr.y - r.top;
    g.clearRect(0, 0, W, H);
    for (const p of nodes) { if (!RM) { p.x += p.vx; p.y += p.vy; } if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; p.nb.length = 0; }
    g.lineWidth = 1;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
      if (d2 > R2) continue;
      a.nb.push(j); b.nb.push(i);
      const hot = Math.hypot((a.x + b.x) / 2 - mx, (a.y + b.y) / 2 - my) < 150;
      g.strokeStyle = hot ? `rgba(255,61,23,${.75 * (1 - d2 / R2)})` : `rgba(17,18,20,${.16 * (1 - d2 / R2)})`;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    for (const p of nodes) {
      const hot = Math.hypot(p.x - mx, p.y - my) < 150;
      g.fillStyle = hot ? '#ff3d17' : 'rgba(17,18,20,.5)';
      g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    for (const k of packets) {               // a packet hops along edges, like money moving between accounts
      if (k.t >= 1) { const nb = nodes[k.a].nb; if (!nb.length) { k.a = (Math.random() * nodes.length) | 0; continue; } k.b = nb[(Math.random() * nb.length) | 0]; k.t = 0; }
      const a = nodes[k.a], b = nodes[k.b];
      k.t += RM ? 1 : .012;
      const x = lerp(a.x, b.x, k.t), y = lerp(a.y, b.y, k.t);
      g.strokeStyle = 'rgba(255,61,23,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x, y); g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#ff3d17'; g.beginPath(); g.arc(x, y, 3, 0, 6.283); g.fill();
      if (k.t >= 1) k.a = k.b;
    }
  });
}

// Work rows: a poster follows the cursor and tilts with its speed.
function followPreview(s, scope) {
  const list = $('[data-follow]', scope), box = $('.follow', scope); if (!list || !box || !FINE) return;
  const stack = $('.stack', box), rows = $$('.row-l', list);
  rows.forEach((r, i) => { const p = $('.thumb .poster', r); if (p) { const d = document.createElement('div'); d.append(p.cloneNode(true)); d.dataset.i = i; stack.append(d); } });
  const items = $$('.stack > div', box);
  const st = { x: ptr.x, y: ptr.y, rot: 0, on: false };
  let cur = -1;
  rows.forEach((r, i) => s.on(r, 'pointerenter', () => {
    st.on = true; box.classList.add('on');
    if (cur === i) return;
    items.forEach(el => el.classList.remove('was'));
    if (cur >= 0) { items[cur].classList.remove('on'); items[cur].classList.add('was'); }
    items[i].classList.add('on'); cur = i;
  }));
  s.on(list, 'pointerleave', () => { st.on = false; box.classList.remove('on'); });
  s.tick(() => {
    st.x = lerp(st.x, ptr.x, .14); st.y = lerp(st.y, ptr.y, .14);
    st.rot = lerp(st.rot, clamp((ptr.x - st.x) * .06, -12, 12), .12);
    box.style.transform = `translate3d(${st.x + 26}px, ${st.y - box.offsetHeight / 2}px, 0) rotate(${st.rot}deg)`;
  });
}

// Statement: words light up as the paragraph scrolls through the screen.
function statement(s, scope) {
  const p = $('[data-lit]', scope); if (!p) return;
  if (!p.dataset.done) {
    p.innerHTML = p.innerHTML.replace(/(<[^>]+>)|([^\s<]+)/g, (m, tag, word) => tag ? tag : `<span class="wd">${word}</span>`);
    $$('.r', p).forEach(r => $$('.wd', r).forEach(w => w.classList.add('r')));
    p.dataset.done = 1;
  }
  const ws = $$('.wd', p);
  s.tick(() => {
    const r = p.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const prog = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35));
    const n = Math.round(prog * ws.length * 1.05);
    ws.forEach((w, i) => w.classList.toggle('lit', i < n || RM));
  });
}

/* =========================== WORK INDEX =========================== */
function workIndex(s, scope) {
  const wrap = $('[data-index]', scope); if (!wrap) return;
  const chips = $$('.chip', wrap), views = $$('.views button', wrap), items = $$('[data-th]', wrap);
  const setView = v => { wrap.classList.toggle('gv', v === 'grid'); views.forEach(b => b.classList.toggle('on', b.dataset.v === v)); store.set('mnv-view', v); if (lenis) lenis.resize(); };
  setView(store.get('mnv-view') || 'list');
  views.forEach(b => s.on(b, 'click', () => setView(b.dataset.v)));
  chips.forEach(c => s.on(c, 'click', () => {
    chips.forEach(x => x.classList.toggle('on', x === c));
    const f = c.dataset.f;
    items.forEach(it => it.classList.toggle('hide', f !== 'all' && !it.dataset.th.split(' ').includes(f)));
    if (lenis) lenis.resize();
  }));
}

/* =========================== page init + router =========================== */
function initPage(first) {
  teardown(); page = pageScope();
  const app = $('#app'), s = page;
  clocks(); reveals(s, app); magnets(s, app);
  const here = location.pathname;
  $$('.nav a.l', app).forEach(a => { const k = a.dataset.k; a.classList.toggle('on', (k === 'work' && /\/work\//.test(here)) || (k === 'lab' && /\/model\//.test(here)) || (k !== 'work' && k !== 'lab' && here.endsWith(k + '.html'))); });
  kineticName(s, app); graph(s, app); followPreview(s, app); statement(s, app); workIndex(s, app);
  const labHost = $('[data-lab]', app);          // the Lab's code loads only when the Lab is open
  if (labHost) loadLab(labHost.dataset.labSrc).then(() => { if (page === s && window.mnvLab) window.mnvLab(s, app); });
  $$('a[href^="#"]', app).forEach(a => s.on(a, 'click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { duration: 1.4 }) : t.scrollIntoView({ behavior: 'smooth' }); }));
  // nav text takes the colour of whatever section sits under it
  const nav = $('.nav', app), tones = $$('[data-tone]', app);
  if (nav) s.tick(() => { let t = ''; for (const el of tones) { const r = el.getBoundingClientRect(); if (r.top <= 34 && r.bottom > 34) t = el.dataset.tone; } if (nav.dataset.t !== t) { nav.dataset.t = t; nav.style.setProperty('--tone', t || 'var(--ink)'); } });
  if (!first) playIntro(app);
}

let labLoad = null;
function loadLab(src) {
  if (!labLoad) labLoad = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = new URL(src, location.href).href; sc.onload = res; sc.onerror = rej; document.head.append(sc); });
  return labLoad;
}
let busy = false, shown = location.href, pending = null;
const isInternal = a => a && a.href && a.origin === location.origin && !a.target && !a.hasAttribute('download') && !a.dataset.hard
  && !(a.pathname === location.pathname && a.hash) && /\/(?:index\.html)?$|\.html$/.test(a.pathname);
async function go(url, push = true) {
  if (busy) { pending = { url, push }; return; } busy = true;
  try {
    const [html] = await Promise.all([fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }), panelsTo(true)]);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const next = doc.getElementById('app'); if (!next) throw new Error('no app');
    if (push) history.pushState({}, '', url);
    document.title = doc.title;
    $('#app').replaceWith(document.importNode(next, true));
    if (lenis) lenis.scrollTo(0, { immediate: true }); else window.scrollTo(0, 0);
    initPage(false);
    await wait(60);
    await panelsTo(false);
    shown = url;
  } catch (e) { location.href = url; }
  busy = false;
  if (pending) { const p = pending; pending = null; go(p.url, p.push); }                 // a click made mid-transition
  else if (location.href.split('#')[0] !== shown.split('#')[0]) go(location.href, false);   // Back/Forward pressed mid-transition
}
if (!RM) {
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    if (!isInternal(a)) return;
    e.preventDefault(); if (a.href !== location.href) go(a.href);
  });
  addEventListener('popstate', () => go(location.href, false));
}

/* ---------- first load: counter in steps, then the panels lift ---------- */
async function boot() {
  initPage(true);
  const loader = $('.loader');
  let seen = false; try { seen = sessionStorage.getItem('mnv-seen') === '1'; } catch (e) {}
  if (RM || !loader) { loader && loader.remove(); root.classList.add('loaded'); playIntro($('#app')); return; }
  if (seen) { loader.remove(); panels.forEach(p => p.style.transform = 'scaleY(1)'); root.classList.add('loaded'); await panelsTo(false, { dur: 650 }); playIntro($('#app')); return; }
  const count = $('.count', loader), fonts = document.fonts ? Promise.race([document.fonts.ready, wait(2500)]) : Promise.resolve();
  let done = false; fonts.then(() => done = true);
  for (let i = 0; i <= 14; i++) {                          // 14 steps, like a film counter
    if (i === 13 && !done) await fonts;
    count.textContent = String(Math.round(i / 14 * 100)).padStart(3, '0');
    await wait(i === 14 ? 260 : 70 + Math.random() * 60);
  }
  try { sessionStorage.setItem('mnv-seen', '1'); } catch (e) {}
  panels.forEach(p => p.style.transform = 'scaleY(1)');
  root.classList.add('loaded');
  loader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
  await panelsTo(false, { dur: 900 });
  loader.remove();
  playIntro($('#app'));
}
boot();
})();
