#!/usr/bin/env python3
"""Builds the mnv site: home, work index, four case studies, about and contact.

Run from the repo root:  python3 _src/build.py
Project facts come from the PROJECTS list in model/index.html (see NETWORK.md). Edit them here, then rebuild.
"""
import hashlib, html, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GH = lambda r: f'https://github.com/manav-Mnv/{r}'
EMAIL = 'mnv.sinh017@gmail.com'
E = html.escape
VER = lambda f: hashlib.md5(open(os.path.join(ROOT, f), 'rb').read()).hexdigest()[:8]   # cache-busting tag per asset

SKILLS = {
    'agents': 'LLM agents + MCP', 'graphs': 'Graphs + Cypher', 'python': 'Python', 'web': 'Web + backend',
    'swift': 'Swift + SwiftUI', 'ar': 'ARKit + RealityKit', 'ondevice': 'On-device ML', 'kotlin': 'Kotlin + Android',
}
THEMES = {'agents': 'Agents', 'money': 'Money + risk', 'memory': 'Memory', 'care': 'Care', 'campus': 'Campus', 'learning': 'Learning', 'oss': 'Open source'}

# pc = poster colour, pf = text on it, k = poster drawing, case = has its own page
PROJECTS = [
    dict(id='hound', n='Hound', pc='#0e9f63', pf='#ffffff', k='graph', case=True, th=['agents', 'money', 'memory'], sk=['agents', 'graphs', 'python', 'web'],
         tag='Graph Hacks 2026', team='Team Musketeer · WeMakeDevs × FalkorDB',
         line='AML investigation agents that follow the money through a graph.',
         what='AML investigation agents on FalkorDB. They follow the money through a graph, remember every case, and write suspicious activity reports where every sentence cites a Cypher query.',
         why='Banks drown in alerts, and almost 95% of them end as false positives. The answers analysts need are about connections, which is exactly what a graph stores.',
         proof='On 71 synthetic alerts in offline mode: all 41 false positives closed with a cited reason, 5 of 5 laundering schemes escalated, and 5 accounts found that no rule flagged.',
         memory='Every case, analyst lesson and playbook is kept as a node in the graph, attached to the same people and accounts as the transactions. Remembering is just following the graph.',
         stack='Python · FastAPI · FalkorDB · Cypher · MCP · React + Cytoscape',
         links=[('Code', GH('hound-aml')), ('Live demo', 'https://hound-99l2.onrender.com')]),
    dict(id='hallmark', n='Hallmark', pc='#111214', pf='#ebecee', k='checks', case=True, th=['agents', 'learning'], sk=['python', 'agents'],
         tag='Innodata AI Hackathon 2026', team='Solo entry',
         line='A factory for coding tasks that AI agents cannot cheat.',
         what='A reusable pipeline that takes a starter repository at a pinned commit and produces Harbor task packages for new-feature work. Every task ships with evidence that it is valid.',
         why='A benchmark task is only useful if it can be solved and cannot be gamed. Hallmark proves both for every task: nop scores 0.0, the reference solution scores 1.0, mutation testing passes, and the verifier cannot be reward-hacked by editing the tests.',
         proof='On pallets/click 8.5.1, all 5 tasks passed every gate. Oracle scored 1.0 on three attempts each, the tests caught 61 of 62 real mutants, click\'s 2,434 existing tests stayed green, and all 7 tamper probes scored 0.0. About $1.40 of model cost per validated task.',
         stack='Python · Harbor 0.25 · pytest · mutation testing · GitHub Actions',
         links=[('Code', GH('hallmark-tasks')), ('Walkthrough video', 'https://manav-mnv.github.io/hallmark-tasks/video.html')]),
    dict(id='mobby', n='Mobby', pc='#3dd6c6', pf='#111214', k='notch', case=True, th=['oss'], sk=['swift'],
         tag='Open source · macOS', line='Your Mac\'s notch, playing your music with synced lyrics.',
         what='A free, open-source, privacy-first macOS utility that turns the notch into a music player with synced lyrics and a lock-screen widget. Built with Swift, SwiftUI and AppKit.',
         why='Notch apps usually want a login or scrape your Spotify cookie. Mobby has zero login and zero telemetry; its only outbound calls go to the open LRCLIB lyrics service.',
         proof='It finds the physical notch and morphs into a floating capsule on notchless Macs and external displays. Lyrics resolve through a 5-stage pipeline with a disk cache, and a single next-line timer keeps idle CPU near zero. On macOS 26 it uses Liquid Glass, with a clean fallback on macOS 14 and 15.',
         stack='Swift · SwiftUI · AppKit · LRCLIB · GPL-3.0', links=[('Code', GH('mobby-macos'))]),
    dict(id='lume', n='LUME', pc='#2f45ff', pf='#ffffff', k='compass', case=True, th=['memory', 'care'], sk=['swift', 'ar'],
         tag='Swift Student Challenge', line='An AR journal where your memories stand around you, each in the direction it happened.',
         what='Light Unveils Memory Environment: an AR journal. Each memory you save, with a photo, a story and a GPS pin, becomes a 3D museum stand placed around you in the room.',
         why='Diaries are flat. LUME lets you physically walk down memory lane, with each memory standing in the direction where it actually happened.',
         proof='World tracking is aligned to true north, so GPS bearings map straight into the room. Podiums sit on the detected floor and can be moved, rotated and resized.',
         stack='SwiftUI · ARKit · RealityKit · MapKit · CoreLocation', links=[('Code', GH('L-U-M-E'))]),
    dict(id='fragments', n='Fragments', pc='#ff5c9a', pf='#111214', k='strokes', case=True, th=['care'], sk=['swift'],
         tag='WWDC26 Swift Student Challenge', line='A story you draw yourself into, one scene at a time.',
         what='An interactive, narrative-driven App Playground. You draw yourself into each scene with PencilKit while the story plays around you.',
         why='Built to express, not to impress. The question behind it: what if healing feels like participation?',
         stack='SwiftUI · PencilKit · AVFoundation · MVVM', links=[('Code', GH('Fragments'))]),
    dict(id='the-room', n='The Room', pc='#ffb000', pf='#111214', k='breathe', case=True, th=['care', 'memory'], sk=['swift', 'ondevice', 'web'],
         tag='IndeHub Hackathon 2026', line='A private place for Indian students to check in with themselves.',
         what='A free, privacy-first mental wellness iOS app for Indian students: mood check-ins, an on-device AI journal, a moderated anonymous feed and Breathe Together.',
         why='Students need somewhere private to check in with themselves. The journal AI runs on the phone, so nothing personal leaves it.',
         stack='SwiftUI · WidgetKit · MultipeerConnectivity · FastAPI', links=[('Code', GH('the-room'))]),
    dict(id='credit', n='IntelliCredit AI', pc='#4a4d55', pf='#ebecee', k='memo', th=['money', 'agents'], sk=['python', 'agents', 'web'], tag='Hackathon project',
         what='Turns financial documents (PDF, XLSX, DOCX) into credit appraisal memos, using a 4-layer risk engine, research agents and XGBoost.',
         stack='Python · XGBoost · research agents · Next.js · Docker', links=[('Code', GH('intelli-credit-ai-1.0'))]),
    dict(id='review', n='Code Review OpenEnv', pc='#7a4dff', pf='#ffffff', k='diff', th=['agents', 'learning'], sk=['python', 'agents'], tag='Hackathon project',
         what='A reinforcement-learning environment where AI agents learn to find bugs, rate their severity and suggest fixes, the way a senior reviewer would.',
         stack='Python · Docker · OpenEnv', links=[('Code', GH('code-review-env-'))]),
    dict(id='puma', n='Puma (EDGE)', pc='#ff3d17', pf='#ffffff', k='calendar', th=['campus'], sk=['web'], tag='In development',
         what='A Luma-style campus event platform for Parul University, with an Expo app and a Next.js web foundation on Supabase.',
         stack='Expo · TypeScript · Supabase · Next.js 16 · Firebase', links=[('Code', GH('puma'))]),
    dict(id='lab', n='Apple Lab kiosk', pc='#d4d6da', pf='#111214', k='face', th=['campus'], sk=['swift', 'ondevice', 'web'], tag='Swift Coding Club',
         what='Face-recognition check-in for the Swift Coding Club Apple Lab, with on-device FaceNet, Supabase and a Next.js admin portal.',
         stack='SwiftUI · Core ML (FaceNet) · Supabase · Next.js', links=[('Code', GH('aatce-apple-lab'))]),
    dict(id='echo', n='EchoNav', pc='#1b1c20', pf='#ebecee', k='sonar', th=['care'], sk=['kotlin', 'ondevice'], tag='Prototype',
         what='An offline assistant that helps blind users navigate, with real-time object detection, voice feedback and haptic cues.',
         stack='Kotlin · Android · on-device object detection', links=[('Code', GH('EchoNav'))]),
    dict(id='po', n='PO', pc='#00a3a3', pf='#ffffff', k='wave', th=['care'], sk=['kotlin', 'ondevice'], tag='Prototype',
         what='An on-device AI companion for Android. DistilBERT detects emotion on TensorFlow Lite, and intent detection shapes the tone of each reply.',
         stack='Kotlin · Jetpack Compose · TensorFlow Lite', links=[('Code', GH('PO'))]),
    dict(id='bloom', n='BLOOM', pc='#ffc2d4', pf='#111214', k='petals', th=['care'], sk=['web', 'agents'], tag='Hackathon project',
         what='A mental wellness web app in English and Hindi, with an AI companion, mood check-ins, a journal and reminders.',
         stack='React · TypeScript · Vite · shadcn/ui', links=[('Code', GH('bloom-v1.2'))]),
    dict(id='steps', n='SwiftSteps', pc='#2f45ff', pf='#ffffff', k='stairs', th=['learning'], sk=['swift'], tag='Swift Student Challenge 2026',
         what='A calm, gamified app that teaches Swift and SwiftUI to beginners, with levels, badges and an in-app code editor.',
         stack='SwiftUI · MVVM · Swift Playgrounds', links=[('Code', GH('swift-2026-1'))]),
    dict(id='routiner', n='Routiner', pc='#ffb000', pf='#111214', k='habits', th=['learning', 'campus'], sk=['swift'], tag='Teaching course',
         what='A SwiftUI habit tracker built as a 6-week teaching course, with commented MVVM source, a teaching plan and a lesson guide.',
         stack='SwiftUI · MVVM', links=[('Code', GH('routiner'))]),
    dict(id='hub', n='Hub bot', pc='#13a86b', pf='#ffffff', k='chat', th=['campus'], sk=['web'], tag='Prototype',
         what='A WhatsApp bot that lets students browse every Tinkering Hub club through interactive menus.',
         stack='Node.js · Express · WhatsApp Cloud API', links=[('Code', GH('whatsapp-hub-bot'))]),
    dict(id='preview', n='iOS Preview Without a Mac', pc='#2f45ff', pf='#ffffff', k='phones', th=['oss', 'learning'], sk=['swift', 'web'], tag='Open-source template',
         what='Build a SwiftUI app and see it running on an iPhone and an iPad without owning a Mac. A free GitHub Mac builds it and sends back simulator screenshots in light and dark mode, plus a short video.',
         stack='GitHub Actions · Xcode simulators · SwiftUI', links=[('Code', GH('ios-preview-without-mac'))]),
    dict(id='swifters', n='Swifters', pc='#ff3d17', pf='#ffffff', k='geo', th=['campus'], sk=['python', 'web', 'ondevice'], tag='Swift Coding Club · live',
         what='The Swift Coding Club attendance system: a kiosk and admin site, a Flask API, a location gate around each event, face verification and attendance export to Excel.',
         stack='Flask · SQLite · DeepFace · Vercel · Cloudflare Tunnel', links=[('Live site', 'https://swifters.vercel.app'), ('Code', GH('swifters'))]),
    dict(id='swiftattend', n='SwiftAttend', pc='#d4d6da', pf='#111214', k='face', th=['campus'], sk=['web', 'ondevice'], tag='Prototype',
         what='A lab attendance kiosk that recognises faces in the browser with face-api.js and keeps students and attendance logs in Supabase.',
         stack='face-api.js · Supabase · JavaScript', links=[('Code', GH('attendance'))]),
    dict(id='research', n='AI research log', pc='#ebecee', pf='#111214', k='loss', th=['learning'], sk=['python'], tag='In progress',
         what='A public log of my path into AI research: setup, learning, experiments and notes, one phase at a time.',
         stack='Python · PyTorch on Intel Arc (XPU)', links=[('Log', GH('ai-research-journey'))]),
]
BY = {p['id']: p for p in PROJECTS}
CASES = [p for p in PROJECTS if p.get('case')]

