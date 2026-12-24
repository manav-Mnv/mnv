/* Design #2 — behaviour. One rAF ticker, per-page scopes torn down on navigation, a fetch-and-swap router with an iris transition. */
(() => {
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const root = document.documentElement, RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- ticker + smooth scroll ---------- */
const tickers = new Set();
let lenis = null;
if (!RM && window.Lenis) { lenis = new Lenis({ lerp: .09, smoothWheel: true }); }
(function frame(t) { if (lenis) lenis.raf(t); tickers.forEach(f => f(t)); requestAnimationFrame(frame); })(0);

/* ---------- per-page scope ---------- */
let page = null;
function scope() {
  const s = { ac: new AbortController(), obs: [], ticks: [] };
  s.on = (el, ev, fn, o = {}) => el && el.addEventListener(ev, fn, { ...o, signal: s.ac.signal });
  s.tick = fn => { tickers.add(fn); s.ticks.push(fn); };
  s.io = (fn, opt) => { const o = new IntersectionObserver(fn, opt); s.obs.push(o); return o; };
  return s;
}
const teardown = () => { if (!page) return; page.ac.abort(); page.obs.forEach(o => o.disconnect()); page.ticks.forEach(f => tickers.delete(f)); page = null; };

/* ---------- global: pointer glow + clock ---------- */
let mx = innerWidth / 2, my = innerHeight * .3, gx = mx, gy = my;
addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
const glow = $('.glow');
tickers.add(() => { gx = lerp(gx, mx, .08); gy = lerp(gy, my, .08); glow.style.setProperty('--mx', gx + 'px'); glow.style.setProperty('--my', gy + 'px'); });
const clock = () => { const t = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); $$('[data-clock]').forEach(e => e.textContent = t); };
setInterval(clock, 15000);

/* ---------- headline words: blur in one by one ---------- */
function splitWords(el) {
  if (el.dataset.split) return; el.dataset.split = 1;
  let i = 0;
  const walk = node => [...node.childNodes].forEach(n => {
    if (n.nodeType === 3) {
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (/^\s+$/.test(w)) frag.append(w);
        else { const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = w; frag.append(s); }
      });
      n.replaceWith(frag);
    } else if (n.nodeType === 1) walk(n);
  });
  walk(el);
}

/* ---------- dock: a pill slides under the current page ---------- */
function dock(app) {
  const items = $('.dk-items', app), pill = $('.dk-pill', app); if (!items) return;
  const place = el => { if (!el) { pill.style.width = '0px'; return; } pill.style.width = el.offsetWidth + 'px'; pill.style.transform = `translateX(${el.offsetLeft}px)`; };
  const on = $('.dk.on', items);
  place(on);
  $$('.dk', items).forEach(a => { a.addEventListener('pointerenter', () => place(a)); });
  items.addEventListener('pointerleave', () => place(on));
}

