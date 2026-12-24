"""Design #2 ("Nocturne"): the opposite of the Swiss poster site.
Dark and warm instead of light paper; a high-contrast serif instead of condensed caps; rounded cards, a floating dock,
a sideways gallery, an editorial article layout, and a Lab that works like an app.
Reuses the project data and poster art from build.py, and writes a standalone site into d2/.
Run: python3 _src/build2.py"""
import os, sys, json, hashlib, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build as B

ROOT = os.path.join(B.ROOT, 'd2')
E = html.escape
PROJECTS, CASES, BY, THEMES, SKILLS, EMAIL = B.PROJECTS, B.CASES, B.BY, B.THEMES, B.SKILLS, B.EMAIL
VER = lambda f: hashlib.md5(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:8]
LI, GHU = 'https://in.linkedin.com/in/mnvdev', 'https://github.com/manav-Mnv'
href_of = lambda p, pre: f'{pre}work/{p["id"]}.html' if p.get('case') else p['links'][0][1]
ext_of = lambda p: '' if p.get('case') else ' target="_blank" rel="noopener"'

def art(p, cls=''):
    svg = B.poster_svg(p)
    if 'wide' in cls: svg = svg.replace('xMidYMid slice', 'xMidYMid meet')   # show the whole poster, centred on its colour
    return f'<div class="art {cls}" style="--pc:{p["pc"]}">{svg}</div>'

def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(text)
    print('wrote d2/' + rel, len(text) // 1024, 'KB')

FAV = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='32' fill='%230d0c0b'/%3E"
       "%3Ctext x='32' y='44' text-anchor='middle' font-family='Georgia' font-style='italic' font-size='34' fill='%23efe8dc'%3Em%3C/text%3E%3C/svg%3E")

def shell(title, desc, body, pre, key):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="claude:search" content="A dark, editorial personal portfolio for a computer science student: project stories, an archive with search, an about letter, a contact form and a playful lab with a mock language model. Serif headlines on a warm black background with a floating dock for navigation.">
<meta name="description" content="{E(desc)}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta name="theme-color" content="#0d0c0b">
<link rel="icon" href="{FAV}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300..700&family=Geist+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="{pre}assets/app.css?v={VER("assets/app.css")}">
<script>document.documentElement.classList.add('js');setTimeout(function(){{document.documentElement.classList.add('ready')}},4000);</script>
<script defer src="{pre}vendor/lenis.min.js"></script>
<script defer src="{pre}assets/app.js?v={VER("assets/app.js")}"></script>
</head>
<body>
<div class="veil" aria-hidden="true"><span class="veil-word">Manav</span></div>
<div class="glow" aria-hidden="true"></div>
<div class="grain" aria-hidden="true"></div>
<div class="iris" aria-hidden="true"></div>
<div id="app" data-key="{key}">
<div class="corner cl"><a href="{pre}index.html">Manav Sinh</a><span>AI/ML · Swift</span></div>
<div class="corner cr"><span class="dot"></span>Open to internships</div>
<main>
{body}
</main>
{dock(pre, key)}
</div>
</body>
</html>
'''

def dock(pre, key):
    items = [('home', 'Index', 'index.html'), ('work', 'Work', 'work/index.html'), ('about', 'About', 'about.html'), ('lab', 'Lab', 'model/index.html'), ('contact', 'Contact', 'contact.html')]
    li = ''.join(f'<a class="dk{" on" if k == key else ""}" data-k="{k}" href="{pre}{u}">{t}</a>' for k, t, u in items)
    return f'''<nav class="dock" aria-label="Main"><a class="mono-m" href="{pre}index.html" aria-label="Home"><i>m</i></a><div class="dk-items"><span class="dk-pill" aria-hidden="true"></span>{li}</div><span class="dk-time"><span data-clock>--:--</span> IST</span></nav>'''

def footer(pre):
    return f'''<footer class="end">
  <p class="end-k">Got something worth building?</p>
  <a class="end-big" href="{pre}contact.html">Let's <em>talk</em></a>
  <div class="end-row">
    <a class="btn" href="mailto:{EMAIL}">Email <span>↗</span></a><a class="btn ghost" href="{LI}" target="_blank" rel="noopener">LinkedIn <span>↗</span></a><a class="btn ghost" href="{GHU}" target="_blank" rel="noopener">GitHub <span>↗</span></a>
  </div>
  <div class="end-meta"><span>Vadodara, India · 22.31° N</span><span>Design no. 2 · 2026</span><span>© Manav Sinh</span></div>