# ------------------------------------------------------------------ posters (SVG, drawn from code)
def poster_svg(p, w=400, h=500):
    R = random.Random(p['id'])
    f, b = p['pf'], p['pc']
    s = []
    k = p['k']
    if k == 'graph':
        pts = [(R.uniform(30, w - 30), R.uniform(40, h - 80)) for _ in range(26)]
        for i, a in enumerate(pts):
            for j in sorted(range(len(pts)), key=lambda j: (pts[j][0] - a[0]) ** 2 + (pts[j][1] - a[1]) ** 2)[1:3]:
                s.append(f'<line x1="{a[0]:.0f}" y1="{a[1]:.0f}" x2="{pts[j][0]:.0f}" y2="{pts[j][1]:.0f}" stroke="{f}" stroke-opacity=".35"/>')
        path = [0, 4, 9, 13, 17]
        d = 'M' + ' L'.join(f'{pts[i][0]:.0f} {pts[i][1]:.0f}' for i in path)
        s.append(f'<path d="{d}" fill="none" stroke="#111214" stroke-width="3" stroke-dasharray="7 6"><animate attributeName="stroke-dashoffset" from="26" to="0" dur="1s" repeatCount="indefinite"/></path>')
        for i, (x, y) in enumerate(pts):
            r = 7 if i in path else 3
            s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r}" fill="{"#111214" if i in path else f}"/>')
    elif k == 'compass':
        cx, cy = w / 2, h * .44
        for r in range(30, 200, 26):
            s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{f}" stroke-opacity="{.15 + r / 600:.2f}"/>')
        for a in range(0, 360, 15):
            t = math.radians(a); r1 = 180 if a % 90 else 168
            s.append(f'<line x1="{cx + math.cos(t) * r1:.0f}" y1="{cy + math.sin(t) * r1:.0f}" x2="{cx + math.cos(t) * 192:.0f}" y2="{cy + math.sin(t) * 192:.0f}" stroke="{f}"/>')
        for a, r in [(-60, 120), (20, 80), (140, 150), (210, 100), (290, 60)]:
            t = math.radians(a)
            x, y = cx + math.cos(t) * r, cy + math.sin(t) * r
            s.append(f'<rect x="{x - 9:.0f}" y="{y - 9:.0f}" width="18" height="18" fill="{f}"/>')
        s.append(f'<g><animateTransform attributeName="transform" type="rotate" values="-20 {cx} {cy};25 {cx} {cy};-20 {cx} {cy}" dur="7s" repeatCount="indefinite"/>'
                 f'<polygon points="{cx},{cy - 150} {cx + 12},{cy} {cx - 12},{cy}" fill="#ff3d17"/><polygon points="{cx},{cy + 150} {cx + 12},{cy} {cx - 12},{cy}" fill="{f}" fill-opacity=".5"/></g>')
        s.append(f'<text x="{cx}" y="{cy - 200}" text-anchor="middle" fill="{f}" font-family="IBM Plex Mono, monospace" font-size="13">N</text>')
    elif k == 'strokes':
        for i in range(5):
            y = 90 + i * 70
            d = f'M -10 {y} ' + ' '.join(f'Q {x + 30} {y + R.uniform(-60, 60):.0f} {x + 60} {y + R.uniform(-20, 20):.0f}' for x in range(-10, w + 60, 60))
            sw = R.choice([3, 5, 9, 14])
            s.append(f'<path d="{d}" fill="none" stroke="{f}" stroke-width="{sw}" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1">'
                     f'<animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;.4;.85;1" dur="{6 + i}s" begin="{i * .4}s" repeatCount="indefinite"/></path>')
        s.append(f'<circle cx="{w * .68}" cy="{h * .28}" r="46" fill="#ffffff"/>')
    elif k == 'breathe':
        cx, cy = w / 2, h * .44
        for i, r in enumerate([160, 124, 90, 58, 28]):
            s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{f}" fill-opacity="{.08 + i * .1:.2f}"><animate attributeName="r" values="{r};{r * 1.12:.0f};{r}" dur="5s" begin="{i * .2}s" repeatCount="indefinite"/></circle>')
        s.append(f'<text x="{cx}" y="{h - 70}" text-anchor="middle" fill="{f}" font-family="IBM Plex Mono, monospace" font-size="13" letter-spacing="2">BREATHE IN · BREATHE OUT</text>')
    elif k == 'memo':
        for i in range(14):
            y = 60 + i * 22; ww = R.uniform(.35, .9) * (w - 80)
            s.append(f'<rect x="40" y="{y}" width="{ww:.0f}" height="7" fill="{f}" fill-opacity="{.25 if i % 5 else .85}"/>')
        for i, v in enumerate([.3, .55, .8, .45]):
            s.append(f'<rect x="{40 + i * 82}" y="{h - 90 - v * 90:.0f}" width="62" height="{v * 90:.0f}" fill="{"#ff3d17" if i == 2 else f}"/>')
    elif k == 'diff':
        for i in range(17):
            y = 50 + i * 22; mode = R.random()
            col = '#13d17c' if mode > .78 else '#ff6b6b' if mode < .16 else f
            ww = R.uniform(.25, .85) * (w - 100)
            s.append(f'<text x="30" y="{y + 7}" fill="{col}" font-family="IBM Plex Mono, monospace" font-size="12">{"+" if col == "#13d17c" else "−" if col == "#ff6b6b" else " "}</text>')
            s.append(f'<rect x="{50 + R.choice([0, 16, 32])}" y="{y}" width="{ww:.0f}" height="8" fill="{col}" fill-opacity="{1 if col != f else .4}"/>')
    elif k == 'calendar':
        for r in range(6):
            for c in range(7):
                x, y = 34 + c * 48, 70 + r * 52
                on = R.random() > .72
                s.append(f'<rect x="{x}" y="{y}" width="36" height="36" fill="{f if on else "none"}" stroke="{f}" stroke-opacity=".5"/>')
    elif k == 'face':
        cx, cy = w / 2, h * .42
        pts = []
        for i in range(70):
            t = R.uniform(0, math.tau); rr = math.sqrt(R.random())
            pts.append((cx + math.cos(t) * rr * 115, cy + math.sin(t) * rr * 150))
        for i, a in enumerate(pts):
            for j in sorted(range(len(pts)), key=lambda j: (pts[j][0] - a[0]) ** 2 + (pts[j][1] - a[1]) ** 2)[1:4]:
                s.append(f'<line x1="{a[0]:.0f}" y1="{a[1]:.0f}" x2="{pts[j][0]:.0f}" y2="{pts[j][1]:.0f}" stroke="{f}" stroke-opacity=".35"/>')
        for x, y in pts: s.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="2.2" fill="{f}"/>')
        s.append(f'<rect x="{cx - 135}" y="{cy - 170}" width="270" height="340" fill="none" stroke="#ff3d17" stroke-width="2"/>')
    elif k == 'sonar':
        cx, cy = w / 2, h - 60
        for r in range(40, 420, 34):
            s.append(f'<path d="M {cx - r} {cy} A {r} {r} 0 0 1 {cx + r} {cy}" fill="none" stroke="{f}" stroke-opacity="{max(.1, .8 - r / 500):.2f}"/>')
        s.append(f'<circle cx="{cx + 70}" cy="{cy - 210}" r="9" fill="#ff3d17"><animate attributeName="opacity" values="1;.2;1" dur="1.4s" repeatCount="indefinite"/></circle>')
    elif k == 'wave':
        for j in range(6):
            d = 'M ' + ' L '.join(f'{x} {h / 2 + math.sin(x / 26 + j) * (70 - j * 10) * math.sin(x / w * math.pi):.0f}' for x in range(0, w + 1, 8))
            s.append(f'<path d="{d}" fill="none" stroke="{f}" stroke-opacity="{1 - j * .15:.2f}" stroke-width="{3 - j * .4:.1f}"/>')
    elif k == 'petals':
        cx, cy = w / 2, h * .44
        for i in range(10):
            a = i * 36
            s.append(f'<ellipse cx="{cx}" cy="{cy - 80}" rx="34" ry="84" fill="{f}" fill-opacity=".14" transform="rotate({a} {cx} {cy})"/>')
        s.append(f'<circle cx="{cx}" cy="{cy}" r="26" fill="#ff3d17"/>')
    elif k == 'stairs':
        for i in range(8):
            s.append(f'<rect x="{30 + i * 44}" y="{h - 70 - (i + 1) * 46}" width="44" height="{(i + 1) * 46}" fill="{f}" fill-opacity="{.12 + i * .1:.2f}"/>')
        s.append(f'<circle cx="{30 + 7 * 44 + 22}" cy="{h - 70 - 8 * 46 - 22}" r="12" fill="#ffb000"/>')
    elif k == 'habits':
        for r in range(6):
            for c in range(7):
                x, y = 40 + c * 46, 70 + r * 56
                on = R.random() > .3
                s.append(f'<circle cx="{x + 16}" cy="{y + 16}" r="15" fill="{f if on else "none"}" stroke="{f}"/>')
            s.append(f'<text x="{w - 26}" y="{y + 21}" fill="{f}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="11">W{r + 1}</text>')
    elif k == 'chat':
        y = 50
        for i in range(7):
            ww = R.uniform(120, 260); left = i % 2 == 0
            x = 30 if left else w - 30 - ww
            s.append(f'<rect x="{x:.0f}" y="{y}" width="{ww:.0f}" height="38" rx="19" fill="{f}" fill-opacity="{.95 if left else .3}"/>')
            y += 54
    elif k == 'checks':
        rows = ['nop      0.0', 'oracle   1.0  1.0  1.0', 'mutants  61 / 62', 'click    2,434 green', 'tamper   7 / 7 blocked']
        for i in range(5):
            y = 70 + i * 62
            s.append(f'<rect x="34" y="{y}" width="30" height="30" fill="none" stroke="{f}" stroke-width="2"/>')
            s.append(f'<path d="M40 {y + 15} l7 8 l13 -16" fill="none" stroke="#13d17c" stroke-width="3.5"><animate attributeName="stroke-dasharray" values="0 40;40 0" dur="{.6 + i * .2:.1f}s" fill="freeze"/></path>')
            s.append(f'<text x="80" y="{y + 21}" fill="{f}" font-family="IBM Plex Mono, monospace" font-size="15">{rows[i]}</text>')
        s.append(f'<text x="34" y="{h - 60}" fill="#13d17c" font-family="IBM Plex Mono, monospace" font-size="13">5 / 5 TASKS PASS</text>')
    elif k == 'notch':
        s.append(f'<rect x="20" y="40" width="{w - 40}" height="{h - 120}" rx="18" fill="none" stroke="{f}" stroke-width="3"/>')
        s.append(f'<rect x="{w / 2 - 70}" y="40" width="140" height="30" rx="14" fill="{f}"/>')
        s.append(f'<rect x="{w / 2 - 70}" y="40" width="140" height="30" rx="14" fill="{f}"><animate attributeName="width" values="140;250;250;140" keyTimes="0;.2;.8;1" dur="6s" repeatCount="indefinite"/><animate attributeName="x" values="{w / 2 - 70};{w / 2 - 125};{w / 2 - 125};{w / 2 - 70}" keyTimes="0;.2;.8;1" dur="6s" repeatCount="indefinite"/></rect>')
        for i, (t, op) in enumerate([('you draw yourself in', .35), ('and the notch sings it back', 1), ('one line at a time', .35)]):
            s.append(f'<text x="{w / 2}" y="{170 + i * 42}" text-anchor="middle" fill="{f}" fill-opacity="{op}" font-family="Archivo, Arial, sans-serif" font-weight="{700 if op == 1 else 500}" font-size="{22 if op == 1 else 17}">{t}</text>')
        for i in range(24):
            bh = 8 + abs(math.sin(i * .9)) * 34
            s.append(f'<rect x="{60 + i * 12}" y="{330 - bh}" width="6" height="{bh:.0f}" fill="{f}"><animate attributeName="height" values="{bh:.0f};{bh * .4:.0f};{bh:.0f}" dur="{.8 + (i % 5) * .15:.2f}s" repeatCount="indefinite"/><animate attributeName="y" values="{330 - bh:.0f};{330 - bh * .4:.0f};{330 - bh:.0f}" dur="{.8 + (i % 5) * .15:.2f}s" repeatCount="indefinite"/></rect>')
    elif k == 'phones':
        s.append(f'<rect x="40" y="70" width="140" height="290" rx="24" fill="none" stroke="{f}" stroke-width="3"/><rect x="88" y="82" width="44" height="12" rx="6" fill="{f}"/>')
        s.append(f'<rect x="200" y="110" width="170" height="240" rx="16" fill="none" stroke="{f}" stroke-width="3"/>')
        for i in range(5):
            s.append(f'<rect x="58" y="{120 + i * 34}" width="{104 - (i % 2) * 30}" height="14" fill="{f}" fill-opacity=".5"/><rect x="216" y="{132 + i * 34}" width="{138 - (i % 3) * 30}" height="14" fill="{f}" fill-opacity=".5"/>')
        s.append(f'<text x="40" y="{h - 70}" fill="{f}" font-family="IBM Plex Mono, monospace" font-size="13">NO MAC · NO IPHONE · JUST PUSH</text>')
    elif k == 'geo':
        cx, cy = w / 2, h * .42
        for r in range(30, 230, 32): s.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="{f}" stroke-opacity="{.15 + (r == 158) * .7:.2f}" stroke-width="{3 if r == 158 else 1}" {"stroke-dasharray=\"8 6\"" if r == 158 else ""}/>')
        s.append(f'<path d="M{cx} {cy - 40} c-22 0 -36 16 -36 34 c0 26 36 58 36 58 s36 -32 36 -58 c0 -18 -14 -34 -36 -34 z" fill="{f}"/><circle cx="{cx}" cy="{cy - 6}" r="12" fill="{b}"/>')
        for x, y in [(120, 120), (300, 150), (90, 300), (310, 290), (230, 330)]:
            s.append(f'<circle cx="{x}" cy="{y}" r="6" fill="{f}"/>')
    elif k == 'loss':
        d = 'M 30 70 ' + ' '.join(f'L {x} {70 + 300 * (1 - math.exp(-(x - 30) / 80)) + R.uniform(-8, 8) * math.exp(-(x - 30) / 160):.0f}' for x in range(36, w - 20, 6))
        s.append(f'<path d="{d}" fill="none" stroke="{f}" stroke-width="2.5"/>')
        s.append(f'<line x1="30" y1="400" x2="{w - 20}" y2="400" stroke="{f}" stroke-opacity=".3"/>')
        s.append(f'<circle cx="{w * .72}" cy="200" r="34" fill="none" stroke="#ff3d17" stroke-width="2"/>')
        s.append(f'<text x="{w * .72}" y="150" text-anchor="middle" fill="#ff3d17" font-family="IBM Plex Mono, monospace" font-size="13">gap?</text>')
    return (f'<svg viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'
            f'<rect width="{w}" height="{h}" fill="{b}"/>' + ''.join(s) + '</svg>')