/* ---------- hero: a slow aurora in WebGL ---------- */
function aura(s, app) {
  const cv = $('#aura', app); if (!cv) return;
  const gl = cv.getContext('webgl', { antialias: false, premultipliedAlpha: false }); if (!gl) return;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec2 m;
float b(vec2 p,vec2 c,float s){vec2 d=p-c;return exp(-dot(d,d)/s);}
void main(){vec2 uv=gl_FragCoord.xy/r;float a=r.x/r.y;vec2 p=vec2(uv.x*a,uv.y);
p+=.05*vec2(sin(p.y*5.+t*.35),cos(p.x*4.-t*.28));
vec2 c1=vec2(a*.28+.16*sin(t*.21),.66+.12*cos(t*.17));
vec2 c2=vec2(a*.74+.12*cos(t*.19),.5+.14*sin(t*.23));
vec2 c3=vec2(a*.5+.22*sin(t*.13+1.),.3+.1*cos(t*.29))+(m-.5)*vec2(.25,.18);
vec3 col=vec3(.051,.047,.043);
col+=vec3(.47,.4,.95)*b(p,c1,.11)*.5;
col+=vec3(1.,.62,.32)*b(p,c2,.07)*.32;
col+=vec3(.36,.52,.95)*b(p,c3,.06)*.3;
col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
gl_FragColor=vec4(col,1.);}`;
  const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uM = gl.getUniformLocation(pr, 'm');
  const size = () => { const k = .5; cv.width = Math.max(2, cv.clientWidth * k | 0); cv.height = Math.max(2, cv.clientHeight * k | 0); gl.viewport(0, 0, cv.width, cv.height); };
  size(); s.on(window, 'resize', size);
  let vis = true, sm = [.5, .5]; s.io(es => vis = es[0].isIntersecting).observe(cv);
  const t0 = performance.now();
  const draw = t => { sm[0] = lerp(sm[0], mx / innerWidth, .03); sm[1] = lerp(sm[1], 1 - my / innerHeight, .03);
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, RM ? 8 : (t - t0) / 1000 + 8); gl.uniform2f(uM, sm[0], sm[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  draw(t0); cv.classList.add('on');
  if (!RM) s.tick(t => { if (vis) draw(t); });
}

/* ---------- home: the gallery moves sideways while you scroll down ---------- */
function hgal(s, app) {
  const sec = $('[data-hgal]', app); if (!sec) return;
  const track = $('.hgal-track', sec), bar = $('.hgal-bar', sec);
  let dist = 0, on = false;
  const size = () => { on = innerWidth > 820 && !RM; dist = Math.max(0, track.scrollWidth - innerWidth); sec.style.height = on ? (innerHeight + dist) + 'px' : ''; if (!on) track.style.transform = ''; };
  size(); s.on(window, 'resize', size); if (document.fonts) document.fonts.ready.then(size);
  let x = 0;
  s.tick(() => {
    if (!on) return;
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    x = lerp(x, p * dist, .14);
    track.style.transform = `translate3d(${-x.toFixed(1)}px,0,0)`;
    bar.style.setProperty('--p', p.toFixed(3));
  });
}

/* ---------- archive: search + theme filter ---------- */
function archive(s, app) {
  const find = $('#find', app); if (!find) return;
  const cards = $$('.acard', app), segs = $$('.seg[data-f]', app), found = $('#found', app), none = $('#none', app);
  let f = 'all';
  const apply = () => {
    const q = find.value.trim().toLowerCase(); let n = 0;
    cards.forEach(c => { const ok = (f === 'all' || c.dataset.th.split(' ').includes(f)) && (!q || c.dataset.q.includes(q)); c.hidden = !ok; if (ok) { n++; c.classList.add('in'); } });
    found.textContent = n + (n === 1 ? ' project' : ' projects'); none.hidden = n > 0;
    if (lenis) lenis.resize();
  };
  s.on(find, 'input', apply);
  segs.forEach(b => s.on(b, 'click', () => { f = b.dataset.f; segs.forEach(x => x.classList.toggle('on', x === b)); apply(); }));
}

/* ---------- story: cover parallax + table of contents ---------- */
function story(s, app) {
  const par = $('[data-par]', app);
  if (par && !RM) s.tick(() => { const r = par.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; par.style.transform = `translateY(${(r.top * -.08).toFixed(1)}px) scale(1.04)`; });
  const toc = $$('.toc a', app); if (!toc.length) return;
  const secs = toc.map(a => $(a.getAttribute('href'), app));
  toc.forEach(a => s.on(a, 'click', e => { e.preventDefault(); const t = $(a.getAttribute('href'), app); if (lenis) lenis.scrollTo(t, { offset: -80 }); else t.scrollIntoView({ behavior: 'smooth' }); }));
  s.tick(() => { let k = 0; secs.forEach((el, i) => { if (el && el.getBoundingClientRect().top < innerHeight * .4) k = i; }); toc.forEach((a, i) => a.classList.toggle('on', i === k)); });
}

/* ---------- contact: compose a message, open it in the mail app ---------- */
function compose(s, app) {
  const f = $('#compose', app); if (!f) return;
  let topic = $('.seg.on', f).dataset.t;
  $$('.seg', f).forEach(b => s.on(b, 'click', () => { topic = b.dataset.t; $$('.seg', f).forEach(x => x.classList.toggle('on', x === b)); }));
  s.on(f, 'submit', e => { e.preventDefault();
    location.href = `mailto:${f.dataset.mail}?subject=${encodeURIComponent(topic + ' — via your portfolio')}&body=${encodeURIComponent($('#cmBody', f).value || 'Hi Manav,\n\n')}`; });
}

/* ---------- lab: tabs, and the model code loaded on demand ---------- */
let labLoad = null;
const loadLab = src => labLoad || (labLoad = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = new URL(src, location.href).href; sc.onload = res; sc.onerror = rej; document.head.append(sc); }));
function lab(s, app) {
  const host = $('[data-lab]', app); if (!host) return;
  const tabs = $$('.tab', app), panes = $$('.pane', app);
  const show = k => {
    tabs.forEach(t => { const on = t.dataset.tab === k; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    panes.forEach(p => p.classList.toggle('on', p.dataset.pane === k));
    requestAnimationFrame(() => dispatchEvent(new Event('resize')));
    if (lenis) lenis.resize();
  };
  tabs.forEach(t => s.on(t, 'click', () => show(t.dataset.tab)));
  loadLab(host.dataset.labSrc).then(() => { if (page === s && window.mnvLab) window.mnvLab(s, app); });
}

/* ---------- page init ---------- */
function initPage(app) {
  teardown(); const s = page = scope();
  clock(); dock(app);
  $$('.words', app).forEach(splitWords);
  const io = s.io(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -4% 0px' });
  $$('.r, .words, .tool', app).forEach(el => io.observe(el));
  aura(s, app); hgal(s, app); archive(s, app); story(s, app); compose(s, app); lab(s, app);
  s.on($('.scroll-cue', app), 'click', e => { e.preventDefault(); const t = $('#selected', app); if (lenis) lenis.scrollTo(t); else t.scrollIntoView({ behavior: 'smooth' }); });
}

/* ---------- router: fetch the next page, close an iris over the old one, open it on the new ---------- */
const iris = $('.iris');
let busy = false, pending = null, shown = location.href;
const isInternal = a => a && a.href && a.origin === location.origin && !a.target && !a.hasAttribute('download')
  && !(a.pathname === location.pathname && a.hash) && /\/(?:index\.html)?$|\.html$/.test(a.pathname);
const irisTo = (open, x, y) => {
  iris.style.setProperty('--ix', x + 'px'); iris.style.setProperty('--iy', y + 'px');
  const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 20;
  iris.classList.add('cover');
  const a = iris.animate(open ? [{ clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 0 }]
                             : [{ clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 1 }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, opacity: 1 }],
    { duration: open ? 600 : 620, easing: 'cubic-bezier(.7,0,.25,1)', fill: 'forwards' });
  return a.finished.then(() => { if (open) iris.classList.remove('cover'); });
};
async function go(url, push = true, x = innerWidth / 2, y = innerHeight / 2) {
  if (busy) { pending = { url, push }; return; } busy = true;
  try {
    const [html] = await Promise.all([fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); }), irisTo(false, x, y)]);
    const doc = new DOMParser().parseFromString(html, 'text/html'), next = doc.getElementById('app'); if (!next) throw new Error('no app');
    if (push) history.pushState({}, '', url);
    document.title = doc.title;
    $('#app').replaceWith(document.importNode(next, true));
    if (lenis) lenis.scrollTo(0, { immediate: true }); else scrollTo(0, 0);
    initPage($('#app'));
    await wait(40);
    await irisTo(true, x, y);
    shown = url;
  } catch (e) { location.href = url; }
  busy = false;
  if (pending) { const p = pending; pending = null; go(p.url, p.push); }
  else if (location.href.split('#')[0] !== shown.split('#')[0]) go(location.href, false);
}
if (!RM) {
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !isInternal(a)) return;
    e.preventDefault(); if (a.href !== location.href) go(a.href, true, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
  });
  addEventListener('popstate', () => go(location.href, false));
}

/* ---------- first load: the name blurs in, then the veil lifts ---------- */
initPage($('#app'));
let seen = false; try { seen = sessionStorage.getItem('mnv2') === '1'; sessionStorage.setItem('mnv2', '1'); } catch (e) {}
const fonts = document.fonts ? Promise.race([document.fonts.ready, wait(2200)]) : Promise.resolve();
Promise.all([fonts, wait(seen || RM ? 0 : 1300)]).then(() => root.classList.add('ready'));
})();