</footer>'''

# ------------------------------------------------------------------ index
def home():
    pre = ''
    cards = ''.join(f'''<a class="hcard" href="{href_of(p, pre)}">
  {art(p)}
  <span class="hc-cap"><span class="hc-i">{i + 1:02d}</span><span class="hc-n">{E(p["n"])}</span><span class="hc-t">{E(p["tag"])}</span></span>
  <span class="hc-l">{E(p["line"])}</span></a>''' for i, p in enumerate(CASES))
    sc = B.skill_counts()
    hacks = sum(1 for p in PROJECTS if any(w in p['tag'].lower() for w in ('hack', 'challenge')))
    tags = ''.join(f'<span class="tag" style="--s:{.85 + len(v) * .05:.2f}">{E(SKILLS[k])}<sup>{len(v)}</sup></span>' for k, v in sorted(sc.items(), key=lambda kv: -len(kv[1])))
    body = f'''
<section class="hero" data-hero>
  <canvas id="aura" aria-hidden="true"></canvas>
  <div class="hero-in">
    <p class="kick r">Portfolio of Manav Sinh — 2026</p>
    <h1 class="display words">I build <em>agents</em> that show their work, and <em>apps</em> that feel personal.</h1>
    <div class="hero-foot r" style="--d:.5s"><span>B.Tech CSE · AI/ML · Parul University, Vadodara</span><a class="scroll-cue" href="#selected">Scroll <i></i></a></div>
  </div>
</section>

<section class="hgal" id="selected" data-hgal>
  <div class="hgal-pin">
    <div class="hgal-head"><h2 class="h2 words">Selected <em>work</em></h2><p class="r">{len(CASES)} stories from {len(PROJECTS)} projects. Keep scrolling, it moves sideways.</p></div>
    <div class="hgal-track">{cards}<a class="hcard more" href="work/index.html"><span class="more-in"><em>All {len(PROJECTS)}</em><span>Open the archive →</span></span></a></div>
    <div class="hgal-bar"><i></i></div>
  </div>
</section>

<section class="bento wrap">
  <div class="b b-a r"><span class="b-k">The thread</span><p class="serif-p">Most of what I make is about <em>memory</em>: Hound keeps every case in a graph, LUME places memories in the room around you, The Room keeps a journal private on your phone.</p></div>
  <div class="b b-n r" style="--d:.08s"><span class="num-xl">{len(PROJECTS)}</span><span class="b-k">public projects</span></div>
  <div class="b b-n r" style="--d:.16s"><span class="num-xl">{hacks}</span><span class="b-k">hackathons &amp; challenges</span></div>
  <div class="b b-t r" style="--d:.1s"><span class="b-k">What I build with</span><div class="tags">{tags}</div></div>
  <a class="b b-lab r" href="model/index.html" style="--d:.18s"><span class="b-k">The lab</span><p class="serif-p">Meet <em>MANAV-1</em>, a tiny language model trained on me. Ask it anything.</p><span class="b-go">Open the lab →</span></a>
  <div class="b b-now r" style="--d:.24s"><span class="b-k">Right now</span><ul><li>Running the Swift Coding Club</li><li>Logging an AI research path</li><li>Preparing for GSoC</li></ul></div>
