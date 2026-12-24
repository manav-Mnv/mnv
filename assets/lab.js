/* mnv.model — the Lab. Loaded on demand by site.js when a page holds [data-lab].
   window.mnvLab(scope, app) wires every section; scope gives on/tick/io that are torn down on navigation. */
window.mnvLab = (s, app) => {
const $ = (q, r = app) => r.querySelector(q), $$ = (q, r = app) => [...r.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(2, devicePixelRatio || 1);
const host = $('[data-lab]'); if (!host) return;
const P = JSON.parse(host.dataset.lab);
const open = href => { const a = document.createElement('a'); a.href = href; if (/^https?:/.test(href) && !href.includes(location.host)) { a.target = '_blank'; a.rel = 'noopener'; } document.body.append(a); a.click(); a.remove(); };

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

/* ===================== (01) predict ===================== */
const tip = document.createElement('div'); tip.className = 'tip mono'; tip.hidden = true; $('.gen-wrap').append(tip);
function showTip(el) {
  const pk = picks[+el.dataset.i]; if (!pk) return;
  tip.innerHTML = `<span class="tip-h">Step ${+el.dataset.i + 1} · p = ${pk.p.toFixed(2)}</span>` + pk.alts.map(a => `<span class="${a.n === pk.n ? 'on' : ''}"><b>${esc(a.n.t.trim() || a.n.t)}</b><em class="num">${(a.p * 100).toFixed(0)}%</em></span>`).join('');
  tip.hidden = false;
  const w = $('.gen-wrap').getBoundingClientRect(), r = el.getClientRects()[0] || el.getBoundingClientRect();
  tip.style.left = clamp(r.left - w.left, 0, Math.max(0, w.width - tip.offsetWidth)) + 'px';
  tip.style.top = (r.bottom - w.top + 10) + 'px';
}
const gen = $('#gen'), dist = $('#dist'), tIn = $('#gTemp'), tV = $('#gTv'), ent = $('#gEnt'), bAuto = $('#gAuto');
let node = ROOT, path = [ROOT], picks = [], temp = +tIn.value, auto = !RM, autoT = 0;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function renderGen() {
  let h = `<span class="prompt">${esc(ROOT.t)}</span>`;
  picks.forEach((pk, i) => {
    const conf = pk.p > .5 ? 'hi' : pk.p > .25 ? 'mid' : 'lo';
    h += `<span class="tok ${conf}" data-i="${i}" tabindex="0">${esc(pk.n.t)}</span>`;
  });
  if (node.end) { const pr = P[node.end]; h += ` <a class="land mono" href="${pr.href}" ${pr.case ? '' : 'target="_blank" rel="noopener"'} style="--pc:${pr.pc}">→ ${esc(pr.n)}</a>`; }
  else h += '<span class="caret"></span>';
  gen.innerHTML = h;
}
function renderDist(flash) {
  if (node.end) { dist.innerHTML = '<p class="done mono">End of sequence. Press Reset, or let Auto sample again.</p>'; ent.textContent = 'H = 0.00 bits'; return; }
  const ps = probs(node, temp);
  ent.textContent = 'H = ' + (-ps.reduce((a, p) => a + p * Math.log2(p), 0)).toFixed(2) + ' bits';
  dist.innerHTML = node.c.map((k, i) => `<button class="drow${flash === i ? ' hit' : ''}" type="button" data-i="${i}"><span class="dt">${esc(k.t.trim())}</span><span class="db"><i style="width:${(ps[i] * 100).toFixed(1)}%"></i></span><span class="dp mono num">${(ps[i] * 100).toFixed(1)}%</span></button>`).join('');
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
s.on($('#gStep'), 'click', () => { auto = false; bAuto.classList.remove('on'); sample(); });
s.on($('#gReset'), 'click', reset);
s.on(gen, 'pointerover', e => { const t = e.target.closest('.tok'); if (t) showTip(t); });
s.on(gen, 'pointerout', e => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest('.tok')) tip.hidden = true; });
s.on(gen, 'focusin', e => { const t = e.target.closest('.tok'); if (t) showTip(t); });
s.on(gen, 'focusout', () => tip.hidden = true);
s.on(bAuto, 'click', () => { auto = !auto; bAuto.classList.toggle('on', auto); autoT = 0; });
s.on(tIn, 'input', () => { temp = +tIn.value; tV.textContent = temp.toFixed(2); renderDist(); drawTree(); });
s.on(dist, 'click', e => { const b = e.target.closest('.drow'); if (b) { auto = false; bAuto.classList.remove('on'); choose(+b.dataset.i); } });
s.on(app, 'keydown', e => { if (e.key === 'Enter' && document.activeElement === document.body && inView(host)) { auto = false; bAuto.classList.remove('on'); sample(); } });
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
bAuto.classList.toggle('on', auto);
s.tick(t => {
  if (!auto || !inView(host)) return;
  if (!autoT) autoT = t + 900;
  if (t < autoT) return;
  if (node.end) { reset(); autoT = t + 1100; } else { sample(); autoT = t + (node.end ? 2800 : 1000); }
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
let SW = 0, SH = 0, yaw = .5, pitch = -.25, spin = RM ? 0 : .0018, drag = null, hot = null, seen = false, moved = false;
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
    const sc = q.f * (hot === it ? 1.18 : 1), dim = hot && hot !== it && !hot.nn.includes(it);
    it.q = q;
    it.el.style.transform = `translate3d(${q.x}px, ${q.y}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
    it.el.style.zIndex = hot === it ? 999 : k + 1;
    it.el.style.opacity = dim ? .28 : clamp(1.15 - q.z * .45, .45, 1);
  });
  let l = '';
  items.forEach(it => { const o = it.nn[0]; l += `<line x1="${it.q.x}" y1="${it.q.y}" x2="${o.q.x}" y2="${o.q.y}" stroke="#111214" stroke-opacity=".14"/>`; });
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

/* ===================== (06) inference: scripted answers, streamed with confidence ===================== */
const R = [
  [/hallmark|innodata|benchmark|harbor|task factory/i, "Hallmark is my solo entry for the Innodata AI Hackathon 2026: a pipeline that turns a pinned repository into coding tasks for AI agents, each with evidence it is valid and cannot be reward-hacked. On click, all 5 tasks passed every gate.",
    "Hallmark = coding tasks ki factory, AI agents ke liye. Har task ke saath proof ki woh valid hai aur cheat nahi ho sakta. Solo banaya, Innodata hackathon ke liye."],
  [/mobby|notch|lyrics|macos/i, "Mobby is my free, open-source macOS app that turns the notch into a music player with synced lyrics and a lock-screen widget. No login, no telemetry.",
    "Mobby = Mac ka notch ab gaana gaata hai, lyrics ke saath. Free, open source, koi login nahi."],
  [/hound|aml|launder|fraud|graph/i, "Hound is an anti-money-laundering tool my team built for WeMakeDevs × FalkorDB Graph Hacks 2026. AI agents trace suspicious money through a graph database and draft an evidence-backed report. A human makes the final decision.",
    "Hound = AI jasoos for banks. Paisa kahan se kahan gaya, graph mein trace karta hai, report likhta hai with proof. Final faisla insaan ka."],
  [/lume|ar journal|memory|museum|arkit/i, "LUME (Light Unveils Memory Environment) is an AR journal I built for the Swift Student Challenge. Each memory becomes a 3D museum stand placed in the direction where it happened, using ARKit, RealityKit and GPS bearings.",
    "LUME = diary jisme tum chal sakte ho. Har memory ek 3D museum stand ban jaati hai, us direction mein jahan woh hua tha. ARKit + RealityKit."],
  [/fragment|wwdc|swift student|pencil/i, "Fragments is my WWDC26 Swift Student Challenge entry: an interactive story where you draw yourself into each scene with PencilKit. Built with SwiftUI and AVFoundation.",
    "Fragments meri WWDC26 entry hai. Story mein tum khud ko draw karte ho Apple Pencil se. Thoda emotional project hai, honestly."],
  [/project|built|portfolio|repos|github/i, "Featured: Hound, Hallmark, Mobby, LUME, Fragments and The Room. Also IntelliCredit AI, Code Review OpenEnv, Puma, the Apple Lab kiosk, EchoNav, PO, BLOOM, SwiftSteps and more. The embedding space above shows how they relate.",
    "Sabse bade: Hound, Hallmark, Mobby, LUME, Fragments aur The Room. Baaki upar embedding space mein dekho, sab connected hai."],
  [/now|up to|working|currently|research|gsoc|next/i, "Right now: AI/ML research, prepping for GSoC, helping run the Swift Coding Club, and GDG Baroda meetups every month.",
    "Abhi: AI/ML research, GSoC ki taiyari, club manage karna, aur GDG Baroda meetups."],
  [/study|college|university|degree|parul/i, "B.Tech in Computer Science with an AI/ML specialization at Parul University in Vadodara.", "Parul University, Vadodara. CSE with AI/ML."],
  [/collab|together|hire|intern|job|work with|contact|reach|email/i, "Yes. I'm open to internships, research collaborations and hackathon teams. Write to me by email from the Contact page, or find me on LinkedIn (mnvdev) and GitHub (manav-Mnv).",
    "Haan bilkul! Internship, hackathon, side project, sab chalega. Contact page se email karo, ya LinkedIn pe mnvdev."],
  [/hinglish|hindi|bolo|bhai/i, "Haan bhai. Main AI agents banata hoon jo apna kaam dikhate hain, aur Swift apps jo feel karwate hain. Kuch banana hai? Ping karo.",
    "Haan bhai. Main AI agents banata hoon jo apna kaam dikhate hain, aur Swift apps jo feel karwate hain. Kuch banana hai? Ping karo."],
  [/skill|stack|language|python|swift|c\+\+/i, "Python and AI agents for the research side, Swift and SwiftUI for apps, Cypher and graph algorithms from Hound, plus C++ for fundamentals.",
    "Python + agents for AI, Swift for apps, Cypher for graphs, C++ for basics."],
  [/who|you|about|name/i, "I'm Manav Sinh (mnv), an AI/ML student at Parul University who builds AI agents and Swift apps.", "Manav here, ya mnv. Student, builder, part-time money-launderer-catcher."],
];
let lang = 'en', streamId = 0;
const out = $('#out'), stat = $('#outStat'), q = $('#q');
const answer = text => { const hit = R.find(([re]) => re.test(text)); if (hit) return lang === 'en' ? hit[1] : hit[2];
  return lang === 'en' ? "That wasn't in my training data. Try asking about Hound, LUME or what I'm up to." : "Yeh mere training data mein nahi tha. Hound ya LUME ke baare mein pucho."; };
const hash = w => { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 9973; };
async function stream(text) {
  const id = ++streamId, words = text.split(/(\s+)/);
  out.innerHTML = ''; let n = 0, sum = 0;
  for (const w of words) {
    if (id !== streamId) return;
    if (/^\s+$/.test(w)) { out.append(w); continue; }
    const p = /^(the|a|and|of|to|is|in|my|I|for|with)$/i.test(w) ? .9 + hash(w) * .09 : .42 + hash(w) * .56;
    const sp = document.createElement('span'); sp.className = 'ot ' + (p > .8 ? 'hi' : p > .6 ? 'mid' : 'lo'); sp.textContent = w; sp.title = `p = ${p.toFixed(2)}`;
    out.append(sp); n++; sum += p;
    stat.textContent = `tokens ${n} · mean p ${(sum / n).toFixed(2)}`;
    if (!RM) await new Promise(r => setTimeout(r, 38 + Math.random() * 40));
  }
}
s.on($('#ask'), 'submit', e => { e.preventDefault(); if (q.value.trim()) stream(answer(q.value)); });
$$('[data-q]').forEach(b => s.on(b, 'click', () => { q.value = b.dataset.q; stream(answer(b.dataset.q)); }));
$$('[data-lang]').forEach(b => s.on(b, 'click', () => { lang = b.dataset.lang; $$('[data-lang]').forEach(x => x.classList.toggle('on', x === b)); if (q.value.trim()) stream(answer(q.value)); }));
let asked = false;
s.io(es => { if (es[0].isIntersecting && !asked) { asked = true; q.value = 'What is Hound?'; stream(answer(q.value)); } }, { threshold: .4 }).observe(out.parentElement);

renderGen(); renderDist(); drawTree();
if (document.fonts) document.fonts.ready.then(drawTree);
};