def poster(p, label=True, cls=''):
    lab = f'<span class="pl"><span>{E(p["n"])}</span><span>{PROJECTS.index(p) + 1:02d}</span></span>' if label else ''
    svg = poster_svg(p)
    if 'wide' in cls: svg = svg.replace('preserveAspectRatio="xMidYMid slice"', 'preserveAspectRatio="xMidYMid meet"')   # whole poster, centred on its colour
    return f'<div class="poster {cls}" style="--pc:{p["pc"]};--pf:{p["pf"]}">{svg}{lab}</div>'

# ------------------------------------------------------------------ shell
FAV = ("data:image/svg+xml," + "%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23111214'/%3E"
       "%3Ctext x='8' y='46' font-family='Arial' font-weight='900' font-size='38' fill='%23ebecee'%3Em%3C/text%3E%3Ccircle cx='52' cy='42' r='5' fill='%23ff3d17'/%3E%3C/svg%3E")

def shell(title, desc, body, pre, page_class=''):
    nav = nav_html(pre)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta name="theme-color" content="#ebecee">
<link rel="icon" href="{FAV}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,100..900&family=IBM+Plex+Mono:wght@400;500&display=swap">
<link rel="stylesheet" href="{pre}assets/site.css?v={VER("assets/site.css")}">
<script>document.documentElement.classList.add('js');setTimeout(function(){{document.documentElement.classList.add('loaded')}},5000);</script>
<script defer src="{pre}vendor/lenis.min.js"></script>
<script defer src="{pre}assets/site.js?v={VER("assets/site.js")}"></script>
</head>
<body>
<div class="loader mono" aria-hidden="true"><span class="count num">000</span><span class="meta">Manav Sinh<br>Portfolio · 2026</span></div>
<div class="panels" aria-hidden="true">{"<i></i>" * 12}</div>
<div class="guides" aria-hidden="true"><div class="grid wrap">{"<i></i>" * 12}</div></div>
<div class="cursor" aria-hidden="true"><b>View</b></div>
<div id="app" class="{page_class}">
{nav}
<main>
{body}
</main>
</div>
</body>
</html>
'''

def nav_html(pre):
    def l(href, text, key, extra=''):
        return f'<li class="{extra}"><a class="l mono" data-k="{key}" href="{href}"><span>{text}</span><span>{text}</span></a></li>'
    return f'''<header class="nav"><div class="grid wrap">
  <a class="logo" href="{pre}index.html" aria-label="mnv home">mnv<i>.</i></a>
  <ul>{l(pre + "work/index.html", "Work", "work")}{l(pre + "about.html", "About", "about")}{l(pre + "contact.html", "Contact", "contact")}{l(pre + "model/index.html", "Lab", "lab", "x")}</ul>
  <span class="clock mono">Vadodara <span class="num" data-clock>--:--</span> IST</span>