</section>
{footer(pre)}'''
    write('index.html', shell('Manav Sinh — portfolio', 'Manav Sinh (mnv): AI/ML student at Parul University building agents that show their work, and Swift apps that feel personal.', body, pre, 'home'))

# ------------------------------------------------------------------ archive
def work_index():
    pre = '../'
    counts = {t: sum(t in p['th'] for p in PROJECTS) for t in THEMES}
    pills = f'<button class="seg on" data-f="all">Everything</button>' + ''.join(f'<button class="seg" data-f="{t}">{E(n)} <sup>{counts[t]}</sup></button>' for t, n in THEMES.items())
    cards = ''.join(f'''<a class="acard r" href="{href_of(p, pre)}"{ext_of(p)} data-th="{" ".join(p["th"])}" data-q="{E((p["n"] + " " + p["tag"] + " " + p["what"] + " " + p["stack"] if p.get("stack") else p["n"] + " " + p["tag"] + " " + p["what"]).lower())}" style="--d:{(i % 3) * .06:.2f}s">
  {art(p)}
  <span class="ac-top"><span class="ac-n">{E(p["n"])}</span><span class="ac-k">{"Story" if p.get("case") else "Code ↗"}</span></span>
  <span class="ac-t">{E(p["tag"])}</span>
  <span class="ac-w">{E(p["what"])}</span></a>''' for i, p in enumerate(PROJECTS))
    body = f'''
<section class="page-top wrap">
  <p class="kick r">The archive</p>
  <h1 class="display words">Everything I've <em>shipped</em>, so far.</h1>
  <div class="finder r" style="--d:.3s">
    <label class="search"><span aria-hidden="true">⌕</span><input id="find" type="search" placeholder="Search {len(PROJECTS)} projects — try “swift”, “graph”, “hackathon”" autocomplete="off"></label>
    <div class="segs" role="group" aria-label="Filter by theme">{pills}</div>
  </div>
</section>
<section class="wrap"><p class="found" id="found">{len(PROJECTS)} projects</p><div class="agrid" id="agrid">{cards}</div><p class="none" id="none" hidden>Nothing matches. Try another word.</p></section>
{footer(pre)}'''
    write('work/index.html', shell('The archive — Manav Sinh', 'Every public project by Manav Sinh: agents, graphs, Swift apps and campus tools.', body, pre, 'work'))

# ------------------------------------------------------------------ story (case study as an article)
def story(p, nxt):
    pre = '../'
    secs = [('What it is', p['what']), ('Why it exists', p['why'])]
    if p.get('proof'): secs.append(('Does it work?', p['proof']))
    if p.get('memory'): secs.append(('How it remembers', p['memory']))
    art_html = ''
    for i, (k, v) in enumerate(secs):
        cls = ' class="lead"' if i == 0 else ''
        block = f'<blockquote class="pull r">{E(v)}</blockquote>' if k == 'Does it work?' else f'<p{cls}>{E(v)}</p>'
        if p['id'] == 'hound' and i == 0:
            block += ('<p>Each report sentence points back to the read-only query that produced it. A query of this shape walks up to three hops of payments out from a flagged account:</p>'
                      '<pre class="code"><span class="kw">MATCH</span> (a:Account {flag: true})-[:SENT*1..3]-&gt;(b)\n<span class="kw">RETURN</span> b.id, count(*) <span class="kw">AS</span> paths</pre>')
        art_html += f'<section class="ch" id="s{i + 1}"><h2 class="ch-h r"><span>{i + 1}</span>{E(k)}</h2><div class="r">{block}</div></section>'
    toc = ''.join(f'<a href="#s{i + 1}">{E(k)}</a>' for i, (k, _) in enumerate(secs))
    stack = ''.join(f'<span class="chip">{E(x.strip())}</span>' for x in p['stack'].split('·'))
    links = ''.join(f'<a class="btn{" ghost" if j else ""}" href="{u}" target="_blank" rel="noopener">{E(t)} <span>↗</span></a>' for j, (t, u) in enumerate(p['links']))
    body = f'''
