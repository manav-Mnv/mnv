/* MANAV-1 — the Lab. Loaded on demand by site.js when a page holds [data-lab].
   One chat box drives everything: the answer streams into the thread, the "under the hood" panel shows next-token
   probabilities, confidence and retrieved memory, the tree writes the sentence for the project it talked about,
   and the embedding space lights up the projects it used. window.mnvLab(scope, app). */
window.mnvLab = (s, app) => {
const $ = (q, r = app) => r.querySelector(q), $$ = (q, r = app) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = $('[data-lab]'); if (!host) return;
const P = JSON.parse(host.dataset.lab);
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const wait = ms => new Promise(r => setTimeout(r, ms));
// colours and fonts follow the page's stylesheet (--lab-hot, --lab-ink), so any design can reuse the Lab
const CS = getComputedStyle(host), HOT = CS.getPropertyValue('--lab-hot').trim() || '#ff3d17', INK = CS.getPropertyValue('--lab-ink').trim() || '#111214', MID = CS.getPropertyValue('--lab-mid').trim() || '#6b6e75';

/* ===================== the model: a hand-written tree of tokens with logits ===================== */
const T = (t, l, c, end) => ({ t, l, c: c || [], end });
const ROOT = T('Manav builds', 0, [
  T(' AI agents', 2.3, [
    T(' that build their own tests', 1.0, [T(' and cannot cheat them.', 2, null, 'hallmark')]),
    T(' that show their work', 2.1, [T('.', 2, null, 'hound')]),
    T(' with memory', 1.2, [T(' kept in a graph.', 2, null, 'hound')]),
    T(' that read credit files', .9, [T('.', 2, null, 'credit')]),
    T(' that review code', .8, [T(' like a senior engineer.', 2, null, 'review')]),
  ]),
  T(' Swift apps', 1.8, [
    T(' you can walk through', 1.6, [T(' in AR.', 2, null, 'lume')]),
    T(' you draw yourself into', 1.5, [T('.', 2, null, 'fragments')]),
    T(' that keep you private', 1.1, [T('.', 2, null, 'the-room')]),
    T(' that teach Swift', .8, [T(' to beginners.', 2, null, 'steps')]),
    T(' that live in your notch', 1.2, [T(' and sing along.', 2, null, 'mobby')]),
  ]),
  T(' campus tools', 1.1, [
    T(' for Parul University', 1.4, [T(' events.', 2, null, 'puma')]),
    T(' that check you in', 1.0, [T(' by face and location.', 2, null, 'swifters')]),
    T(' on WhatsApp', .7, [T('.', 2, null, 'hub')]),
  ]),
  T(' on-device AI', .9, [
    T(' that sees for you', 1.2, [T('.', 2, null, 'echo')]),
    T(' that listens', 1.0, [T(' to how you feel.', 2, null, 'po')]),
  ]),
  T(' a research habit', .5, [T(' logged one phase at a time.', 2, null, 'research')]),
]);
(function link(n, parent, depth) { n.parent = parent; n.depth = depth; n.c.forEach(k => link(k, n, depth + 1)); })(ROOT, null, 0);
const probs = (n, temp) => { const e = n.c.map(k => Math.exp(k.l / temp)), z = e.reduce((a, b) => a + b, 0); return e.map(v => v / z); };

/* ===================== (01) talk to it ===================== */
const thread = $('#thread'), form = $('#ask'), q = $('#q'), sendB = $('#send'), nt = $('#nt'), ntNote = $('#ntNote'), conf = $('#conf'), confStat = $('#confStat'), mem = $('#mem'), modeEl = $('#mode');
const brainBtn = $('#brainBtn'), brainBar = $('#brainBar'), brainSt = $('#brainSt'), talkSec = $('#talk');
const load = src => new Promise((res, rej) => { if (window.MNVBrain) return res(); const sc = document.createElement('script'); sc.src = new URL(src, location.href).href; sc.onload = res; sc.onerror = rej; document.head.append(sc); });
let brain = null, full = false, busy = false, ps = [];
const ready = Promise.all([load(host.dataset.brainSrc), fetch(host.dataset.kb).then(r => r.json())])
  .then(([, kb]) => { brain = window.MNVBrain.create({ kb, pre: '../' }); if (brain.llm.state === 'ready') setFull(true); });
const md = t => esc(t).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => `<a class="ul" href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${a}</a>`);
const bubble = (who, html) => { const m = document.createElement('div'); m.className = 'msg ' + who; m.innerHTML = (who === 'bot' ? '<span class="who mono">MANAV-1</span>' : '') + `<p>${html || ''}</p>`; thread.append(m); thread.scrollTop = thread.scrollHeight; return $('p', m); };
function drawConf() {
  const W = conf.clientWidth || 300, H = 56; conf.setAttribute('viewBox', `0 0 ${W} ${H}`);
  if (!ps.length) { conf.innerHTML = ''; confStat.textContent = '–'; return; }
  const n = Math.max(ps.length, 24), bw = W / n;
  conf.innerHTML = ps.map((p, i) => `<rect x="${(i * bw).toFixed(1)}" y="${(H - p * H).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${(p * H).toFixed(1)}" fill="${p > .8 ? INK : p > .5 ? MID : HOT}"/>`).join('');
  confStat.textContent = `${ps.length} tokens · mean p ${(ps.reduce((a, b) => a + b, 0) / ps.length).toFixed(2)}`;
}
function showNext(alts, chosen) {
  nt.innerHTML = alts.slice(0, 5).map(a => `<div class="drow${a.t === chosen ? ' hit' : ''}"><span class="dt">${esc((a.t || '').trim() || '␣')}</span><span class="db"><i style="width:${(a.p * 100).toFixed(1)}%"></i></span><span class="dp mono num">${(a.p * 100).toFixed(1)}%</span></div>`).join('');
}
function showMem(src) {
  const top = src && src.length ? src[0].s : 1;
  mem.innerHTML = (src || []).map(h => `<li><span>${esc(h.c.title)}</span><span class="db"><i style="width:${(100 * h.s / top).toFixed(0)}%"></i></span><span class="mono num">${h.s.toFixed(2)}</span></li>`).join('') || '<li class="none mono">No memory needed for this one.</li>';
}
const segs = text => { const out = []; text.replace(/\[[^\]]+\]\([^)\s]+\)|\S+|\s+/g, m => out.push(m)); return out; };
async function coreAnswer(text) {
  const r = brain.core.reply(text);
  showMem(r.sources); ntNote.textContent = 'illustrative in core mode';
  const p = bubble('bot'); let html = '';
  const pool = [...new Set(r.text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').split(/[^A-Za-z'-]+/).filter(x => x.length > 3))];
  for (const w of segs(r.text)) {
    if (/^\s+$/.test(w)) { html += w; continue; }
    const isLink = w[0] === '[', word = isLink ? w.replace(/^\[([^\]]+)\].*$/, '$1') : w;
    const alts = brain.core.alts(word.replace(/[^\w'-]/g, '') || word, pool), pr = alts.find(a => a.t === (word.replace(/[^\w'-]/g, '') || word));
    const pv = pr ? pr.p : .9; ps.push(pv);
    html += `<span class="ot ${pv > .8 ? 'hi' : pv > .5 ? 'mid' : 'lo'}">${md(w)}</span>`; p.innerHTML = html;
    showNext(alts, pr && pr.t); drawConf(); thread.scrollTop = thread.scrollHeight;
    if (!RM) await wait(26 + Math.random() * 30);
  }
  if (r.kind === 'unknown' && !full) {
    const b = document.createElement('button'); b.className = 'chip mono inline-go'; b.type = 'button'; b.textContent = 'Switch on the full brain and ask again ↗';
    b.onclick = () => { b.remove(); switchOn(text); }; p.parentElement.append(b);
  }
  return r;
}
async function fullAnswer(text) {
  const hits = brain.core.search(text, 3); showMem(hits); ntNote.textContent = 'real probabilities';
  const p = bubble('bot', '<span class="think mono">thinking…</span><span class="caret"></span>'); let raw = '', html = '';
  try {
    await brain.llm.generate(brain.messages(text), (tok, pv, alts) => {
      raw += tok; const v = pv == null ? .5 : pv; ps.push(v);
      html += `<span class="ot ${v > .8 ? 'hi' : v > .5 ? 'mid' : 'lo'}">${esc(tok)}</span>`; p.innerHTML = html + '<span class="caret"></span>';
      if (alts.length) showNext(alts, tok); drawConf(); thread.scrollTop = thread.scrollHeight;
    });
  } catch (e) { raw += brain.llm.state === 'error' ? ' [the model stopped on this device, so I switched back to the core model]' : ' [stopped]'; if (brain.llm.state === 'error') setFull(false); }
  p.innerHTML = md(raw.trim());
  brain.remember(text, raw.trim());
  return { text: raw, projects: brain.core.findProjects(raw + ' ' + text) };
}
async function ask(text) {
  text = (text || '').trim(); if (!text || busy) return;
  await ready; busy = true; sendB.innerHTML = full ? 'Stop <span class="arr">■</span>' : 'Send <span class="arr">↗</span>';
  bubble('me', esc(text)); ps = []; drawConf();
  const r = full ? await fullAnswer(text) : await coreAnswer(text);
  const ids = (r.projects || []).filter(id => P[id]);
  if (ids.length) { focusOn(ids); writeFor(ids[0]); }
  busy = false; sendB.innerHTML = 'Send <span class="arr">↗</span>';
}
function setFull(on) {
  full = on; modeEl.textContent = on ? `Full brain · Qwen2.5 0.5B · ${brain.llm.device === 'webgpu' ? 'WebGPU' : 'WASM'}` : 'Core · instant';
  brainBtn.textContent = on ? 'Use core' : 'Switch on'; talkSec.classList.toggle('full', on);
}
async function switchOn(then) {
  await ready;
  if (brain.llm.state === 'ready') { setFull(true); if (then) ask(then); return; }
  brainBtn.disabled = true; brainBar.hidden = false; brainSt.textContent = 'Starting…';
  try {
    await brain.llm.load((l, t) => { $('i', brainBar).style.width = (100 * l / t).toFixed(1) + '%'; brainSt.textContent = l >= t ? 'Downloaded. Starting the model on your device (first time takes a minute)…' : `Downloading ${(l / 1e6).toFixed(0)} of ${(t / 1e6).toFixed(0)} MB`; });
    brainSt.textContent = 'Ready. Answers now come from the language model.'; brainBar.hidden = true; setFull(true);
    if (then) ask(then);
  } catch (e) {
    brainSt.textContent = "Couldn't load the model in this browser. The core model still works."; brainBar.hidden = true;
  }
  brainBtn.disabled = false;
}
s.on(brainBtn, 'click', () => { if (full) setFull(false); else switchOn(); });
s.on(form, 'submit', e => { e.preventDefault(); if (busy && full) { brain.llm.stop(); return; } const v = q.value; q.value = ''; ask(v); });
$$('[data-q]').forEach(b => s.on(b, 'click', () => ask(b.dataset.q)));
let greeted = false;
s.io(es => { if (es[0].isIntersecting && !greeted) { greeted = true; ask('Who is Manav?'); } }, { threshold: .35 }).observe(talkSec);
s.on(window, 'resize', drawConf);

