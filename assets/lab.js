/* MANAV-1 — the Lab. Loaded on demand by site.js when a page holds [data-lab].
   One chat box drives everything: the answer streams into the thread, the "under the hood" panel shows next-token
   probabilities, confidence and retrieved memory, the tree writes the sentence for the project it talked about,
   and the embedding space lights up the projects it used. window.mnvLab(scope, app). */
window.mnvLab = (s, app) => {
const $ = (q, r = app) => r.querySelector(q), $$ = (q, r = app) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = $('[data-lab]'); if (!host) return;
const P = JSON.parse(host.dataset.lab);
const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const wait = ms => new Promise(r => setTimeout(r, ms));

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
  conf.innerHTML = ps.map((p, i) => `<rect x="${(i * bw).toFixed(1)}" y="${(H - p * H).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${(p * H).toFixed(1)}" fill="${p > .8 ? '#111214' : p > .5 ? '#6b6e75' : '#ff3d17'}"/>`).join('');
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
const tw = (t, font) => { measureCtx.font = font; return measureCtx.measureText(t).width; };
function drawTree() {
  const narrow = svg.parentElement.clientWidth < 900;
  const W = Math.max(svg.parentElement.clientWidth, 940), rowH = 36, H = phrases.length * rowH + 24;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.width = W + 'px'; svg.style.height = H + 'px';
  const x0 = 0, x1 = W * .16, x2 = W * .34, x3 = W * .8;
  phrases.forEach((ph, i) => ph.y = 22 + i * rowH);
  ROOT.c.forEach(cat => cat.y = cat.c.reduce((a, k) => a + k.y, 0) / cat.c.length);
  ROOT.y = ROOT.c.reduce((a, k) => a + k.y, 0) / ROOT.c.length;
  const onPath = new Set(path), rootPs = probs(ROOT, temp);
  const curve = (ax, ay, bx, by, w, hot, op) => `<path d="M${ax} ${ay} C${(ax + bx) / 2} ${ay} ${(ax + bx) / 2} ${by} ${bx} ${by}" fill="none" stroke="${hot ? '#ff3d17' : '#111214'}" stroke-opacity="${hot ? 1 : op}" stroke-width="${w}"/>`;
  let h = '';
  const rw = tw(ROOT.t, '700 19px Archivo, Arial') + 14;
  ROOT.c.forEach((cat, ci) => {
    const catHot = onPath.has(cat), cps = probs(cat, temp);
    h += curve(x0 + rw, ROOT.y, x1 - 8, cat.y, (catHot ? 2.5 : 1) + rootPs[ci] * 9, catHot, .15 + rootPs[ci] * .5);
    const cw = tw(cat.t.trim(), '600 15px Archivo, Arial') + 14;
    cat.c.forEach((ph, pi) => {
      const hot = catHot && onPath.has(ph), jp = rootPs[ci] * cps[pi];
      h += curve(x1 + cw, cat.y, x2 - 8, ph.y, (hot ? 2.5 : 1) + Math.sqrt(jp) * 8, hot, .15 + Math.sqrt(jp) * .55);
      const end = ph.end ? ph : ph.c[0], pr = P[end.end], text = (ph.end ? ph.t : ph.t + end.t).trim();   // a phrase can be the ending itself
      const pw = tw(text, '500 14px Archivo, Arial');
      h += `<text x="${x2}" y="${ph.y + 5}" class="tn${hot ? ' hot' : ''}">${esc(text)}</text>`;
      h += `<line x1="${x2 + pw + 10}" y1="${ph.y}" x2="${x3 - 10}" y2="${ph.y}" stroke="${hot ? '#ff3d17' : '#111214'}" stroke-opacity="${hot ? 1 : .18}" stroke-dasharray="${hot ? '0' : '2 5'}" stroke-width="${hot ? 2 : 1}"/>`;
      const lw = tw(pr.n.toUpperCase(), '500 11px "IBM Plex Mono", monospace') + 26;
      h += `<a href="${pr.href}" class="tl"${pr.case ? '' : ' target="_blank" rel="noopener"'}><rect x="${x3}" y="${ph.y - 12}" width="${lw}" height="24" rx="12" fill="${pr.pc}" stroke="${hot ? '#ff3d17' : 'rgba(17,18,20,.2)'}" stroke-width="${hot ? 2 : 1}"/><text x="${x3 + 13}" y="${ph.y + 4}" class="tp" fill="${pr.pf}">${esc(pr.n.toUpperCase())}</text></a>`;
    });
    h += `<text x="${x1}" y="${cat.y + 5}" class="tc${catHot ? ' hot' : ''}">${esc(cat.t.trim())}</text>`;
  });
  h += `<text x="${x0}" y="${ROOT.y + 6}" class="tr">${esc(ROOT.t)}</text>`;
  svg.innerHTML = h;
}
s.on(window, 'resize', drawTree);

/* ===================== (03) embedding space: every project as a poster card in 3D ===================== */
const space = $('.space'), links = $('#links'), cardsEl = $$('.pcard'), info = $('#sCard');
const items = cardsEl.map(el => ({ el, id: el.dataset.id, ...P[el.dataset.id], v: P[el.dataset.id].xyz }));
const nearest = it => items.filter(o => o !== it).map(o => ({ o, d: Math.hypot(...o.v.map((x, i) => x - it.v[i])) })).sort((a, b) => a.d - b.d).slice(0, 3).map(x => x.o);
items.forEach(it => it.nn = nearest(it));
let SW = 0, SH = 0, yaw = .5, pitch = -.25, spin = RM ? 0 : .0018, drag = null, hot = null, seen = false, moved = false, focus = new Set(), focusT = 0;
const focusOn = ids => { focus = new Set(ids.filter(id => P[id])); focusT = performance.now() + 9000; };
const ssize = () => { const r = space.getBoundingClientRect(); SW = r.width; SH = r.height; links.setAttribute('viewBox', `0 0 ${SW} ${SH}`); };
ssize(); s.on(window, 'resize', ssize);
s.io(es => seen = es[0].isIntersecting).observe(space);
const project = v => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x = v[0] * cy - v[2] * sy, z = v[0] * sy + v[2] * cy, y2 = v[1] * cp - z * sp, z2 = v[1] * sp + z * cp;
  const f = 1 / (1 + z2 * .32), sc = Math.min(SW * .46, SH * .42);
  return { x: SW / 2 + x * sc * f, y: SH / 2 + y2 * sc * f, z: z2, f };
};
s.on(space, 'pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; moved = false; });
s.on(window, 'pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 4) moved = true;
  yaw = drag.yaw + dx * .007; pitch = clamp(drag.pitch + dy * .005, -1.1, 1.1); });