<article class="story" style="--pc:{p["pc"]}">
  <header class="st-head wrap">
    <a class="back r" href="index.html">← The archive</a>
    <p class="kick r">{E(p["tag"])}</p>
    <h1 class="display st-title words">{E(p["n"])}</h1>
    <p class="st-line r" style="--d:.25s"><em>{E(p["line"])}</em></p>
    <div class="st-meta r" style="--d:.35s"><span><b>Team</b>{E(p.get("team", "Design + build"))}</span><span><b>Themes</b>{E(", ".join(THEMES[t] for t in p["th"]))}</span></div>
  </header>
  <figure class="cover wrap r" style="--d:.2s"><div class="cover-in" data-par>{art(p, "wide")}</div></figure>
  <div class="st-body wrap">
    <aside class="st-side"><div class="side-in"><span class="side-k">In this story</span><nav class="toc">{toc}</nav><span class="side-k">Built with</span><div class="chips">{stack}</div><div class="side-links">{links}</div></div></aside>
    <div class="st-text">{art_html}</div>
  </div>
  <a class="upnext wrap r" href="{nxt["id"]}.html"><span class="un-k">Up next</span><span class="un-n">{E(nxt["n"])}<em>{E(nxt["line"])}</em></span>{art(nxt)}</a>
</article>
{footer(pre)}'''
    write(f'work/{p["id"]}.html', shell(f'{p["n"]} — Manav Sinh', p['line'], body, pre, 'work'))

# ------------------------------------------------------------------ about: a letter
def about():
    pre = ''
    path = [
        ('Now', 'Parul University', 'B.Tech CSE on the AI/ML track, in Vadodara.'),
        ('Club', 'Swift Coding Club', 'Helping run it and its Apple Lab, and taking the club to meetups like Swift Mumbai at Paytm.'),
        ('WWDC26', 'Swift Student Challenge', 'Fragments, a story you draw yourself into, with SwiftUI and PencilKit.'),
        ('2026', 'Graph Hacks', 'Hound, AML agents on FalkorDB, with Team Musketeer.'),
        ('2026', 'IndeHub Hackathon', 'The Room, a privacy-first wellness app for students.'),
        ('2026', 'Innodata AI Hackathon', 'Hallmark, solo: a factory for coding tasks that agents cannot cheat.'),
        ('Community', 'GDG Baroda', 'Monthly meetups and SwiftDidLoad sessions.'),
        ('Next', 'GSoC + research', 'Preparing for Google Summer of Code, logging my way into AI research.'),
    ]
    tl = ''.join(f'<li class="r"><span class="tl-w">{E(a)}</span><b>{E(b)}</b><span>{E(c)}</span></li>' for a, b, c in path)
    sc = B.skill_counts()
    tools = ''.join(f'<div class="tool r"><b>{E(SKILLS[k])}</b><span class="meter"><i style="--v:{len(v) / max(map(len, sc.values())):.2f}"></i></span><span class="tool-p">{E(", ".join(v))}</span></div>' for k, v in sorted(sc.items(), key=lambda kv: -len(kv[1])))
    link = lambda pid: f'<a class="inl" href="work/{pid}.html" style="--pc:{BY[pid]["pc"]}">{E(BY[pid]["n"])}</a>'
    body = f'''
<section class="letter wrap">
  <p class="kick r">About</p>
  <h1 class="display words">Hello, I'm <em>Manav.</em></h1>
  <div class="letter-body">
    <p class="r">I study Computer Science on the AI/ML track at Parul University in Vadodara, and I help run the Swift Coding Club there.</p>
    <p class="r">I like problems where the answer has to be <em>explained</em>, not just produced. That's why {link("hound")} writes reports where every sentence cites the graph query behind it, and why so much of what I build is about memory: keeping it, placing it ({link("lume")}), protecting it ({link("the-room")}).</p>
    <p class="r">Most of my work starts at a hackathon or in the club, and the useful parts keep going after. I learn in public, and I'd rather ship a small thing that works than plan a big thing that doesn't.</p>
    <p class="sign r">— Manav <span>(mnv)</span></p>
  </div>
