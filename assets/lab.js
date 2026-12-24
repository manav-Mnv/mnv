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
    T(' that show their work', 2.1, [T('.', 2, null, 'hound'), T(', citing every query.', 1.2, null, 'hound')]),
    T(' with memory', 1.2, [T(' kept in a graph.', 2, null, 'hound')]),
    T(' that read credit files', .9, [T('.', 2, null, 'credit')]),
    T(' that review code', .8, [T(' like a senior engineer.', 2, null, 'review')]),
  ]),
  T(' Swift apps', 1.8, [
    T(' you can walk through', 1.6, [T(' in AR.', 2, null, 'lume')]),
    T(' you draw yourself into', 1.5, [T('.', 2, null, 'fragments')]),
    T(' that keep you private', 1.1, [T('.', 2, null, 'the-room')]),
    T(' that teach Swift', .8, [T(' to beginners.', 2, null, 'steps')]),
  ]),
  T(' campus tools', 1.1, [
    T(' for Parul University', 1.4, [T(' events.', 2, null, 'puma')]),
    T(' that check you in', 1.0, [T(' by face.', 2, null, 'lab')]),
    T(' on WhatsApp', .7, [T('.', 2, null, 'hub')]),
  ]),
  T(' on-device AI', .9, [
    T(' that sees for you', 1.2, [T('.', 2, null, 'echo')]),
    T(' that listens', 1.0, [T(' to how you feel.', 2, null, 'po')]),
  ]),
  T(' a research habit', .5, [T(', one log at a time.', 2, null, 'research')]),
]);
(function link(n, parent, depth) { n.parent = parent; n.depth = depth; n.c.forEach(k => link(k, n, depth + 1)); })(ROOT, null, 0);
const probs = (n, temp) => { const e = n.c.map(k => Math.exp(k.l / temp)), z = e.reduce((a, b) => a + b, 0); return e.map(v => v / z); };