</div></header>'''

def footer(pre):
    return f'''<footer class="foot dark wrap" data-tone="#ebecee"><div class="grid">
  <div class="ask"><span class="label">Got something worth building?</span><span class="label">Open to internships, research and hackathon teams</span></div>
  <a class="big-link" href="{pre}contact.html" data-cursor="Say hi" style="grid-column:1/-1">Let's talk<span class="red">→</span></a>
  <div class="cols mono">
    <div><span class="label">Elsewhere</span><a href="mailto:{EMAIL}">Email ↗</a><a href="https://in.linkedin.com/in/mnvdev" target="_blank" rel="noopener">LinkedIn ↗</a><a href="https://github.com/manav-Mnv" target="_blank" rel="noopener">GitHub ↗</a></div>
    <div><span class="label">Explore</span><a href="{pre}work/index.html">All work</a><a href="{pre}about.html">About</a><a href="{pre}model/index.html">MANAV-1, the lab</a></div>
    <div><span class="label">Based in</span><span>Vadodara, India</span><span>22.31° N, 73.18° E</span></div>
    <div><span class="label">Local time</span><span><span class="num" data-clock>--:--</span> IST</span><span>© 2026 Manav Sinh</span></div>
  </div>
</div></footer>'''

def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w').write(text)
    print('wrote', rel, len(text) // 1024, 'KB')

def skill_counts():
    return {k: [p['n'] for p in PROJECTS if k in p['sk']] for k in SKILLS}

# ------------------------------------------------------------------ home
def home():
    pre = ''
    rows = ''
    for i, p in enumerate(CASES):
        rows += f'''<a class="row-l" href="work/{p["id"]}.html" style="--pc:{p["pc"]};--pf:{p["pf"]}" data-cursor="Open">
  <span class="i mono num">{i + 1:02d}</span><span class="n">{E(p["n"])}</span><span class="g mono">{E(p["tag"])}</span><span class="y mono">Case study <span class="arr">↗</span></span>
  <span class="thumb">{poster(p, label=False)}</span></a>'''
    sc = skill_counts(); mx = max(len(v) for v in sc.values())
    skills = ''.join(f'''<div class="sk"><span class="k">{E(SKILLS[k])}</span><span class="p mono">{E(", ".join(v[:4]))}{"…" if len(v) > 4 else ""}</span>
  <span class="c mono num">{len(v):02d}<span class="bar"><i style="--v:{len(v) / mx * 100:.0f}%"></i></span></span></div>''' for k, v in sorted(sc.items(), key=lambda kv: -len(kv[1])))
    body = f'''