/* ===================== (02) how it writes: samples by itself, or writes the sentence for a project you asked about ===================== */
const tip = document.createElement('div'); tip.className = 'tip mono'; tip.hidden = true; $('.gen-wrap').append(tip);
function showTip(el) {
  const pk = picks[+el.dataset.i]; if (!pk) return;
  tip.innerHTML = `<span class="tip-h">Step ${+el.dataset.i + 1} · p = ${pk.p.toFixed(2)}</span>` + pk.alts.map(a => `<span class="${a.n === pk.n ? 'on' : ''}"><b>${esc(a.n.t.trim() || a.n.t)}</b><em class="num">${(a.p * 100).toFixed(0)}%</em></span>`).join('');
  tip.hidden = false;
  const w = $('.gen-wrap').getBoundingClientRect(), r = el.getClientRects()[0] || el.getBoundingClientRect();
  tip.style.left = clamp(r.left - w.left, 0, Math.max(0, w.width - tip.offsetWidth)) + 'px';
  tip.style.top = (r.bottom - w.top + 10) + 'px';
}
const gen = $('#gen'), dist = $('#dist'), tIn = $('#gTemp'), tV = $('#gTv'), ent = $('#gEnt'), wSec = $('#branches');
let node = ROOT, path = [ROOT], picks = [], temp = +tIn.value, autoT = 0, queue = [];
function renderGen() {
  let h = `<span class="prompt">${esc(ROOT.t)}</span>`;
  picks.forEach((pk, i) => { const conf = pk.p > .5 ? 'hi' : pk.p > .25 ? 'mid' : 'lo'; h += `<span class="tok ${conf}" data-i="${i}" tabindex="0">${esc(pk.n.t)}</span>`; });
  if (node.end) { const pr = P[node.end]; h += ` <a class="land mono" href="${pr.href}" ${pr.case ? '' : 'target="_blank" rel="noopener"'} style="--pc:${pr.pc}">→ ${esc(pr.n)}</a>`; }
  else h += '<span class="caret"></span>';
  gen.innerHTML = h;
}
function renderDist(flash) {
  if (node.end) { dist.innerHTML = '<p class="done mono">End of sentence. A new one starts in a moment.</p>'; ent.textContent = 'H = 0.00 bits'; return; }
  const ps = probs(node, temp);
  ent.textContent = 'H = ' + (-ps.reduce((a, p) => a + p * Math.log2(p), 0)).toFixed(2) + ' bits';
  dist.innerHTML = node.c.map((k, i) => `<div class="drow${flash === i ? ' hit' : ''}"><span class="dt">${esc(k.t.trim())}</span><span class="db"><i style="width:${(ps[i] * 100).toFixed(1)}%"></i></span><span class="dp mono num">${(ps[i] * 100).toFixed(1)}%</span></div>`).join('');
}
function choose(i) {
  if (node.end) return;
  const ps = probs(node, temp);
  renderDist(i);
  picks.push({ n: node.c[i], p: ps[i], alts: node.c.map((k, j) => ({ n: k, p: ps[j] })).sort((a, b) => b.p - a.p) });
  node = node.c[i]; path.push(node);
  setTimeout(() => { renderGen(); renderDist(); drawTree(); }, RM ? 0 : 260);
}
const sample = () => { if (node.end) return; const ps = probs(node, temp); let r = Math.random(), i = 0; while (i < ps.length - 1 && (r -= ps[i]) > 0) i++; choose(i); };
const reset = () => { node = ROOT; path = [ROOT]; picks = []; renderGen(); renderDist(); drawTree(); };
function writeFor(id) {   // queue the branch that ends on this project
  const find = (n, acc) => { if (n.end === id) return acc; for (let i = 0; i < n.c.length; i++) { const r = find(n.c[i], [...acc, i]); if (r) return r; } return null; };
  const idx = find(ROOT, []); if (!idx) return;
  reset(); queue = idx; autoT = 0;
}
s.on(gen, 'pointerover', e => { const t = e.target.closest('.tok'); if (t) showTip(t); });
s.on(gen, 'pointerout', e => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.tok')) tip.hidden = true; });
s.on(gen, 'focusin', e => { const t = e.target.closest('.tok'); if (t) showTip(t); });
s.on(gen, 'focusout', () => tip.hidden = true);
s.on(tIn, 'input', () => { temp = +tIn.value; tV.textContent = temp.toFixed(2); renderDist(); drawTree(); });
s.tick(t => {
  if (!inView(wSec)) return;
  if (!autoT) autoT = t + 700;
  if (t < autoT) return;
  if (node.end) { reset(); autoT = t + 900; return; }
  if (queue.length) choose(queue.shift()); else if (!RM) sample(); else return;
  autoT = t + (node.end ? 3600 : 950);
});

/* ===================== (02) branches: the whole tree as one graph ===================== */
const svg = $('#tree');
const phrases = []; ROOT.c.forEach(cat => cat.c.forEach(ph => phrases.push(ph)));
const NS = 'http://www.w3.org/2000/svg';
const measureCtx = document.createElement('canvas').getContext('2d');
const fontOf = cls => { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('class', cls); svg.append(t); const c = getComputedStyle(t), f = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; t.remove(); return f; };
const tw = (t, font) => { measureCtx.font = fontOf(font); return measureCtx.measureText(t).width; };
function drawTree() {
  const narrow = svg.parentElement.clientWidth < 900;
  const W = Math.max(svg.parentElement.clientWidth, 940), rowH = 36, H = phrases.length * rowH + 24;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.width = W + 'px'; svg.style.height = H + 'px';
  const x0 = 0, x1 = W * .16, x2 = W * .34, x3 = W * .8;
  phrases.forEach((ph, i) => ph.y = 22 + i * rowH);
  ROOT.c.forEach(cat => cat.y = cat.c.reduce((a, k) => a + k.y, 0) / cat.c.length);
  ROOT.y = ROOT.c.reduce((a, k) => a + k.y, 0) / ROOT.c.length;
  const onPath = new Set(path), rootPs = probs(ROOT, temp);
  const curve = (ax, ay, bx, by, w, hot, op) => `<path d="M${ax} ${ay} C${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by} ${bx} ${by}" fill="none" stroke="${hot ? HOT : INK}" stroke-opacity="${hot ? 1 : op}" stroke-width="${w}"/>`;
  let h = '';
  const rw = tw(ROOT.t, 'tr') + 14;
  ROOT.c.forEach((cat, ci) => {
    const catHot = onPath.has(cat), cps = probs(cat, temp);
    h += curve(x0 + rw, ROOT.y, x1 - 8, cat.y, (catHot ? 2.5 : 1) + rootPs[ci] * 9, catHot, .15 + rootPs[ci] * .5);
    const cw = tw(cat.t.trim(), 'tc') + 14;
    cat.c.forEach((ph, pi) => {
      const hot = catHot && onPath.has(ph), jp = rootPs[ci] * cps[pi];
      h += curve(x1 + cw, cat.y, x2 - 8, ph.y, (hot ? 2.5 : 1) + Math.sqrt(jp) * 8, hot, .15 + Math.sqrt(jp) * .55);
      const end = ph.end ? ph : ph.c[0], pr = P[end.end], text = (ph.end ? ph.t : ph.t + end.t).trim();   // a phrase can be the ending itself
      const pw = tw(text, 'tn');
      h += `<text x="${x2}" y="${ph.y + 5}" class="tn${hot ? ' hot' : ''}">${esc(text)}</text>`;
      h += `<line x1="${x2 + pw + 10}" y1="${ph.y}" x2="${x3 - 10}" y2="${ph.y}" stroke="${hot ? HOT : INK}" stroke-opacity="${hot ? 1 : .18}" stroke-dasharray="${hot ? '0' : '2 5'}" stroke-width="${hot ? 2 : 1}"/>`;
      const lw = tw(pr.n.toUpperCase(), 'tp') + 26;
      h += `<a href="${pr.href}" class="tl"${pr.case ? '' : ' target="_blank" rel="noopener"'}><rect x="${x3}" y="${ph.y - 12}" width="${lw}" height="24" rx="12" fill="${pr.pc}" stroke="${hot ? HOT : INK}" stroke-opacity="${hot ? 1 : .2}" stroke-width="${hot ? 2 : 1}"/><text x="${x3 + 13}" y="${ph.y + 4}" class="tp" fill="${pr.pf}">${esc(pr.n.toUpperCase())}</text></a>`;
    });
    h += `<text x="${x1}" y="${cat.y + 5}" class="tc${catHot ? ' hot' : ''}">${esc(cat.t.trim())}</text>`;
  });
  h += `<text x="${x0}" y="${ROOT.y + 6}" class="tr">${esc(ROOT.t)}</text>`;
  svg.innerHTML = h;
}
s.on(window, 'resize', drawTree);

/* ===================== (03) embedding space: a 3D galaxy of projects, standing on a floor ===================== */
const space = $('.space'), links = $('#links'), floor = $('#floor'), fx = floor.getContext('2d'), cardsEl = $$('.pcard'), info = $('#sCard'), sOpen = $('#sOpen');
const THEMES = Object.fromEntries($$('.sp-th').map(b => [b.dataset.th, b.textContent]));
const RAW = cardsEl.map(el => P[el.dataset.id].xyz), EXT = Math.max(...RAW.flat().map(Math.abs)) || 1;   // normalise so the scene fits
const items = cardsEl.map((el, i) => ({ el, id: el.dataset.id, ...P[el.dataset.id], v: RAW[i].map(x => x / EXT) }));
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
items.forEach(it => it.nn = items.filter(o => o !== it).sort((a, b) => dist3(a.v, it.v) - dist3(b.v, it.v)).slice(0, 3));
const FLOOR = Math.max(...items.map(it => it.v[1])) + .3;
const clusters = Object.keys(THEMES).map(t => { const m = items.filter(it => (it.th || []).includes(t)); if (!m.length) return null;
  const c = [0, 1, 2].map(k => m.reduce((a, it) => a + it.v[k], 0) / m.length); return { t, n: THEMES[t], c, m }; }).filter(Boolean);
const cam = { yaw: .6, pitch: -.38, zoom: 1, t: [0, 0, 0] }, goal = { yaw: .6, pitch: -.38, zoom: 1, t: [0, 0, 0] };
let SW = 0, SH = 0, D = Math.min(2, devicePixelRatio || 1), drag = null, hot = null, sel = null, theme = null, seen = false, moved = false, focus = new Set(), focusT = 0, tour = null, idleT = 0, pinch = null;
const ssize = () => { const r = space.getBoundingClientRect(); SW = r.width; SH = r.height; links.setAttribute('viewBox', `0 0 ${SW} ${SH}`); floor.width = SW * D; floor.height = SH * D; floor.style.width = SW + 'px'; floor.style.height = SH + 'px'; fx.setTransform(D, 0, 0, D, 0, 0); };
ssize(); s.on(window, 'resize', ssize);
s.io(es => seen = es[0].isIntersecting).observe(space);
const project = v => {
  const x0 = v[0] - cam.t[0], y0 = v[1] - cam.t[1], z0 = v[2] - cam.t[2];
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const x = x0 * cy - z0 * sy, z = x0 * sy + z0 * cy, y = y0 * cp - z * sp, zz = y0 * sp + z * cp;
  const f = 3.2 / (3.2 + zz * cam.zoom), sc = Math.min(SW * .36, SH * .34) * cam.zoom;
  return { x: SW / 2 + x * sc * f, y: SH / 2 + y * sc * f, z: zz, f, vis: 3.2 + zz * cam.zoom > .4 };
};
const stopTour = () => { if (tour) { clearInterval(tour); tour = null; $('#spTour').textContent = '▶ Tour'; $('#spTour').classList.remove('on'); } };
const select = it => {
  sel = it; theme = null; $$('.sp-th').forEach(b => b.classList.remove('on'));
  if (it) { goal.t = it.v.slice(); goal.zoom = 1.9; sOpen.href = it.href; it.case ? sOpen.removeAttribute('target') : sOpen.setAttribute('target', '_blank'); }
  else { goal.t = [0, 0, 0]; goal.zoom = 1; }
};
const flyTheme = t => { stopTour(); const c = clusters.find(k => k.t === t); if (!c) return;
  if (theme === t) { theme = null; select(null); $$('.sp-th').forEach(b => b.classList.remove('on')); return; }
  sel = null; theme = t; goal.t = c.c.slice(); goal.zoom = 1.45; $$('.sp-th').forEach(b => b.classList.toggle('on', b.dataset.th === t)); };
const focusOn = ids => { focus = new Set(ids.filter(id => P[id])); focusT = performance.now() + 9000; const one = items.find(it => it.id === ids[0]); if (one && !drag) { stopTour(); select(one); idleT = performance.now(); } };
// orbit, pinch, zoom
s.on(space, 'pointerdown', e => { if (e.target.closest('.sp-bar, .sp-legend, .space-card')) return; drag = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch }; moved = false; stopTour(); });
s.on(window, 'pointermove', e => { if (!drag || pinch) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) moved = true;
  goal.yaw = drag.yaw + dx * .008; goal.pitch = clamp(drag.pitch + dy * .006, -1.25, .35); });