/* ===================== (01) predict ===================== */
const gen = $('#gen'), dist = $('#dist'), tIn = $('#gTemp'), tV = $('#gTv'), ent = $('#gEnt'), bAuto = $('#gAuto');
let node = ROOT, path = [ROOT], picks = [], temp = +tIn.value, auto = !RM, autoT = 0;
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function renderGen() {
  let h = `<span class="prompt">${esc(ROOT.t)}</span>`;
  picks.forEach((pk, i) => {
    const conf = pk.p > .5 ? 'hi' : pk.p > .25 ? 'mid' : 'lo';
    h += `<span class="tok ${conf}" data-i="${i}" tabindex="0">${esc(pk.n.t)}<i class="pop mono">${pk.alts.map(a => `<span class="${a.n === pk.n ? 'on' : ''}"><b>${esc(a.n.t.trim() || a.n.t)}</b><em class="num">${(a.p * 100).toFixed(0)}%</em></span>`).join('')}</i></span>`;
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
const leaves = []; (function walk(n) { if (!n.c.length) leaves.push(n); n.c.forEach(walk); })(ROOT);
const NS = 'http://www.w3.org/2000/svg';
function drawTree() {
  const W = Math.max(svg.parentElement.clientWidth, 900), rowH = 34, H = leaves.length * rowH + 20;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.style.width = W + 'px'; svg.style.height = H + 'px';
  const colX = [0, W * .15, W * .33, W * .6];
  leaves.forEach((l, i) => l.y = 20 + i * rowH);
  (function pos(n) { n.c.forEach(pos); n.x = colX[n.depth]; if (n.c.length) n.y = n.c.reduce((a, k) => a + k.y, 0) / n.c.length; })(ROOT);
  const onPath = new Set(path);
  let h = '';
  ROOT.jp = 1;
  (function edges(n) {
    const ps = n.c.length ? probs(n, temp) : [];
    n.c.forEach((k, i) => {
      k.jp = n.jp * ps[i];                     // chance of reaching this token from the prompt
      const x1 = n.x + labelW(n), y1 = n.y, x2 = k.x - 6, y2 = k.y, mx = (x1 + x2) / 2, hot = onPath.has(k) && onPath.has(n);
      h += `<path d="M${x1} ${y1} C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}" fill="none" stroke="${hot ? '#ff3d17' : '#111214'}" stroke-opacity="${hot ? 1 : .2 + Math.sqrt(k.jp) * .55}" stroke-width="${(hot ? 1.5 : 0) + 1 + Math.sqrt(k.jp) * 9}"/>`;
      edges(k);
    });
  })(ROOT);
  (function nodes(n) {
    const hot = onPath.has(n);
    h += `<text x="${n.x}" y="${n.y + 5}" class="tn${hot ? ' hot' : ''}${n.depth === 0 ? ' root' : ''}">${esc(n.t.trim())}</text>`;
    if (n.end) { const pr = P[n.end]; h += `<a href="${pr.href}" class="tl"${pr.case ? '' : ' target="_blank"'}><text x="${n.x + labelW(n) + 12}" y="${n.y + 5}" class="tp${hot ? ' hot' : ''}">→ ${esc(pr.n)}</text></a>`; }
    n.c.forEach(nodes);
  })(ROOT);
  svg.innerHTML = h;
}
const measureCtx = document.createElement('canvas').getContext('2d');
const labelW = n => { measureCtx.font = n.depth === 0 ? '700 18px Archivo, Arial' : '500 14px Archivo, Arial'; return measureCtx.measureText(n.t.trim()).width + 10; };
s.on(window, 'resize', drawTree);

/* ===================== (03) embedding space: a 3D point cloud on a 2D canvas ===================== */
const cv = $('#cloud'), g = cv.getContext('2d'), card = $('#sCard');
const ids = Object.keys(P), pts = ids.map(id => ({ id, ...P[id], v: P[id].xyz }));
const dust = []; { let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, gs = () => (r() + r() + r() - 1.5) * .5;
  pts.forEach(p => { for (let i = 0; i < 46; i++) dust.push([p.v[0] + gs() * .55, p.v[1] + gs() * .55, p.v[2] + gs() * .55]); }); }
const near = p => pts.filter(q => q !== p).map(q => ({ q, d: Math.hypot(...q.v.map((x, i) => x - p.v[i])) })).sort((a, b) => a.d - b.d).slice(0, 3);
let W = 0, H = 0, yaw = .6, pitch = -.35, vy = RM ? 0 : .0025, drag = null, hover = null, mx = -1, my = -1, visible = false;
const size = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); g.setTransform(DPR, 0, 0, DPR, 0, 0); };
size(); s.on(window, 'resize', size);
s.io(es => visible = es[0].isIntersecting).observe(cv);
const proj = v => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  let x = v[0] * cy - v[2] * sy, z = v[0] * sy + v[2] * cy, y = v[1];
  const y2 = y * cp - z * sp, z2 = y * sp + z * cp;
  const f = 1 / (1 + z2 * .28), sc = Math.min(W, H) * .36;
  return { x: W / 2 + x * sc * f, y: H / 2 + y2 * sc * f, z: z2, f };
};
s.on(cv, 'pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw, pitch }; cv.setPointerCapture(e.pointerId); });
s.on(cv, 'pointermove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
  if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * .008; pitch = clamp(drag.pitch + (e.clientY - drag.y) * .006, -1.3, 1.3); } });