<section class="hero wrap" data-intro>
  <canvas id="graph" aria-hidden="true"></canvas>
  <div class="top grid">
    <div class="a mono fade" style="--d:.1s"><span class="label">Portfolio</span><br>Index · 2026</div>
    <p class="b intro split">I build AI agents that <em class="nosplit">show their work</em>, and Swift apps that feel personal.</p>
    <div class="c mono fade" style="--d:.2s"><span class="pill"><span class="pulse"></span>Open to internships</span><span class="label">22.31° N, 73.18° E<br>Vadodara, India</span></div>
  </div>
  <div>
    <h1 class="name" aria-label="Manav Sinh"><span class="row r1">Manav</span><span class="row r2">Sinh</span></h1>
    <div class="bottom mono"><span class="label fade" style="--d:.5s">B.Tech CSE · AI/ML · Parul University</span><span class="label fade" style="--d:.6s">Press G for the grid</span><a href="#work" class="fade" style="--d:.7s">Scroll ↓</a></div>
  </div>
</section>

<section class="sec wrap" id="work">
  <div class="sec-head grid"><h2 class="t h2 split">Selected work</h2><div class="m mono"><span class="label">{len(CASES):02d} case studies of {len(PROJECTS)} projects</span><br><a href="work/index.html">See the full index <span class="arr">↗</span></a></div></div>
  <div class="list" data-follow>{rows}</div>
  <div class="follow" aria-hidden="true"><div class="stack"></div></div>
</section>

<section class="statement wrap">
  <div class="grid">
    <p data-lit>I build agents that <span class="r">show their work,</span> apps that feel personal, and tools my campus actually uses.</p>
    <span class="side label">(What ties it together)</span>
    <p class="side2 body fade">Most of my projects share one idea: memory. Hound remembers every case as nodes in a graph. LUME places your memories in the room around you. The Room keeps a private journal on your phone.</p>
  </div>
</section>

<section class="sec wrap">
  <div class="sec-head grid"><h2 class="t h2 split">What I build with</h2><div class="m mono"><span class="label">Projects per skill, from my public repos</span></div></div>
  <div class="skills">{skills}</div>
</section>

<section class="sec">
  <div class="marquee" aria-hidden="true"><div class="t">{("<span>Internships</span><span class='s'>✺</span><span class='o'>Research</span><span class='s'>✺</span><span>Hackathons</span><span class='s'>✺</span><span class='o'>Swift chats</span><span class='s'>✺</span>" * 2)}</div></div>
</section>
{footer(pre)}'''
    write('index.html', shell('Manav Sinh · mnv', 'Manav Sinh (mnv): AI/ML student at Parul University building agents that show their work, and Swift apps that feel personal.', body, pre, 'p-home'))

# ------------------------------------------------------------------ work index
def work_index():
    pre = '../'
    counts = {t: sum(t in p['th'] for p in PROJECTS) for t in THEMES}
    chips = f'<button class="chip mono on" data-f="all">All<sup>{len(PROJECTS)}</sup></button>' + ''.join(
        f'<button class="chip mono" data-f="{t}">{E(n)}<sup>{counts[t]}</sup></button>' for t, n in THEMES.items())
    rows, cards = '', ''
    for i, p in enumerate(PROJECTS):
        href = f'{p["id"]}.html' if p.get('case') else p['links'][0][1]
        ext = '' if p.get('case') else ' target="_blank" rel="noopener"'
        go = '<span class="cs">Case study</span> <span class="arr">↗</span>' if p.get('case') else 'GitHub <span class="arr">↗</span>'
        rows += f'''<a class="idx-row" href="{href}"{ext} data-th="{" ".join(p["th"])}" style="--pc:{p["pc"]}" data-cursor="{"Open" if p.get("case") else "Code"}">
  <span class="i mono num">{i + 1:02d}</span><span class="n"><i class="dot"></i>{E(p["n"])}</span><span class="w">{E(p["what"])}</span><span class="s mono">{E(p["tag"])}</span><span class="go mono">{go}</span></a>'''
        cards += f'''<a class="card" href="{href}"{ext} data-th="{" ".join(p["th"])}" data-cursor="{"Open" if p.get("case") else "Code"}">{poster(p, cls="wide" if i % 6 == 5 else "")}
  <span class="cap"><b>{E(p["n"])}</b><span class="mono label">{E(p["tag"])}</span></span></a>'''
    body = f'''
<section class="page-head wrap" data-intro>
  <div class="grid"><h1 class="t h1 split">Every project, in one index</h1><div class="c"><span class="count num">{len(PROJECTS)}</span><br><span class="label">Public projects · 2025–26</span></div></div>
</section>
<section class="wrap" data-index>
  <div class="toolbar"><div class="chips">{chips}</div><div class="views mono" role="group" aria-label="View"><button data-v="list" class="on">List</button><button data-v="grid">Grid</button></div></div>
  <div class="idx">{rows}</div>
  <div class="gridview">{cards}</div>
</section>
{footer(pre)}'''
    write('work/index.html', shell('Work · mnv', 'Every public project by Manav Sinh: agents, graphs, Swift apps and campus tools.', body, pre, 'p-work'))

# ------------------------------------------------------------------ case studies
def case(p, nxt):
    pre = '../'
    links = ' · '.join(f'<a href="{u}" target="_blank" rel="noopener">{E(t)} ↗</a>' for t, u in p['links'])
    themes = ', '.join(THEMES[t] for t in p['th'])
    chapters = [('What', p['what']), ('Why', p['why'])]
    extra = ''
    if p.get('proof'): chapters.append(('Proof', p['proof']))
    if p.get('memory'): chapters.append(('Memory', p['memory']))
    ch_html = ''
    for i, (k, v) in enumerate(chapters):
        inner = f'<p class="lede fade">{E(v)}</p>'
        if k == 'Proof': inner = f'<p class="lede proof fade">{E(v)}</p>'
        if p['id'] == 'hound' and k == 'What':
            inner += ('<p class="body fade">Each report sentence points back to the read-only query that produced it. A query of this shape, for example, walks up to three hops of payments out from a flagged account:</p>'
                      '<pre class="cypher fade"><span class="kw">MATCH</span> (a:Account {flag: true})-[:SENT*1..3]-&gt;(b)\n<span class="kw">RETURN</span> b.id, count(*) <span class="kw">AS</span> paths</pre>')
        ch_html += f'''<section class="chapter wrap"><div class="grid"><div class="k"><span class="label">{i + 1:02d}</span><b>{k}</b></div><div class="v">{inner}</div></div></section>'''
    stack = ''.join(f'<span class="mono">{E(x.strip())}</span>' for x in p['stack'].split('·'))
    ch_html += f'''<section class="chapter wrap"><div class="grid"><div class="k"><span class="label">{len(chapters) + 1:02d}</span><b>Stack</b></div><div class="v"><div class="stack-list">{stack}</div></div></div></section>'''
    body = f'''
<div style="--pc:{p["pc"]};--pf:{p["pf"]};--acc:{p["pc"]}">
<section class="case-hero wrap" data-intro data-tone="{p['pf']}">
  <div class="grid">
    <div class="crumb mono"><a href="index.html">Work</a><span>/</span><span>{PROJECTS.index(p) + 1:02d}</span></div>
    <h1 class="split">{E(p["n"])}</h1>
    <p class="tagline fade" style="--d:.3s">{E(p["line"])}</p>
    <div class="meta mono fade" style="--d:.4s">
      <div><span class="mono">Context</span><span>{E(p["tag"])}</span></div>
      <div><span class="mono">Themes</span><span>{E(themes)}</span></div>
      <div><span class="mono">{"Team" if p.get("team") else "Role"}</span><span>{E(p.get("team", "Design + build"))}</span></div>
      <div><span class="mono">Links</span><span>{links}</span></div>
    </div>
  </div>