s.on(window, 'pointerup', () => { drag = null; });
s.on(space, 'click', e => { if (moved || e.target.closest('.pcard, .sp-bar, .sp-legend, .space-card')) return; select(null); theme = null; $$('.sp-th').forEach(b => b.classList.remove('on')); });
s.on(space, 'wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); goal.zoom = clamp(goal.zoom * Math.exp(-e.deltaY * .01), .6, 3.2); }, { passive: false });
s.on(space, 'touchstart', e => { if (e.touches.length === 2) { pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: goal.zoom }; drag = null; } }, { passive: true });
s.on(space, 'touchmove', e => { if (pinch && e.touches.length === 2) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); goal.zoom = clamp(pinch.z * d / pinch.d, .6, 3.2); } }, { passive: true });
s.on(space, 'touchend', () => { pinch = null; });
s.on($('#spIn'), 'click', () => goal.zoom = clamp(goal.zoom * 1.3, .6, 3.2));
s.on($('#spOut'), 'click', () => goal.zoom = clamp(goal.zoom / 1.3, .6, 3.2));
s.on($('#spReset'), 'click', () => { stopTour(); select(null); goal.yaw = .6; goal.pitch = -.38; });
s.on($('#spTour'), 'click', () => {
  if (tour) { stopTour(); return; }
  const order = items.slice().sort((a, b) => (b.case - a.case)); let k = 0;
  const step = () => { select(order[k++ % order.length]); goal.yaw += .5; };
  step(); tour = setInterval(step, 3400); $('#spTour').textContent = '■ Stop'; $('#spTour').classList.add('on');
});
$$('.sp-th').forEach(b => s.on(b, 'click', () => flyTheme(b.dataset.th)));
cardsEl.forEach((el, i) => {
  // first tap flies to the project; a second tap on the selected one opens it
  s.on(el, 'click', e => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; return; }
    if (sel !== items[i]) { e.preventDefault(); stopTour(); select(items[i]); } }, { capture: true });
  s.on(el, 'pointerenter', e => { if (e.pointerType === 'mouse') hot = items[i]; });
  s.on(el, 'pointerleave', () => { if (hot === items[i]) hot = null; });
  s.on(el, 'dragstart', e => e.preventDefault());
});
s.on(window, 'keydown', e => { if (!seen || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.key === 'Escape') select(null); });
function drawFloor(now) {
  fx.clearRect(0, 0, SW, SH);
  // floor grid
  const G = 1.3, step = .26;
  fx.lineWidth = 1;
  for (let a = -G; a <= G + 1e-6; a += step) {
    [[[a, FLOOR, -G], [a, FLOOR, G]], [[-G, FLOOR, a], [G, FLOOR, a]]].forEach(([p0, p1]) => {
      const q0 = project(p0), q1 = project(p1); if (!q0.vis || !q1.vis) return;
      fx.strokeStyle = INK; fx.globalAlpha = .18 * clamp((q0.f + q1.f) / 2, .3, 1.3); fx.beginPath(); fx.moveTo(q0.x, q0.y); fx.lineTo(q1.x, q1.y); fx.stroke();
    });
  }
  // axes from the origin, so the three dimensions are visible
  const o = project([0, FLOOR, 0]);
  [[[.7, FLOOR, 0], 'x'], [[0, FLOOR, .7], 'z'], [[0, FLOOR - .7, 0], 'y']].forEach(([p, n]) => { const q = project(p); fx.globalAlpha = .45; fx.strokeStyle = INK; fx.beginPath(); fx.moveTo(o.x, o.y); fx.lineTo(q.x, q.y); fx.stroke(); });
  // theme clusters: a ring on the floor and a floating label
  clusters.forEach(c => {
    const on = theme === c.t, g = project([c.c[0], FLOOR, c.c[2]]), top = project([c.c[0], c.c[1] - .3, c.c[2]]);
    fx.globalAlpha = on ? .9 : .28; fx.strokeStyle = on ? HOT : INK; fx.lineWidth = on ? 2 : 1;
    fx.beginPath(); fx.ellipse(g.x, g.y, 40 * g.f * cam.zoom, 40 * g.f * cam.zoom * Math.abs(Math.sin(cam.pitch)) + 2, 0, 0, Math.PI * 2); fx.stroke();
    fx.globalAlpha = on ? 1 : .55; fx.fillStyle = on ? HOT : INK; fx.font = `500 ${Math.round(11 * clamp(top.f, .8, 1.4))}px ${getComputedStyle(space).fontFamily}`; fx.textAlign = 'center';
    fx.fillText(c.n.toUpperCase(), top.x, top.y);
  });
  // stems and shadows: each project stands above the floor
  items.forEach(it => {
    const q = it.q, g = project([it.v[0], FLOOR, it.v[2]]); if (!q || !g.vis) return;
    const on = sel === it || hot === it || (theme && (it.th || []).includes(theme));
    fx.globalAlpha = on ? .85 : .25; fx.strokeStyle = on ? HOT : INK; fx.lineWidth = on ? 1.6 : 1; fx.setLineDash(on ? [] : [3, 3]);
    fx.beginPath(); fx.moveTo(q.x, q.y); fx.lineTo(g.x, g.y); fx.stroke(); fx.setLineDash([]);
    fx.globalAlpha = on ? .5 : .16; fx.fillStyle = on ? HOT : INK; fx.beginPath(); fx.ellipse(g.x, g.y, 14 * g.f * cam.zoom, 4 * g.f * cam.zoom, 0, 0, Math.PI * 2); fx.fill();
  });
  fx.globalAlpha = 1;
}
s.tick(now => {
  if (!seen || !SW) return;
  if (!drag && !sel && !theme && !hot && !tour && now - idleT > 1500 && !RM) goal.yaw += .0016;
  const k = RM ? 1 : .085;
  cam.yaw = lerp(cam.yaw, goal.yaw, k); cam.pitch = lerp(cam.pitch, goal.pitch, k); cam.zoom = lerp(cam.zoom, goal.zoom, k); cam.t = cam.t.map((v, i) => lerp(v, goal.t[i], k));
  const live = performance.now() < focusT, act = hot || sel;
  items.map(it => (it.q = project(it.v), it)).sort((a, b) => b.q.z - a.q.z).forEach((it, z) => {
    const q = it.q, lit = (live && focus.has(it.id)) || sel === it || (theme && (it.th || []).includes(theme));
    const dim = act ? act !== it && !act.nn.includes(it) : theme ? !lit : live && focus.size ? !lit : false;
    const sc = Math.min(1.6, q.f * (hot === it ? 1.15 : sel === it ? 1.25 : 1) * clamp(cam.zoom, .85, 1.2));
    it.el.classList.toggle('lit', !!lit);
    it.el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) translate(-50%, -100%) scale(${sc.toFixed(3)})`;
    it.el.style.zIndex = sel === it || hot === it ? 999 : z + 1;
    it.el.style.opacity = !q.vis ? 0 : dim ? .22 : clamp(1.2 - q.z * .35, .35, 1);
    it.el.style.visibility = q.vis ? '' : 'hidden';
  });
  drawFloor(now);
  let l = '';
  const nnOf = hot || sel;
  if (nnOf) nnOf.nn.forEach(o => { l += `<line x1="${nnOf.q.x}" y1="${nnOf.q.y}" x2="${o.q.x}" y2="${o.q.y}" stroke="${HOT}" stroke-width="2" stroke-dasharray="6 5"/>`; });
  else if (live && focus.size > 1) { const f = items.filter(i => focus.has(i.id)); f.forEach((a, i) => f.slice(i + 1).forEach(b => { l += `<line x1="${a.q.x}" y1="${a.q.y}" x2="${b.q.x}" y2="${b.q.y}" stroke="${HOT}" stroke-width="2"/>`; })); }
  links.innerHTML = l;
  const show = hot || sel;
  if (show) {
    info.hidden = false; $('b', info).textContent = show.n; $('.t', info).textContent = show.tag; $('p', info).textContent = show.what;
    $('.nn', info).textContent = 'Nearest: ' + show.nn.map(o => o.n).join(', '); sOpen.hidden = show !== sel;
  } else info.hidden = true;
});

/* ===================== (04) training run: the loss curve draws as you scroll ===================== */
const loss = $('#loss'), ck = $$('#ckpts li');
let lossLen = 0, lossPath = null, marks = [];
function drawLoss() {
  const W2 = loss.parentElement.clientWidth, H2 = Math.min(320, Math.max(200, W2 * .26)), n = ck.length;
  loss.setAttribute('viewBox', `0 0 ${W2} ${H2}`); loss.style.height = H2 + 'px';
  const pad = 28, xs = i => pad + (W2 - pad * 2) * (i + .5) / n, L = x => { const t = (x - pad) / (W2 - pad * 2); return pad + (H2 - pad * 2) * (1 - Math.exp(-t * 3.2)) * .92; };
  let d = '', R = 3;
  for (let x = pad; x <= W2 - pad; x += 4) { R = (R * 16807) % 2147483647; const y = L(x) + Math.sin(x * .09) * 6 * (1 - (x - pad) / W2) + ((R / 2147483647) - .5) * 5; d += (d ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1); }
  let grid = '';
  for (let i = 0; i <= 4; i++) { const y = pad + (H2 - pad * 2) * i / 4; grid += `<line x1="${pad}" x2="${W2 - pad}" y1="${y}" y2="${y}" stroke="${INK}" stroke-opacity=".1"/>`; }
  marks = ck.map((_, i) => ({ x: xs(i), y: L(xs(i)) }));
  const flip = y => y;   // y grows downward, so the curve starts high and falls as the run goes on
  loss.innerHTML = grid + `<text x="${pad}" y="16" class="ax">loss</text><text x="${W2 - pad}" y="${H2 - 6}" class="ax" text-anchor="end">steps →</text>`
    + `<path id="lp" d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => x + ' ' + flip(+y).toFixed(1))}" fill="none" stroke="${INK}" stroke-width="2"/>`
    + marks.map((m, i) => `<g class="mk" data-i="${i}"><line x1="${m.x}" x2="${m.x}" y1="${pad}" y2="${H2 - pad}" stroke="${INK}" stroke-opacity=".15" stroke-dasharray="3 4"/><circle cx="${m.x}" cy="${flip(m.y)}" r="5"/><text x="${m.x + 8}" y="${flip(m.y) - 10}" class="ax">${i < n - 1 ? String(i + 1).padStart(2, '0') : 'next'}</text></g>`).join('');
  lossPath = loss.querySelector('#lp'); lossLen = lossPath.getTotalLength();
  lossPath.style.strokeDasharray = lossLen; lossPath.style.strokeDashoffset = RM ? 0 : lossLen;
}
drawLoss(); s.on(window, 'resize', drawLoss);
s.tick(() => {
  if (!lossPath) return;
  const r = loss.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return;
  const pr = RM ? 1 : clamp((innerHeight * .9 - r.top) / (r.height + innerHeight * .35));
  lossPath.style.strokeDashoffset = lossLen * (1 - pr);
  const n = ck.length, upto = pr * n;
  $$('.mk', loss).forEach((m, i) => m.classList.toggle('on', i < upto));
  ck.forEach((c, i) => c.classList.toggle('on', i < upto));
});

renderGen(); renderDist(); drawTree();
if (document.fonts) document.fonts.ready.then(drawTree);
};