s.on(cv, 'pointerup', e => { const moved = drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5; drag = null; if (!moved && hover) open(hover.href); });
s.on(cv, 'pointerleave', () => { mx = my = -1; if (!drag) hover = null; });
s.tick(() => {
  if (!visible || !W) return;
  if (!drag) yaw += vy;
  g.clearRect(0, 0, W, H);
  // axes
  [[1, 0, 0, 'PC1'], [0, 1, 0, 'PC2'], [0, 0, 1, 'PC3']].forEach(([a, b, c, lab]) => {
    const o = proj([0, 0, 0]), e = proj([a * 1.25, b * 1.25, c * 1.25]), e2 = proj([-a * 1.25, -b * 1.25, -c * 1.25]);
    g.strokeStyle = 'rgba(17,18,20,.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(e2.x, e2.y); g.lineTo(e.x, e.y); g.stroke();
    g.fillStyle = 'rgba(17,18,20,.45)'; g.font = '10px "IBM Plex Mono", monospace'; g.fillText(lab, e.x + 4, e.y - 4);
  });
  for (const d of dust) { const p = proj(d); g.fillStyle = `rgba(17,18,20,${clamp(.08 + (1 - p.z) * .12, .04, .3)})`; g.fillRect(p.x - 1, p.y - 1, 2, 2); }
  const P2 = pts.map(p => ({ p, s: proj(p.v) })).sort((a, b) => b.s.z - a.s.z);
  if (!drag) { hover = null; let best = 22; P2.forEach(({ p, s: q }) => { const d = Math.hypot(q.x - mx, q.y - my); if (d < best) { best = d; hover = p; } }); }
  cv.style.cursor = hover ? 'pointer' : drag ? 'grabbing' : 'grab';
  if (hover) {
    const h = proj(hover.v);
    near(hover).forEach(({ q }) => { const o = proj(q.v); g.strokeStyle = '#ff3d17'; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(h.x, h.y); g.lineTo(o.x, o.y); g.stroke(); g.setLineDash([]); });
  }
  for (const { p, s: q } of P2) {
    const r = (hover === p ? 11 : 7) * q.f;
    g.fillStyle = p.pc; g.beginPath(); g.arc(q.x, q.y, r, 0, 6.283); g.fill();
    if (p.pc === '#ebecee' || p.pc === '#d4d6da') { g.strokeStyle = '#111214'; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = hover === p ? '#ff3d17' : `rgba(17,18,20,${clamp(.85 - q.z * .5, .3, .9)})`; g.font = `${hover === p ? 650 : 500} ${hover === p ? 14 : 11.5}px Archivo, Arial`; g.fillText(p.n, q.x + r + 6, q.y + 4);
  }
  if (hover) {
    card.hidden = false;
    $('b', card).textContent = hover.n; $('.t', card).textContent = hover.tag; $('p', card).textContent = hover.what;
    $('.nn', card).textContent = 'Nearest: ' + near(hover).map(x => x.q.n).join(', ');
  } else card.hidden = true;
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
  [/hound|aml|launder|fraud|graph/i, "Hound is an anti-money-laundering tool my team built for WeMakeDevs × FalkorDB Graph Hacks 2026. AI agents trace suspicious money through a graph database and draft an evidence-backed report. A human makes the final decision.",
    "Hound = AI jasoos for banks. Paisa kahan se kahan gaya, graph mein trace karta hai, report likhta hai with proof. Final faisla insaan ka."],
  [/lume|ar journal|memory|museum|arkit/i, "LUME (Light Unveils Memory Environment) is an AR journal I built for the Swift Student Challenge. Each memory becomes a 3D museum stand placed in the direction where it happened, using ARKit, RealityKit and GPS bearings.",
    "LUME = diary jisme tum chal sakte ho. Har memory ek 3D museum stand ban jaati hai, us direction mein jahan woh hua tha. ARKit + RealityKit."],
  [/fragment|wwdc|swift student|pencil/i, "Fragments is my WWDC26 Swift Student Challenge entry: an interactive story where you draw yourself into each scene with PencilKit. Built with SwiftUI and AVFoundation.",
    "Fragments meri WWDC26 entry hai. Story mein tum khud ko draw karte ho Apple Pencil se. Thoda emotional project hai, honestly."],
  [/project|built|portfolio|repos|github/i, "Featured: Hound, LUME, Fragments and The Room. Also IntelliCredit AI, Code Review OpenEnv, Puma, the Apple Lab kiosk, EchoNav, PO, BLOOM, SwiftSteps and more. The embedding space above shows how they relate.",
    "Sabse bade: Hound, LUME, Fragments aur The Room. Baaki upar embedding space mein dekho, sab connected hai."],
  [/now|up to|working|currently|research|gsoc|next/i, "Right now: AI/ML research, prepping for GSoC, helping run the Swift Coding Club, and GDG Baroda meetups every month.",
    "Abhi: AI/ML research, GSoC ki taiyari, club manage karna, aur GDG Baroda meetups."],
  [/study|college|university|degree|parul/i, "B.Tech in Computer Science with an AI/ML specialization at Parul University in Vadodara.", "Parul University, Vadodara. CSE with AI/ML."],
  [/collab|together|hire|intern|job|work with|contact|reach|email/i, "Yes. I'm open to internships, research collaborations and hackathon teams. Email mnv.sinh017@gmail.com, or find me on LinkedIn (mnvdev) and GitHub (manav-Mnv).",
    "Haan bilkul! Internship, hackathon, side project, sab chalega. Mail karo mnv.sinh017@gmail.com, ya LinkedIn pe mnvdev."],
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