s.on(window, 'pointerup', () => { drag = null; });
cardsEl.forEach((el, i) => {
  s.on(el, 'click', e => { if (moved) { e.preventDefault(); e.stopImmediatePropagation(); moved = false; } }, { capture: true });
  s.on(el, 'pointerenter', () => { hot = items[i]; });
  s.on(el, 'pointerleave', () => { if (hot === items[i]) hot = null; });
  s.on(el, 'dragstart', e => e.preventDefault());
});
s.tick(() => {
  if (!seen || !SW) return;
  if (!drag && !hot) yaw += spin;
  const pos = items.map(it => ({ it, q: project(it.v) }));
  pos.sort((a, b) => b.q.z - a.q.z).forEach(({ it, q }, k) => {
    const lit = !hot && focus.has(it.id) && performance.now() < focusT;
    const sc = q.f * (hot === it ? 1.18 : lit ? 1.14 : 1), dim = hot ? hot !== it && !hot.nn.includes(it) : focus.size && performance.now() < focusT && !lit;
    it.el.classList.toggle('lit', lit);
    it.q = q;
    it.el.style.transform = `translate3d(${q.x}px, ${q.y}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    it.el.style.zIndex = hot === it ? 999 : k + 1;
    it.el.style.opacity = dim ? .28 : clamp(1.15 - q.z * .45, .45, 1);
  });
  let l = '';
  items.forEach(it => { const o = it.nn[0]; l += `<line x1="${it.q.x}" y1="${it.q.y}" x2="${o.q.x}" y2="${o.q.y}" stroke="#111214" stroke-opacity=".14"/>`; });
  if (!hot && focus.size > 1 && performance.now() < focusT) { const f = items.filter(i => focus.has(i.id)); f.forEach((a, i) => f.slice(i + 1).forEach(b => { l += `<line x1="${a.q.x}" y1="${a.q.y}" x2="${b.q.x}" y2="${b.q.y}" stroke="#ff3d17" stroke-width="2"/>`; })); }
  if (hot) hot.nn.forEach(o => { l += `<line x1="${hot.q.x}" y1="${hot.q.y}" x2="${o.q.x}" y2="${o.q.y}" stroke="#ff3d17" stroke-width="2" stroke-dasharray="6 5"/>`; });
  links.innerHTML = l;
  if (hot) {
    info.hidden = false; $('b', info).textContent = hot.n; $('.t', info).textContent = hot.tag; $('p', info).textContent = hot.what;
    $('.nn', info).textContent = 'Nearest: ' + hot.nn.map(o => o.n).join(', ');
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
  for (let i = 0; i <= 4; i++) { const y = pad + (H2 - pad * 2) * i / 4; grid += `<line x1="${pad}" x2="${W2 - pad}" y1="${y}" y2="${y}" stroke="rgba(17,18,20,.1)"/>`; }
  marks = ck.map((_, i) => ({ x: xs(i), y: L(xs(i)) }));
  const flip = y => y;   // y grows downward, so the curve starts high and falls as the run goes on
  loss.innerHTML = grid + `<text x="${pad}" y="16" class="ax">loss</text><text x="${W2 - pad}" y="${H2 - 6}" class="ax" text-anchor="end">steps →</text>`
    + `<path id="lp" d="${d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => x + ' ' + flip(+y).toFixed(1))}" fill="none" stroke="#111214" stroke-width="2"/>`
    + marks.map((m, i) => `<g class="mk" data-i="${i}"><line x1="${m.x}" x2="${m.x}" y1="${pad}" y2="${H2 - pad}" stroke="rgba(17,18,20,.15)" stroke-dasharray="3 4"/><circle cx="${m.x}" cy="${flip(m.y)}" r="5"/><text x="${m.x + 8}" y="${flip(m.y) - 10}" class="ax">${i < n - 1 ? String(i + 1).padStart(2, '0') : 'next'}</text></g>`).join('');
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