</section>
<section class="wrap two">
  <h2 class="h2 words">The <em>path</em> so far</h2>
  <ol class="tl">{tl}</ol>
</section>
<section class="wrap two">
  <h2 class="h2 words">What's in the <em>toolbox</em></h2>
  <div class="tools">{tools}</div>
</section>
{footer(pre)}'''
    write('about.html', shell('About — Manav Sinh', 'Manav Sinh: AI/ML student at Parul University, Swift Coding Club, hackathons and research.', body, pre, 'about'))

# ------------------------------------------------------------------ contact: a compose window
def contact():
    pre = ''
    topics = ['An internship', 'A research idea', 'A hackathon team', 'Just saying hi']
    body = f'''
<section class="say wrap">
  <p class="kick r">Contact</p>
  <h1 class="display words">Say <em>hello.</em></h1>
  <p class="say-sub r">Write it here and it opens in your mail app, already addressed. I usually reply within a day.</p>
  <form class="compose r" id="compose" style="--d:.2s" data-mail="{EMAIL}">
    <div class="cm-bar"><i></i><i></i><i></i><span>New message</span></div>
    <div class="cm-row"><span>To</span><b>Manav Sinh</b><span class="cm-hint">Email</span></div>
    <div class="cm-row"><span>About</span><div class="cm-topics">{"".join(f'<button type="button" class="seg{" on" if i == 0 else ""}" data-t="{E(t)}">{E(t)}</button>' for i, t in enumerate(topics))}</div></div>
    <textarea id="cmBody" rows="6" placeholder="Hi Manav, …"></textarea>
    <div class="cm-foot"><span class="cm-note">Opens your mail app. Nothing is sent from this page.</span><button class="btn" type="submit">Open in mail <span>↗</span></button></div>
  </form>
  <div class="say-alt r" style="--d:.3s"><span>Or find me on</span><a class="btn ghost" href="{LI}" target="_blank" rel="noopener">LinkedIn <span>↗</span></a><a class="btn ghost" href="{GHU}" target="_blank" rel="noopener">GitHub <span>↗</span></a><a class="btn ghost" href="model/index.html">Ask MANAV-1 <span>→</span></a></div>