</section>
<div class="case-art" data-tone="{p['pf']}">{poster(p, label=False, cls="wide")}</div>
{ch_html}
<a class="next wrap" href="{nxt["id"]}.html" style="--nc:{nxt["pc"]};--nf:{nxt["pf"]}" data-tone="{nxt['pf']}" data-cursor="Next">
  <span class="top mono"><span>Next case study</span><span>{CASES.index(nxt) + 1:02d} / {len(CASES):02d}</span></span><b>{E(nxt["n"])}</b></a>
</div>
{footer(pre)}'''
    write(f'work/{p["id"]}.html', shell(f'{p["n"]} · mnv', p['line'], body, pre, 'p-case'))

# ------------------------------------------------------------------ about
def about():
    pre = ''
    tagg = lambda pid: f'<a class="ref nosplit" href="work/{pid}.html" style="--pc:{BY[pid]["pc"]};--pf:{BY[pid]["pf"]}">{E(BY[pid]["n"])} ↗</a>'
    path = [
        ('Now', 'Parul University', 'B.Tech CSE on the AI/ML track, in Vadodara.'),
        ('Club', 'Swift Coding Club', 'Helping run it and its Apple Lab, and taking the club to meetups like Swift Mumbai at Paytm.'),
        ('WWDC26', 'Swift Student Challenge', 'Fragments, a story you draw yourself into, built with SwiftUI and PencilKit.'),
        ('2026', 'Graph Hacks', 'Hound, AML agents on FalkorDB, with Team Musketeer.'),
        ('2026', 'IndeHub Hackathon', 'The Room, a privacy-first wellness app for students.'),
        ('2026', 'Innodata AI Hackathon', 'Hallmark, a solo entry: a factory for coding tasks that agents cannot cheat.'),
        ('Community', 'GDG Baroda', 'Monthly meetups and SwiftDidLoad sessions.'),
        ('Next', 'GSoC + research', 'Preparing for Google Summer of Code and logging my path into AI research.'),
    ]
    rows = ''.join(f'<div class="p fade"><span class="when mono">{E(a)}</span><b>{E(b)}</b><span>{E(c)}</span></div>' for a, b, c in path)
    sc = skill_counts()
    tools = ''.join(f'<div class="sk"><span class="k">{E(SKILLS[k])}</span><span class="p mono">{E(", ".join(v))}</span><span class="c mono num">{len(v):02d}</span></div>' for k, v in sorted(sc.items(), key=lambda kv: -len(kv[1])))
    body = f'''
<section class="about-hero wrap" data-intro>
  <div class="grid">
    <span class="label fade" style="grid-column:1/-1;margin-bottom:28px">About · Manav Sinh</span>
    <p class="big split">I'm Manav, an AI/ML student who builds agents that explain themselves {tagg("hound")} and Swift apps that feel personal {tagg("lume")}</p>
  </div>
</section>
<section class="about-cols wrap"><div class="grid">
  <div class="l"><span class="label">(01) The short version</span></div>
  <div class="r">
    <p class="lede fade">I study Computer Science on the AI/ML track at Parul University in Vadodara, and I help run the Swift Coding Club there.</p>
    <p class="body fade">I like problems where the answer has to be explained, not just produced. That's why Hound writes reports where every sentence cites the graph query behind it, and why so much of what I build is about memory: keeping it, placing it, protecting it.</p>
    <p class="body fade">Most of my work starts at a hackathon or in the club, and the useful parts keep going after. I learn in public, and I would rather ship a small thing that works than plan a big thing that doesn't.</p>
  </div>
</div></section>
<section class="about-cols wrap"><div class="grid">
  <div class="l"><span class="label">(02) Path so far</span></div>
  <div class="r wide path">{rows}</div>
</div></section>
<section class="about-cols wrap"><div class="grid">
  <div class="l"><span class="label">(03) Right now</span></div>
  <div class="r wide"><div class="now">
    <div class="fade"><span class="label">Building</span><b>Puma (EDGE) and the Apple Lab kiosk</b><span class="body">A campus event platform for Parul University, and face check-in for the club lab.</span></div>
    <div class="fade" style="--d:.1s"><span class="label">Learning</span><b>My AI research log</b><span class="body">Setup, experiments and notes, one phase at a time, on PyTorch with an Intel Arc GPU.</span></div>
    <div class="fade" style="--d:.2s"><span class="label">Looking for</span><b>Internships and research teams</b><span class="body">Agents, graphs, on-device ML or Swift. Hackathon teams welcome too.</span></div>
  </div></div>
</div></section>
<section class="about-cols wrap"><div class="grid">
  <div class="l"><span class="label">(04) Toolbox</span></div>
  <div class="r wide skills">{tools}</div>
</div></section>
{footer(pre)}'''
    write('about.html', shell('About · mnv', 'Manav Sinh: AI/ML student at Parul University, Swift Coding Club, hackathons and research.', body, pre, 'p-about'))

# ------------------------------------------------------------------ contact
def contact():
    pre = ''
    ways = [('Write to me', 'Email', 'mailto:' + EMAIL), ('LinkedIn', 'Message me', 'https://in.linkedin.com/in/mnvdev'), ('GitHub', 'See the code', 'https://github.com/manav-Mnv'),
            ('The lab', 'MANAV-1', 'model/index.html')]
    rows = ''.join(f'''<a class="way fade{' mail' if u.startswith('mailto') else ''}" style="--d:{i * .07:.2f}s" href="{u}"{' target="_blank" rel="noopener"' if u.startswith('http') else ''} data-cursor="Go">
  <span class="k mono">{E(k)}</span><b>{E(v)}</b><span class="a arr">↗</span></a>''' for i, (k, v, u) in enumerate(ways))
    body = f'''
<section class="contact dark wrap" data-intro data-tone="#ebecee">
  <div>
    <span class="label fade">Contact</span>
    <h1 class="split" style="margin-top:22px">Got something <span class="red">worth</span> building?</h1>
    <div class="ways">{rows}</div>
  </div>
  <div class="bot mono"><span>Internships · research · hackathon teams · Swift chats</span><span>Vadodara <span class="num" data-clock>--:--</span> IST</span><span>© 2026 Manav Sinh</span></div>
