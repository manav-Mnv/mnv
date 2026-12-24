/* MANAV-1's brain. Two levels:
   1. Core: instant, ~30 KB. Retrieves facts from assets/kb.json (BM25 + fuzzy project names) and handles intents:
      small talk, maths, time, glossary of AI/Swift terms, comparisons, lists, follow-ups ("what is it built with?").
   2. Full brain: Qwen2.5-0.5B-Instruct running in the visitor's browser (transformers.js, WebGPU or WASM),
      grounded with the same retrieved facts, so it can answer anything. Real next-token probabilities are captured
      with a logits processor for the "under the hood" panel.
   window.MNVBrain.create({ kb, pre }) -> brain */
window.MNVBrain = (() => {
'use strict';
const STOP = new Set('a an the is are was were be been am do does did of to in on for with and or but at by from as it its this that these those i me my you your he his him she her we our they them what which who whom whose how why when where can could would should will shall may might must about tell me please give show know any some there here have has had just also into than then so if not no yes'.split(' '));
const SYN = { app: 'apps', ios: 'swift', iphone: 'swift', apple: 'swift', mac: 'macos', ml: 'ai', llm: 'ai agents', agent: 'agents', bot: 'agents', college: 'university', uni: 'university',
  degree: 'study', tech: 'stack', languages: 'skills', language: 'skills', tools: 'stack', hire: 'contact', job: 'contact', internship: 'contact', mail: 'email', baroda: 'vadodara',
  hackathons: 'hackathon', hack: 'hackathon', won: 'hackathon', award: 'hackathon', awards: 'hackathon', laundering: 'aml', fraud: 'aml', graph: 'graphs', journal: 'memory', android: 'kotlin' };
const norm = t => (t || '').toLowerCase().replace(/[’`]/g, "'").replace(/[^a-z0-9+#.\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
const stem = w => w.length > 4 ? w.replace(/(ings|ing|ed|es|s)$/, '') : w;
const toks = t => norm(t).split(' ').filter(w => w && !STOP.has(w)).flatMap(w => { const s = SYN[w]; return s ? [w, ...s.split(' ')] : [w]; }).map(stem);
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length]; };
const pick = (arr, seed) => arr[Math.abs(seed | 0) % arr.length];
const hash = w => { let h = 7; for (const c of w) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
const HI = /\b(kya|hai|hain|kaise|kaisa|kaun|kon|batao|bata|karte|karta|mujhe|aap|tum|tumhara|tera|kitne|kahan|kaha|kab|kyu|kyun|bhai|yaar|haan|nahi|accha|acha|kuch|bolo|samjhao)\b/;

/* ------------------------------------------------ glossary: AI, data and Apple terms, with links to his work */
const GLOSS = [
  [/\b(llm|large language model)s?\b/, 'An LLM is a neural network trained to predict the next token of text. Scale that up and it can follow instructions, write code and answer questions. The full brain in this Lab is a small one, Qwen2.5 0.5B.'],
  [/\b(slm|small language model)s?\b/, 'A small language model is an LLM with well under a few billion parameters, small enough to run on a laptop or phone. MANAV-1\'s full brain is one: Qwen2.5 0.5B, running in your browser.'],
  [/\btransformers?\b(?!\.js)/, 'A transformer is the neural-network architecture behind modern LLMs. Its key idea is attention: every token looks at every other token to decide what matters, all in parallel.'],
  [/\battention\b/, 'Attention lets each token weigh every other token when building its meaning. In "the bank of the river", attention links "bank" to "river", not to money.'],
  [/\b(rag|retrieval.augmented)\b/, 'RAG (retrieval-augmented generation) means fetching relevant documents first and handing them to the model as context, so answers are grounded in facts. MANAV-1 does exactly this with facts about Manav.'],
  [/\bembeddings?\b/, 'An embedding turns something (a word, a document, a project) into a vector of numbers, so similar things land close together. The embedding space on this page places Manav\'s projects that way.'],
  [/\btokens?\b|\btokeni[sz]/, 'A token is the unit a language model reads and writes: a word, part of a word or a symbol. Models generate one token at a time, each time picking from a probability distribution.'],
  [/\btemperature\b/, 'Temperature scales the model\'s probabilities before sampling. Low temperature means safe, predictable picks; high temperature means more surprising ones.'],
  [/\bsoftmax\b/, 'Softmax turns a list of raw scores (logits) into probabilities that add up to 1. Bigger scores get exponentially more of the share.'],
  [/\blogits?\b/, 'Logits are the raw scores a model gives every possible next token before softmax turns them into probabilities.'],
  [/\b(agentic|ai agents?|agents?)\b/, 'An AI agent is an LLM that can take actions: call tools, query databases, check results and loop until done. Hound and Hallmark are Manav\'s agent projects.'],
  [/\bmcp\b|model context protocol/, 'MCP (Model Context Protocol) is an open standard for connecting AI models to tools and data sources. Hound uses it to give its agents read-only graph queries.'],
  [/\b(graph database|graph db|falkordb|neo4j)\b/, 'A graph database stores data as nodes and relationships, so questions like "who sent money to whom, three hops out" are fast. Hound runs on FalkorDB for exactly that.'],
  [/\bcypher\b/, 'Cypher is the query language for graph databases: you draw the pattern you want, like (a)-[:SENT]->(b), and the database finds it. Hound cites a Cypher query for every sentence it writes.'],
  [/\b(fine.?tun\w*)\b/, 'Fine-tuning means training an existing model a bit more on your own data, so it picks up a style or skill without training from scratch.'],
  [/\bquantiz\w*/, 'Quantization stores a model\'s weights in fewer bits (say 4 instead of 16), so it gets several times smaller and faster with little loss in quality. That\'s how a 0.5B model fits in a browser.'],
  [/\bonnx\b/, 'ONNX is a portable file format for neural networks, so a model trained in PyTorch can run elsewhere, even in a browser with ONNX Runtime Web.'],
  [/\bwebgpu\b/, 'WebGPU lets web pages use your graphics card for computation. The full brain uses it when your browser supports it, and falls back to WebAssembly otherwise.'],
  [/\b(overfit\w*)\b/, 'Overfitting is when a model memorises its training data instead of learning the pattern, so it fails on anything new. The model card admits MANAV-1 overfits on Swift.'],
  [/\bgradient descent\b|\bbackprop\w*/, 'Gradient descent trains a network by nudging every weight a little in the direction that lowers the loss. Backpropagation is how those directions are computed, layer by layer.'],
  [/\b(neural network|deep learning)s?\b/, 'A neural network is layers of simple units whose weights are learned from data. Deep learning just means many layers.'],
  [/\b(machine learning)\b/, 'Machine learning is getting computers to learn patterns from data instead of following hand-written rules. Manav studies it on the AI/ML track at Parul University.'],
  [/\b(aml|anti.money.laundering)\b/, 'AML (anti-money laundering) is how banks detect money being moved to hide where it came from. Hound is Manav\'s AML investigation tool.'],
  [/\bswiftui\b/, 'SwiftUI is Apple\'s declarative UI framework: you describe what the screen should look like and it keeps the view in sync with your data. Most of Manav\'s apps use it.'],
  [/\b(arkit|realitykit|augmented reality)\b/, 'ARKit tracks the world through the camera; RealityKit renders 3D content into it. LUME uses both to place memories in the room around you.'],
  [/\bpencilkit\b/, 'PencilKit is Apple\'s framework for drawing with Apple Pencil or a finger. Fragments uses it so you can draw yourself into each scene.'],
  [/\bcore ?ml\b/, 'Core ML runs machine-learning models on Apple devices, on-device and private. The Apple Lab kiosk uses it for face recognition.'],
  [/\bswift\b(?! (coding|student|steps|club))/, 'Swift is Apple\'s programming language for iOS, macOS and more: fast, safe and pleasant to write. Manav uses it for LUME, Mobby, Fragments, The Room and more.'],
  [/\bpython\b/, 'Python is the main language of AI and data work. Manav uses it for Hound, Hallmark, IntelliCredit AI and his research with PyTorch.'],
  [/\bpytorch\b/, 'PyTorch is the most popular deep-learning framework. Manav trains with it on an Intel Arc GPU for his research log.'],
  [/\bgsoc\b|google summer of code/, 'Google Summer of Code is a program where students contribute to open-source projects with mentors over the summer. Manav is preparing for it.'],
];
const JOKES = [
  'Why did the neural network break up with the dataset? Too many issues it couldn\'t generalise from.',
  'I asked Swift for a joke. It returned an Optional, and it was nil.',
  'A graph database walks into a bar. Three hops later it knows who paid for everyone\'s drinks.',
  'My training loss went to zero. So did my ability to say anything new. Classic overfitting.',
  'There are 10 kinds of people: those who understand binary, and those who are still in their first semester.',
];

/* ------------------------------------------------ the core engine */
function Core(kb, pre) {
  const P = kb.projects, ids = Object.keys(P), chunks = kb.chunks;
  // BM25 index; keywords count twice
  const docs = chunks.map(c => { const t = toks(c.title + ' ' + c.text + ' ' + c.kw + ' ' + c.kw); const tf = {}; t.forEach(w => tf[w] = (tf[w] || 0) + 1); return { c, tf, len: t.length }; });
  const N = docs.length, avg = docs.reduce((a, d) => a + d.len, 0) / N, df = {};
  docs.forEach(d => Object.keys(d.tf).forEach(w => df[w] = (df[w] || 0) + 1));
  const vocab = Object.keys(df).filter(w => w.length > 3);
  const search = (q, k = 4) => {
    const qt = [...new Set(toks(q))];
    return docs.map(d => { let s = 0; qt.forEach(w => { const f = d.tf[w]; if (!f) return; const idf = Math.log(1 + (N - df[w] + .5) / (df[w] + .5)); s += idf * f * 2.2 / (f + 1.2 * (.25 + .75 * d.len / avg)); }); return { c: d.c, s }; })
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k);
  };
  const findProjects = q => {
    const n = ' ' + norm(q) + ' ', words = norm(q).split(' '), hits = [];
    ids.forEach(id => {
      const al = P[id].alias || [P[id].n.toLowerCase()];
      let pos = -1;
      for (const a of al) { const i = n.indexOf(' ' + a + ' '); if (i >= 0 && a.length > 2 && (pos < 0 || i < pos)) pos = i; }
      if (pos < 0) words.forEach((w, i) => { if (w.length >= 4 && al.some(a => !a.includes(' ') && a.length >= 4 && lev(w, a) <= 1)) pos = pos < 0 ? i * 3 : pos; });
      if (pos >= 0) hits.push({ id, pos });
    });
    return hits.sort((a, b) => a.pos - b.pos).map(h => h.id).filter((v, i, a) => a.indexOf(v) === i);
  };
  const href = id => P[id].case ? `${pre}work/${id}.html` : P[id].links[0][1];
  const link = id => `[${P[id].n}](${href(id)})`;
  const list = arr => arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
  const chunkOf = id => chunks.find(c => c.id === id);
  const CONTACT = `[Email](mailto:${kb.email}) · [LinkedIn](https://in.linkedin.com/in/mnvdev) · [GitHub](https://github.com/manav-Mnv)`;

  const FILTERS = [
    [/\b(swift|ios|iphone|apple|swiftui|mac|macos)\b/, p => p.sk.includes('swift'), 'Swift and Apple'],
    [/\b(ai|ml|agent|agents|llm|machine learning|intelligen)/, p => p.sk.includes('agents') || p.th.includes('agents') || p.sk.includes('ondevice'), 'AI'],
    [/\b(android|kotlin)\b/, p => p.sk.includes('kotlin'), 'Android'],
    [/\b(web|website|backend|next|react|frontend)\b/, p => p.sk.includes('web'), 'web'],
    [/\b(campus|college|university|club|student)\b/, p => p.th.includes('campus'), 'campus'],
    [/\b(health|wellness|care|mental|accessib)/, p => p.th.includes('care'), 'care and wellbeing'],
    [/\b(money|finance|bank|credit|fintech)\b/, p => p.th.includes('money'), 'money and risk'],
    [/\b(open.source|oss)\b/, p => p.th.includes('oss'), 'open-source'],
    [/\b(ar|augmented)\b/, p => p.sk.includes('ar'), 'AR'],
    [/\b(on.device|offline|privacy|private)\b/, p => p.sk.includes('ondevice'), 'on-device ML'],
    [/\b(hackathon|hack)\b/, p => /hack|challenge/i.test(p.tag), 'hackathon'],
    [/\b(teach|learning|course|beginner)/, p => p.th.includes('learning'), 'learning and teaching'],
  ];

  function project(id, q) {
    const p = P[id];
    if (/\b(stack|built with|made with|tech|technolog|language|framework|uses|use)\b/.test(q)) return `${p.n} is built with ${p.stack.replace(/ · /g, ', ')}.`;
    if (/\b(link|github|code|repo|demo|url|source|video|live|try)\b/.test(q)) return `${p.n}: ` + p.links.map(([t, u]) => `[${t}](${u})`).join(' · ') + (p.case ? ` · [Full story](${href(id)})` : '');
    if (/\b(team|who (built|made)|solo|with whom|members?)\b/.test(q)) return p.team ? `${p.n} was built by ${p.team}.` : `${p.n} is Manav's own project; the code is on his GitHub.`;
    if (/\b(work|result|proof|accura|tested|test|evaluat|perform|metric|score)/.test(q) && !/\bhow\b/.test(q)) return p.proof ? `${p.proof}` : `${p.n} doesn't have published results yet. It's listed as: ${p.tag}.`;
    if (/\bwhy\b/.test(q) && p.why) return p.why;
    let t = `${p.n} (${p.tag}). ${p.what}`;
    if (p.why) t += ' ' + p.why.split(/(?<=\.)\s/)[0];
    if (p.proof) t += ' ' + p.proof.split(/(?<=\.)\s/)[0];
    return t + ` Built with ${p.stack.replace(/ · /g, ', ')}. ` + (p.case ? `[Read the full story](${href(id)})` : `[See the code](${href(id)})`);
  }

  const ctx = { last: null };
  function reply(raw) {
    const q = norm(raw), hi = HI.test(q) && !/\b(what|how|who|why)\b/.test(q), seed = hash(q), out = (text, kind, extra = {}) => ({ text, kind, ...extra });
    if (!q) return out('Ask me something: about Manav, his projects, his skills, or anything about AI.', 'empty');
    let proj = findProjects(q);
    if (!proj.length && ctx.last && /\b(it|its|this|that|the project|the app|they|them)\b/.test(q)) proj = [ctx.last];
    const hits = search(raw), src = hits.slice(0, 3);
    const done = (text, kind, projects = proj) => { if (projects.length) ctx.last = projects[0]; return out(text, kind, { projects, sources: src }); };

    if (/^(hi+|hello+|hey+|yo|hola|namaste|namaskar|kem cho|sup|good (morning|afternoon|evening)|hii+)\b/.test(q) && q.split(' ').length < 6)
      return done(hi ? 'Namaste! Main MANAV-1 hoon, Manav ka chhota sa model. Uske projects, skills ya AI ke baare mein kuch bhi pucho.' : pick(['Hi! I\'m MANAV-1, a small model trained on Manav. Ask me about his projects, his skills, or anything about AI.', 'Hello! Ask me what Manav builds, what he\'s up to, or how I work.'], seed), 'greet', []);
    if (/\b(thanks|thank you|thx|ty|shukriya|dhanyavad)\b/.test(q)) return done(pick(['Any time.', 'Happy to help. Anything else?', 'You\'re welcome!'], seed), 'thanks', []);
    if (/^(bye|goodbye|see you|cya|ok bye|tata)\b/.test(q)) return done('Bye! If you want to talk to the real Manav: ' + CONTACT, 'bye', []);
    if (/\bhow are (you|u)\b|\bhow('s| is) it going\b|kaise ho|kya haal/.test(q)) return done(hi ? 'Main badhiya! Thoda chhota model hoon, par dil bada hai. Tum batao, kya jaanna hai?' : 'Running smoothly at 0 °C on your CPU. What would you like to know?', 'smalltalk', []);
    if (/\b(are you|r u) (real|human|ai|a bot|chatgpt|gpt|claude|gemini|alive|sentient)\b|\bwhat are you\b|\bwho are you\b|\bwhat model\b|\bhow do you work\b|\bhow (were|are) you (made|built|trained)\b/.test(q))
      return done(chunkOf('lab').text, 'self', []);
    if (/\bwhat can you do\b|\bhelp\b|\bwhat (should|can) i ask\b|\bcommands?\b/.test(q))
      return done('Try: "What is Hound?", "Swift projects?", "Hound vs Hallmark", "What\'s his stack?", "What is RAG?", "Can we work together?", or plain maths like 17*23. Turn on the full brain to ask anything at all.', 'help', []);
    if (/\bjoke|funny|make me laugh|mazak\b/.test(q)) return done(pick(JOKES, seed + Date.now() / 1000), 'joke', []);
    const m = raw.replace(/[×x](?=\s*\d)/g, '*').replace(/÷/g, '/').replace(/what('s| is)|calculate|compute|solve|equals|=|\?/gi, '').trim();
    if (/^[\d\s+\-*/().%^]+$/.test(m) && /\d/.test(m) && /[+\-*/%^]/.test(m)) {
      try { const v = Function('"use strict";return (' + m.replace(/\^/g, '**') + ')')(); if (Number.isFinite(v)) return done(`${m.replace(/\s+/g, ' ')} = ${+v.toFixed(10)}`, 'math', []); } catch (e) {}
    }
    if (/\b(time|date|day) (is it|today|now)\b|\bwhat('s| is) the (time|date)\b|\btoday'?s date\b/.test(q)) {
      const d = new Date(), f = o => d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...o });
      return done(`In Vadodara it's ${f({ hour: '2-digit', minute: '2-digit' })} IST on ${f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`, 'time', []);
    }
    if (/\b(age|how old|girlfriend|boyfriend|wife|married|single|salary|phone|mobile|number|address|religion|caste|family|parents|dob|birthday)\b/.test(q) && !proj.length)
      return done('That\'s not in my training data: I only know Manav\'s public work. Ask him directly if it matters: ' + CONTACT, 'private', []);
    if (/\bwhy\b.*\b(hire|choose|pick|work with|trust)\b|\b(strengths?|good fit)\b/.test(q)) return done(chunkOf('why').text, 'fact', []);
    if (/\b(write|compose|poem|story|essay|song|lyrics|translate|summari[sz]e|generate|code for|program to|recipe)\b/.test(q) && !proj.length)
      return out(hi ? 'Yeh kaam core model ke bas ka nahi. Full brain on karo, woh likh dega.' : "Writing that is beyond the core model: it only retrieves facts. Switch on the full brain (a real small LLM on your device) and it'll have a go.", 'unknown', { projects: [], sources: src });
    if (/\b(contact|email|e-mail|mail|reach|hire|internship|intern|job|collab\w*|work (together|with)|linkedin|connect|available|availability|resume|cv)\b/.test(q) && !proj.length)
      return done(hi ? 'Haan, Manav internships, research aur hackathon teams ke liye open hai. ' + CONTACT : chunkOf('contact').text, 'contact', []);

    // two projects -> compare
    if (proj.length >= 2 && /\b(vs|versus|compare|comparison|difference|differ|better|or)\b/.test(q)) {
      const [a, b] = proj.map(id => P[id]), sh = a.sk.filter(k => b.sk.includes(k)).map(k => kb.skills[k]);
      return done(`${a.n}: ${a.what} ${b.n}: ${b.what} ${sh.length ? `Both use ${list(sh)}.` : 'They share no skills: different sides of Manav.'}`, 'compare', proj.slice(0, 2));
    }
    if (proj.length) return done(project(proj[0], q), 'project');

    // glossary before generic retrieval (but "what is hound" was handled above)
    if (/\b(what|explain|define|meaning|mean|how does|how do|tell me about|samjhao|kya hai)\b/.test(q) || q.split(' ').length <= 3) {
      const g = GLOSS.find(([re]) => re.test(q)); if (g) return done(g[1], 'glossary', []);
    }
    if (/\b(projects?|built|build|made|make|portfolio|work|apps?|repos?|shipped|creat\w*|banaya|banaye)\b/.test(q) && !/\b(why|hire)\b/.test(q)) {
      const f = FILTERS.find(([re]) => re.test(q));
      if (/\b(best|favou?rite|proudest|biggest|top|main|coolest)\b/.test(q))
        return done(`If he had to pick one: ${link('hound')}, an AML investigation tool built at Graph Hacks 2026, because every sentence it writes cites the graph query behind it. Close second: ${link('hallmark')}, built solo.`, 'best', ['hound', 'hallmark']);
      const sel = f ? ids.filter(id => f[1](P[id])) : ids.filter(id => P[id].case);
      if (f && sel.length) return done(`${f[2][0].toUpperCase() + f[2].slice(1)} projects: ${list(sel.map(link))}.`, 'list', sel);
      return done((hi ? 'Main projects: ' : 'The featured work: ') + list(sel.map(link)) + `. ${ids.length} projects in total; the embedding space below shows how they relate.`, 'list', sel);
    }
    const FACT = [
      [/\b(skills?|stack|tech|technolog\w*|languages?|tools?|frameworks?|good at|know|aata)\b/, 'skills'], [/\b(study|studies|college|university|degree|btech|course|education|semester|padh\w*)\b/, 'study'],
      [/\b(now|currently|current|up to|working on|next|plan|plans|goal|goals|future|gsoc|abhi|aajkal|kar raha)\b/, 'now'], [/\b(hackathons?|competition|challenge|achievements?|awards?|won|win)\b/, 'hack'],
      [/\b(club|swift coding club|apple lab)\b/, 'club'], [/\b(gdg|meetups?|community|events?)\b/, 'gdg'], [/\b(where|location|city|live|based|from)\b/, 'place'],
      [/\b(why (should|would)|hire him|strengths?|good fit|value)\b/, 'why'], [/\b(weakness\w*|flaws?|bad at|limitations?)\b/, 'weak'],
      [/\b(interest\w*|hobb\w*|passion\w*|theme|thread|love|like)\b/, 'theme'], [/\b(website|site|portfolio built|this page)\b/, 'site'],
      [/\b(who is|about (him|manav|mnv)|introduce|yourself|manav|mnv|himself|bio|kaun)\b/, 'bio'],
    ];
    const fct = FACT.find(([re]) => re.test(q));
    if (fct) {
      if (hi && fct[1] === 'now') return done('Abhi: AI/ML research, GSoC ki taiyari, Swift Coding Club chalana, aur GDG Baroda meetups.', 'fact', []);
      if (hi && fct[1] === 'skills') return done('Python + agents AI ke liye, Swift apps ke liye, Cypher graphs ke liye, aur thoda Kotlin + web.', 'fact', []);
      return done(chunkOf(fct[1]).text, 'fact', []);
    }
    // plain retrieval
    if (hits.length && hits[0].s > 2.2) {
      const c = hits[0].c;
      if (c.proj) return done(project(c.proj, q), 'project', [c.proj]);
      return done(c.text, 'fact', []);
    }
    const g = GLOSS.find(([re]) => re.test(q)); if (g) return done(g[1], 'glossary', []);
    return out(hi ? 'Yeh mere training data mein nahi hai. Main sirf Manav ke kaam ke baare mein jaanta hoon. Full brain on karo, phir kuch bhi pucho.'
                  : "That's outside what I was trained on: the core model only knows Manav's work and some AI basics. Switch on the full brain (a real small LLM that runs on your device) and ask again.", 'unknown', { projects: [], sources: src });
  }

  // simulated next-token alternatives for the core model's words (clearly labelled as illustrative in the UI)
  const alts = (w, pool) => { const h = hash(w.toLowerCase()); const V = pool && pool.length > 6 ? pool : vocab; const p = /^(the|a|and|of|to|is|in|his|he|it|for|with|on|at)$/i.test(w) ? .86 + (h % 12) / 100 : .38 + (h % 50) / 100;
    const o = [...new Set([0, 1, 2, 3, 4, 5].map(i => V[(h * (i + 3) + i * 7919) % V.length]))].filter(x => x.toLowerCase() !== w.toLowerCase());
    let rest = 1 - p; const a = [{ t: w, p }]; o.slice(0, 4).forEach((t, i) => { const v = rest * (i === 3 ? 1 : [.55, .5, .6][i]); a.push({ t, p: v }); rest -= v; });
    return a.sort((x, y) => y.p - x.p); };
  return { reply, search, findProjects, alts, ctx, chunkOf, P };
}

/* ------------------------------------------------ the full brain: a real small language model in the browser */
const MODEL = 'onnx-community/Qwen2.5-0.5B-Instruct', LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2';
// The model runs in a module worker, so heavy work never blocks the page, and a failure stays contained.
const WORKER = `
const MODEL = ${JSON.stringify(MODEL)}, LIB = ${JSON.stringify(LIB)};
let T, tok, model, halt;
const post = m => self.postMessage(m);
self.onmessage = async ({ data: m }) => {
  if (m.type === 'load') {
    try {
      T = await import(LIB);
      let device = 'wasm', dtype = 'q8';
      try { const a = self.navigator.gpu && await self.navigator.gpu.requestAdapter(); if (a && a.features.has('shader-f16')) { device = 'webgpu'; dtype = 'q4f16'; } } catch (e) {}
      const files = {};
      const prog = e => { if (e.status === 'progress' && e.file && e.total) { files[e.file] = [e.loaded, e.total]; let l = 0, t = 0; for (const k in files) { l += files[k][0]; t += files[k][1]; } post({ type: 'progress', l, t }); } };
      tok = await T.AutoTokenizer.from_pretrained(MODEL, { progress_callback: prog });
      model = await T.AutoModelForCausalLM.from_pretrained(MODEL, { dtype, device, progress_callback: prog });
      post({ type: 'ready', device });
    } catch (e) { post({ type: 'error', msg: String(e && e.message || e) }); }
  }
  if (m.type === 'stop' && halt) halt.interrupt();
  if (m.type === 'gen') {
    try {
      const inputs = tok.apply_chat_template(m.messages, { add_generation_prompt: true, return_dict: true });
      let last = null;
      class Probe extends T.LogitsProcessor {
        _call(ids, logits) {
          try {
            const d = logits[0].data, top = []; let mx = -Infinity, z = 0;
            for (let i = 0; i < d.length; i++) if (d[i] > mx) mx = d[i];
            for (let i = 0; i < d.length; i++) { const v = d[i]; z += Math.exp(v - mx); if (top.length < 5 || v > top[4].v) { top.push({ i, v }); top.sort((a, b) => b.v - a.v); if (top.length > 5) top.pop(); } }
            last = top.map(o => ({ id: o.i, p: Math.exp(o.v - mx) / z }));
          } catch (e) { last = null; }
          return logits;
        }
      }
      const lp = new T.LogitsProcessorList(); lp.push(new Probe());
      halt = new T.InterruptableStoppingCriteria();
      const streamer = new T.TextStreamer(tok, { skip_prompt: true, skip_special_tokens: true, callback_function: () => {},
        token_callback_function: t => { const id = Number(t[0]), cur = last || [];
          post({ type: 'tok', text: tok.decode([id], { skip_special_tokens: true }), p: (cur.find(a => a.id === id) || {}).p ?? null,
                 alts: cur.map(a => ({ t: tok.decode([a.id], { skip_special_tokens: true }), p: a.p })) }); } });
      await model.generate({ ...inputs, max_new_tokens: 200, do_sample: false, streamer, logits_processor: lp, stopping_criteria: halt });
      post({ type: 'done' });
    } catch (e) { post({ type: 'done', error: String(e && e.message || e) }); }
  }
};`;
const LLM = {
  state: 'off', device: '',
  load(onProgress) {
    if (this.p) return this.p;
    this.state = 'loading';
    this.p = new Promise((res, rej) => {
      let w;
      try { w = new Worker(URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' })), { type: 'module' }); } catch (e) { rej(e); return; }
      this.w = w;
      const fail = e => { this.state = 'error'; this.p = null; if (this.onTok) { const f = this.onDone; this.onTok = null; f && f(); } try { w.terminate(); } catch (x) {} rej(e); };
      w.onerror = e => fail(new Error(e.message || 'worker error'));
      w.onmessage = ({ data: m }) => {
        if (m.type === 'progress') onProgress && onProgress(m.l, m.t);
        else if (m.type === 'ready') { this.state = 'ready'; this.device = m.device; res(); }
        else if (m.type === 'error') fail(new Error(m.msg));
        else if (m.type === 'tok') this.onTok && this.onTok(m.text, m.p, m.alts);
        else if (m.type === 'done') { const f = this.onDone; this.onTok = this.onDone = null; f && f(m.error); }
      };
      w.postMessage({ type: 'load' });
    });
    return this.p;
  },
  stop() { this.w && this.w.postMessage({ type: 'stop' }); },
  generate(messages, onToken) {
    return new Promise((res, rej) => { this.onTok = onToken; this.onDone = err => err ? rej(new Error(err)) : res(); this.w.postMessage({ type: 'gen', messages }); });
  },
};

function create({ kb, pre = '' }) {
  const core = Core(kb, pre);
  const history = [];
  return {
    core, llm: LLM, kb,
    // grounded prompt for the full brain: the facts it retrieved plus the basics
    messages(q) {
      const hits = core.search(q, 3).filter(h => h.s > 1.5).map(h => h.c), base = ['bio', 'contact'].map(core.chunkOf);
      const facts = [...new Set([...hits, ...base])].map(c => '- ' + c.text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')).join('\n');
      const sys = `You are MANAV-1, a helpful assistant on Manav Sinh's portfolio website. Answer any question directly in 1 to 3 short sentences. `
        + `General questions: answer from your own knowledge. Questions about Manav: use only these facts, and say you don't know if they don't cover it.\n${facts}`;
      return [{ role: 'system', content: sys }, ...history.slice(-4), { role: 'user', content: q }];
    },
    remember(q, a) { history.push({ role: 'user', content: q }, { role: 'assistant', content: a }); while (history.length > 8) history.shift(); },
  };
}
return { create };
})();