</section>
{footer(pre)}'''
    write('contact.html', shell('Say hello — Manav Sinh', 'Get in touch with Manav Sinh for internships, research and hackathon teams.', body, pre, 'contact'))

# ------------------------------------------------------------------ lab: MANAV-1 as an app
LAB_VARS = """/* the shared Lab, in design no. 2's colours */
:root { --paper: #0d0c0b; --paper-2: #151311; --paper-rgb: 13 12 11; --ink: #efe8dc; --ink-2: #d9d1c4; --ink-rgb: 239 232 220;
  --red: #b9a4ff; --hot-rgb: 185 164 255; --display: "Instrument Serif", Georgia, serif; --line-ink: rgba(13,12,11,.15); --mute-ink: #8b847a;
  --gap: clamp(12px, 1.6vw, 24px); --out: cubic-bezier(.22, 1, .36, 1); --lab-hot: #b9a4ff; --lab-ink: #efe8dc; --lab-mid: #9a9184; }
.grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--gap); }
@media (max-width: 720px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
.label, .mono { font: 400 12px var(--mono); color: var(--mute); }
.num { font-variant-numeric: tabular-nums; }
.lab-hero { padding-top: 140px; }
.lab-name { grid-column: 1 / -1; font: 400 clamp(80px, 15vw, 240px)/.9 var(--serif); letter-spacing: -.03em; margin: 0; }
.lab-name .row { display: block; } .lab-name .row::first-letter { color: var(--fg); }
.lh-sub { grid-column: 1 / 9; font: 400 clamp(24px, 2.8vw, 40px)/1.15 var(--serif); margin: 22px 0 0; color: var(--mute); }
.lab-head .label { color: var(--fg); }
.hood .label, .hood .hb-n { color: #6b655d; }
.hood { background: #efe8dc; color: #0d0c0b; }
.hood .mode { color: #6a5bb5; }
.hood .drow .db { background: rgba(13,12,11,.1); } .hood .drow .db i { background: #0d0c0b; }
.hood .drow.hit .dt, .hood .drow.hit .db i { color: #6a5bb5; background: #6a5bb5; }
.hood .conf rect[fill="#efe8dc"] { fill: #0d0c0b; }
.brain { background: #e3dacb; } .brain .btn { background: #0d0c0b; color: #efe8dc; border-radius: 99px; }
.brain p, .brain-st { color: #6b655d; }
.msg.me { background: var(--fg); color: var(--bg); }
.ask .btn, .sp-b, .sp-th { border-radius: 99px; }
.sp-th, .sp-b { background: var(--card); color: var(--fg); border-color: var(--line2); }
.sp-th.on, .sp-b.on { background: var(--acc); border-color: var(--acc); color: var(--bg); }
.space { background: radial-gradient(70% 70% at 50% 45%, #1b1916, var(--bg)); border-radius: 22px; }
.space-card { background: rgba(26,24,22,.92); border-radius: 16px; } .space-card .btn { background: var(--acc); color: var(--bg); border-radius: 99px; }
.console { border-color: var(--line2); border-radius: 22px; overflow: hidden; } .conv { border-color: var(--line2); }
.pcard .art { border-radius: 8px; aspect-ratio: 4 / 5; } .pcard .pn { color: var(--fg); text-shadow: none; }
"""

def lab_css():
    import re
    css = open(os.path.join(B.ROOT, 'assets/site.css')).read()
    css = css[css.index('/* ===================================================== LAB'):]
    a = css.index('/* inference */'); b = css.index('/* ---------- Lab (01) talk to it')
    css = css[:a] + css[b:]
    rep = {'#111214': 'var(--ink)', '#2b2d33': 'var(--ink)', '#3d3f45': 'var(--mute)', '#45474e': 'var(--mute)', '#55585f': 'var(--mute)', '#6a6d75': 'var(--mute)',
           '#8a8d94': 'var(--mute)', '#1d1e22': 'var(--ink-2)', '#c4c6cd': 'var(--mute)', 'Archivo, Arial, sans-serif': 'var(--display)', '"IBM Plex Mono", monospace': 'var(--mono)'}
    for k, v in rep.items(): css = css.replace(k, v)
    css = re.sub(r'rgba\(235, ?236, ?238, ?([\d.]+)\)', r'rgb(var(--paper-rgb) / \1)', css)
    css = re.sub(r'rgba\(17, ?18, ?20, ?([\d.]+)\)', r'rgb(var(--ink-rgb) / \1)', css)
    css = re.sub(r'font-variation-settings: "wdth" \d+;?', '', css)
    return LAB_VARS + '\n' + css + '\n' + LAB_VARS   # overrides win over the shared rules

def lab():
    pre = '../'
    open(os.path.join(ROOT, 'assets/lab.css'), 'w').write(lab_css())
    body = f'<link rel="stylesheet" href="{pre}assets/lab.css?v={VER("assets/lab.css")}">\n' + B.lab_body(pre, art=lambda p: art(p))
    write('model/index.html', shell('MANAV-1 — the lab', 'MANAV-1, a small language model trained on Manav: ask it anything, watch it write, explore his projects in 3D.', body, pre, 'lab'))

if __name__ == '__main__':
    os.makedirs(os.path.join(ROOT, 'vendor'), exist_ok=True)
    import shutil
    for f in ('vendor/lenis.min.js', 'assets/lab.js', 'assets/brain.js', 'assets/kb.json'): shutil.copy(os.path.join(B.ROOT, f), os.path.join(ROOT, f))
    home(); work_index(); about(); contact(); lab()
    for i, p in enumerate(CASES): story(p, CASES[(i + 1) % len(CASES)])