</section>'''
    write('contact.html', shell('Contact · mnv', 'Get in touch with Manav Sinh for internships, research and hackathon teams.', body, pre, 'p-contact dark'))


# ------------------------------------------------------------------ the lab: a small language model trained on Manav
def embed3d():
    """Place projects in 3D: one-hot themes and skills, centred, projected onto the top three principal components."""
    import numpy as np
    keys = list(THEMES) + list(SKILLS)
    X = np.array([[1.0 if k in p['th'] else 0.0 for k in THEMES] + [.7 if k in p['sk'] else 0.0 for k in SKILLS] for p in PROJECTS])
    X = X - X.mean(0)
    U, S, Vt = np.linalg.svd(X, full_matrices=False)
    Y = X @ Vt[:3].T
    Y = Y / np.abs(Y).max(0)
    R = random.Random(7)
    return [[round(float(v) + R.uniform(-.16, .16), 3) for v in row] for row in Y]   # jitter so projects with the same tags don't sit on top of each other

# ------------------------------------------------------------------ knowledge base for MANAV-1 (assets/kb.json)
ALIASES = {
    'hound': ['hound', 'aml', 'anti money laundering', 'money laundering', 'falkordb', 'graph hacks'],
    'hallmark': ['hallmark', 'innodata', 'task factory', 'harbor'],
    'mobby': ['mobby', 'notch', 'lyrics', 'music player'],
    'lume': ['lume', 'ar journal', 'light unveils memory'],
    'fragments': ['fragments', 'wwdc', 'wwdc26', 'pencilkit'],
    'the-room': ['the room', 'room', 'indehub', 'wellness'],
    'credit': ['intellicredit', 'credit', 'loan'],
    'review': ['code review', 'openenv', 'code review openenv'],
    'puma': ['puma', 'edge', 'events app'],
    'lab': ['apple lab', 'kiosk', 'apple lab kiosk'],
    'echo': ['echonav', 'echo', 'blind', 'visually impaired'],
    'po': ['po', 'mood'],
    'bloom': ['bloom'],
    'steps': ['swiftsteps', 'swift steps'],
    'routiner': ['routiner', 'habit tracker'],
    'hub': ['hub bot', 'whatsapp bot', 'tinkering hub'],
    'preview': ['ios preview', 'preview without a mac', 'without a mac'],
    'swifters': ['swifters'],
    'swiftattend': ['swiftattend', 'attendance'],
    'research': ['research log', 'ai research', 'pytorch', 'intel arc'],
}

def knowledge():
    import json
    facts = [
        ('bio', 'Who Manav is', "Manav Sinh, who goes by mnv, is a B.Tech Computer Science student on the AI/ML track at Parul University in Vadodara, India. He builds AI agents that show their work and Swift apps that feel personal.", 'about who manav mnv yourself introduce person student'),
        ('study', 'Education', "Manav studies B.Tech in Computer Science and Engineering with an AI/ML specialisation at Parul University, Vadodara, Gujarat.", 'study college university degree education btech parul course semester'),
        ('club', 'Swift Coding Club', "Manav helps run the Swift Coding Club at Parul University and its Apple Lab. He teaches SwiftUI, built the Apple Lab kiosk and Swifters for the club, and took the club to meetups like Swift Mumbai at Paytm.", 'club swift coding club apple lab community teach lead'),
        ('gdg', 'GDG Baroda', "Manav is part of the GDG Baroda community: monthly meetups and SwiftDidLoad sessions in Vadodara.", 'gdg google developer group baroda meetup community events'),
        ('hack', 'Hackathons', "Manav's hackathons and challenges: Graph Hacks 2026 with Team Musketeer (Hound), the WWDC26 Swift Student Challenge (Fragments), IndeHub Hackathon 2026 (The Room) and the Innodata AI Hackathon 2026, solo (Hallmark). IntelliCredit AI, Code Review OpenEnv and BLOOM also started at hackathons.", 'hackathon hackathons competition challenge award achievement won win'),
        ('now', 'Right now', "Right now Manav is doing AI/ML research (logged phase by phase, training with PyTorch on an Intel Arc GPU), preparing for Google Summer of Code, helping run the Swift Coding Club and going to GDG Baroda meetups.", 'now currently doing working right next plan goals gsoc future upcoming'),
        ('skills', 'Skills', "Manav's stack: Python and LLM agents with MCP for AI work; graphs and Cypher (from Hound); Swift and SwiftUI with ARKit and RealityKit for Apple platforms; on-device ML with Core ML and TensorFlow Lite; Kotlin for Android; and web backends with FastAPI, Flask, Node and Next.js. Plus C++ for fundamentals.", 'skills stack tech technologies languages tools know frameworks good at expertise'),
        ('contact', 'Contact', "Manav is open to internships, research collaborations and hackathon teams. Reach him by [Email](mailto:%s), on [LinkedIn](https://in.linkedin.com/in/mnvdev) or [GitHub](https://github.com/manav-Mnv)." % EMAIL, 'contact email reach hire internship job collaborate linkedin github message connect available'),
        ('place', 'Where', "Manav is based in Vadodara (Baroda), Gujarat, India. Time zone IST, UTC+05:30.", 'where location city live based from india vadodara baroda gujarat timezone'),
        ('why', 'Why work with him', "Why Manav: he ships under hackathon deadlines, builds AI that explains itself (every Hound report sentence cites the query behind it), works across AI and Apple platforms, and teaches what he learns in the Swift Coding Club.", 'why hire strengths good best reason should choose value'),
        ('weak', 'Known weaknesses', "Known biases, in the model card's words: overfits on Swift, and prefers projects with memory in them. He's still early in research and learning in public.", 'weakness weaknesses bad flaw improve limitation bias'),
        ('theme', 'The thread through his work', "Most of Manav's work is about memory: Hound keeps every case in a graph, LUME places memories in the room around you, The Room keeps a journal private on your phone.", 'theme thread common pattern memory philosophy approach style interest interests'),
        ('lab', 'About MANAV-1', "MANAV-1 is the Lab on Manav's site: a tiny model trained on one person. The core runs in your browser and answers by retrieving facts about Manav. Switch on the full brain to load a real small language model (Qwen2.5 0.5B Instruct) that runs privately on your device and can answer anything.", 'model manav-1 lab you work how llm ai chatbot bot built made trained'),
        ('site', 'This website', "This site is hand-built by Manav: a static site generated with Python, no framework, hosted on GitHub Pages. Pages swap without reloads, and the Lab is loaded only when you open it.", 'website site portfolio design built made how'),
    ]
    chunks = [dict(id=i, title=t, text=x, kw=k) for i, t, x, k in facts]
    for p in PROJECTS:
        parts = [f"{p['n']} ({p['tag']}): {p['what']}"] + ([p['why']] if p.get('why') else [])
        if p.get('proof'): parts.append('Results: ' + p['proof'])
        if p.get('memory'): parts.append(p['memory'])
        parts.append('Built with ' + p['stack'].replace(' · ', ', ') + '.')
        if p.get('team'): parts.append('Team: ' + p['team'] + '.')
        chunks.append(dict(id='p:' + p['id'], title=p['n'], text=' '.join(parts), proj=p['id'],
                           kw=' '.join(ALIASES.get(p['id'], [])) + ' ' + ' '.join(THEMES[t] for t in p['th']) + ' ' + ' '.join(SKILLS[k] for k in p['sk']) + ' project'))
    projects = {p['id']: dict(n=p['n'], tag=p['tag'], line=p.get('line', p['what']), what=p['what'], why=p.get('why', ''), proof=p.get('proof', ''), stack=p['stack'], team=p.get('team', ''),
                              th=p['th'], sk=p['sk'], links=p['links'], case=bool(p.get('case')), alias=ALIASES.get(p['id'], [p['n'].lower()])) for p in PROJECTS}
    data = dict(chunks=chunks, projects=projects, themes=THEMES, skills=SKILLS, email=EMAIL)
    open(os.path.join(ROOT, 'assets/kb.json'), 'w').write(json.dumps(data, ensure_ascii=False, separators=(',', ':')))
    print('wrote assets/kb.json', len(chunks), 'chunks')

def lab_body(pre='../', art=None, asset_pre=None):
    import json
    art = art or (lambda p: poster(p, label=False))
    ap = asset_pre or pre
    pts = embed3d()
    data = {p['id']: dict(n=p['n'], tag=p['tag'], what=p['what'], pc=p['pc'], pf=p['pf'], th=p['th'],
                          href=(f'{pre}work/{p["id"]}.html' if p.get('case') else p['links'][0][1]), case=bool(p.get('case')), xyz=pts[i])
            for i, p in enumerate(PROJECTS)}
    card = [
        ('Model', 'MANAV-1 · v7'), ('Architecture', f'1 human · {len(SKILLS)} skills → {len(THEMES)} themes → {len(PROJECTS)} projects'),
        ('Training data', 'B.Tech CSE (AI/ML) at Parul University, the Swift Coding Club, hackathons, every public GitHub repo'),
        ('Evaluated at', 'Graph Hacks 2026 (Hound) · WWDC26 Swift Student Challenge (Fragments) · IndeHub Hackathon 2026 (The Room) · Innodata AI Hackathon 2026 (Hallmark)'),
        ('Intended use', 'Internships, research collaborations, hackathon teams'),
        ('Strengths', 'Agents that explain themselves, graph queries, SwiftUI, shipping under a deadline'),
        ('Known biases', 'Overfits on Swift. Prefers projects with memory in them.'),
        ('Context window', 'Vadodara, India · IST (UTC+05:30)'),
        ('Contact', '__CONTACT__'),
    ]
    card_rows = ''.join(f'<div class="mc-row fade"><span class="label">{E(k)}</span><span>{E(v)}</span></div>' for k, v in card)
    card_rows = card_rows.replace('__CONTACT__', f'<a class="ul" href="mailto:{EMAIL}">Email</a> · <a class="ul" href="https://in.linkedin.com/in/mnvdev" target="_blank" rel="noopener">LinkedIn</a> · <a class="ul" href="https://github.com/manav-Mnv" target="_blank" rel="noopener">GitHub</a>')
    body = f'''
<section class="lab-hero wrap" data-intro>
  <div class="grid">
    <span class="label fade" style="grid-column:1/-1">(Lab) Model release · v7</span>
    <h1 class="name lab-name" aria-label="MANAV-1"><span class="row r1">MANAV-1</span></h1>
    <p class="lh-sub split">A small language model, trained on one person.</p>
    <div class="spec mono fade" style="--d:.3s">
      <div><span class="label">Parameters</span><span class="num">{len(PROJECTS)} projects · {len(SKILLS)} skills · {len(THEMES)} themes</span></div>
      <div><span class="label">Objective</span><span>Predict what Manav builds next</span></div>
      <div><span class="label">Hardware</span><span>One laptop, lots of chai</span></div>
    </div>
  </div>
</section>

<section class="lab-sec wrap" id="talk" data-lab="{E(json.dumps(data))}" data-lab-src="{ap}assets/lab.js?v={VER("assets/lab.js")}" data-brain-src="{ap}assets/brain.js?v={VER("assets/brain.js")}" data-kb="{ap}assets/kb.json?v={VER("assets/kb.json")}">
  <div class="lab-head grid"><span class="label">(01) Talk to it</span><p class="lab-note">Ask anything. The core model answers instantly from what it knows about Manav. Switch on the full brain and a real small language model runs on your device, so it can answer anything at all. The panel on the right shows what the model is doing while it writes.</p></div>
  <div class="console">
    <div class="conv">
      <div class="thread" id="thread" aria-live="polite"></div>
      <div class="chips" id="chips">{"".join(f'<button class="chip mono" type="button" data-q="{E(q)}">{E(q)}</button>' for q in ["What is Hound?", "Hound vs Hallmark", "His Swift projects?", "What is he up to now?", "Why hire him?", "What is RAG?", "Can we work together?"])}</div>
      <form id="ask" class="ask" autocomplete="off"><label class="sr" for="q">Ask MANAV-1</label><input id="q" placeholder="Ask MANAV-1 anything…" enterkeyhint="send"><button class="btn" id="send" type="submit">Send <span class="arr">↗</span></button></form>
    </div>
    <aside class="hood">
      <div class="hood-h"><span class="label">Under the hood</span><span class="mono mode" id="mode">Core · instant</span></div>
      <div class="hb"><div class="hb-h"><span class="label">Next token</span><span class="mono hb-n" id="ntNote">waiting</span></div><div id="nt" class="nt"></div></div>
      <div class="hb"><div class="hb-h"><span class="label">Confidence per token</span><span class="mono hb-n num" id="confStat">–</span></div><svg id="conf" class="conf" aria-hidden="true"></svg></div>
      <div class="hb"><div class="hb-h"><span class="label">Retrieved memory</span><span class="mono hb-n">top 3</span></div><ol id="mem" class="mem"></ol></div>
      <div class="brain" id="brain">
        <div><b>Full brain</b><p>Qwen2.5 0.5B Instruct, running privately in your browser. About 500 MB, downloaded once, then cached.</p></div>
        <button class="btn" id="brainBtn" type="button">Switch on</button>
        <div class="bar" id="brainBar" hidden><i></i></div><span class="mono brain-st" id="brainSt"></span>
      </div>
    </aside>
  </div>
</section>

<section class="lab-sec wrap" id="branches">
  <div class="lab-head grid"><span class="label">(02) How it writes</span><p class="lab-note">One token at a time. At every step the model scores each possible next token and samples one. Line weight is probability, the red path is the sentence it is writing now, and every ending lands on a real project. Ask about a project above and it writes that sentence.</p></div>
  <div class="grid predict">
    <div class="gen-wrap"><p class="gen" id="gen" aria-live="off"></p>
      <label class="temp mono"><span>Temperature</span><input id="gTemp" type="range" min="0.2" max="2" step="0.05" value="0.8"><b class="num" id="gTv">0.80</b></label></div>
    <div class="dist"><div class="dist-h mono"><span class="label">Considering now</span><span class="label num" id="gEnt">H = 0.00 bits</span></div><div id="dist"></div></div>
  </div>
  <div class="tree-wrap"><svg id="tree" role="img" aria-label="A tree of possible sentences about what Manav builds, each ending in a project"></svg></div>
</section>

<section class="lab-sec wrap" id="space">
  <div class="lab-head grid"><span class="label">(03) Embedding space</span><p class="lab-note">Each project is embedded by its themes and skills, then reduced to three dimensions. Projects that share more sit closer. Every project stands on its own stem above the floor, so you can read its depth. Tap one to fly to it, pick a theme to visit its cluster, or press Tour. When the model answers above, the camera flies to what it talked about.</p></div>
  <div class="space" id="spaceBox">
    <canvas id="floor" aria-hidden="true"></canvas>
    <svg id="links" aria-hidden="true"></svg>
    <div class="cards" id="cards">{"".join(f'<a class="pcard" data-id="{p["id"]}" href="{data[p["id"]]["href"]}"{"" if p.get("case") else " target=_blank rel=noopener"} data-cursor="Open">{art(p)}<span class="pn">{E(p["n"])}</span></a>' for p in PROJECTS)}</div>
    <div class="space-card mono" id="sCard" hidden><b></b><span class="t"></span><p></p><span class="nn"></span><a class="btn" id="sOpen" href="#">Open project <span class="arr">↗</span></a></div>
    <div class="sp-legend" role="group" aria-label="Fly to a theme">{"".join(f'<button class="sp-th mono" type="button" data-th="{t}">{E(n)}</button>' for t, n in THEMES.items())}</div>
    <div class="sp-bar" role="toolbar" aria-label="Space controls"><button class="sp-b mono" id="spTour" type="button">▶ Tour</button><button class="sp-b mono" id="spReset" type="button">Reset</button><button class="sp-b sq mono" id="spIn" type="button" aria-label="Zoom in">+</button><button class="sp-b sq mono" id="spOut" type="button" aria-label="Zoom out">−</button></div>
    <span class="space-hint mono label">Drag to orbit · pinch or +/− to zoom · tap a project</span>
  </div>
</section>

<section class="lab-sec wrap" id="train">
  <div class="lab-head grid"><span class="label">(04) Training run</span><p class="lab-note">The path so far, plotted as a loss curve. Every checkpoint taught the model something.</p></div>
  <div class="train"><svg id="loss" aria-hidden="true"></svg></div>
  <ol class="ckpts" id="ckpts">
    <li><span class="mono">ckpt 01</span><b>Parul University</b><span>B.Tech CSE, AI/ML track</span></li>
    <li><span class="mono">ckpt 02</span><b>Swift Coding Club</b><span>Helping run it, plus the Apple Lab</span></li>
    <li><span class="mono">ckpt 03</span><b>GDG Baroda</b><span>Monthly meetups, SwiftDidLoad</span></li>
    <li><span class="mono">ckpt 04</span><b>WWDC26</b><span>Fragments, Swift Student Challenge</span></li>
    <li><span class="mono">ckpt 05</span><b>Graph Hacks 2026</b><span>Hound, with Team Musketeer</span></li>
    <li><span class="mono">ckpt 06</span><b>IndeHub 2026</b><span>The Room</span></li>
    <li><span class="mono">ckpt 07</span><b>Innodata 2026</b><span>Hallmark, solo</span></li>
    <li><span class="mono">next</span><b>GSoC + research</b><span>Still training</span></li>
  </ol>
</section>

<section class="lab-sec wrap" id="card">
  <div class="lab-head grid"><span class="label">(05) Model card</span><p class="lab-note">What this model is for, what it was trained on, and where it falls short.</p></div>
  <div class="mcard">{card_rows}</div>
</section>


{footer(pre)}'''
    return body

def lab():
    pre = '../'
    body = lab_body(pre)
    write('model/index.html', shell('MANAV-1 · Lab', 'MANAV-1, a small language model trained on Manav: predict what he builds, explore his projects in embedding space, and read the model card.', body, pre, 'p-lab'))

if __name__ == '__main__':
    knowledge(); home(); work_index(); about(); contact(); lab()
    for i, p in enumerate(CASES): case(p, CASES[(i + 1) % len(CASES)])
