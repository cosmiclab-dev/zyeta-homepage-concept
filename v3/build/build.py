#!/usr/bin/env python3
"""Builds version 3 ("The line"). Run from the repo root: python3 v3/build/build.py   (needs Pillow)
The 3D bundle is built separately: see v3/README.md"""
import html, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE); REPO = os.path.dirname(OUT)
sys.dont_write_bytecode = True; sys.path[:0] = [HERE, os.path.join(REPO, 'build')]
from content import *; from content3 import *
from PIL import Image
V = '1'; e = html.escape; BY = {f['slug']: f for f in FLOORS}
NAV = [('Work', 'work.html'), ('Services', 'services.html'), ('Studio', 'studio.html'), ('Insights', 'insights.html'), ('Careers', 'careers.html')]
SIMG = {'design-and-build': 'portfolio-5', 'design-consultancy': '7elevenphase2-5'}
SHORT = ['Strategy', 'Design', 'MEP', 'Build', 'Furniture', 'Testing', 'Handover']


def img(p, name, alt='', sizes='100vw', lazy=True, kind='img', extra=''):
    m = p + '../media/'; w, h = Image.open(os.path.join(REPO, 'media/img', name + '.webp')).size
    if kind == 'drawn': return f'<img class="db__d" src="{p}drawn/{name}.webp" width="{w}" height="{h}" alt="" loading="{"lazy" if lazy else "eager"}" decoding="async"{extra}>'
    ss = f' srcset="{m}thumb/{name}.webp 480w, {m}img/{name}.webp {w}w" sizes="{sizes}"' if w > 900 and os.path.exists(os.path.join(REPO, 'media/thumb', name + '.webp')) else ''
    return f'<img src="{m}img/{name}.webp"{ss} width="{w}" height="{h}" alt="{e(alt)}" loading="{"lazy" if lazy else "eager"}" decoding="async"{extra}>'


def line(p, name, alt, cls='', slider=False, sizes='100vw', lazy=True, pos=''):
    """A picture with the line through it: drawing on the left, photograph on the right."""
    st = f' style="object-position:{pos}"' if pos else ''
    s = f'<input class="db__r" type="range" min="0" max="100" value="50" step="1" aria-label="Move the line between the drawing and the finished room">' if slider else ''
    return f'<div class="db {cls}"{" data-slide" if slider else " data-reveal"}>{img(p, name, sizes=sizes, lazy=lazy, kind="drawn", extra=st)}<div class="db__p">{img(p, name, alt, sizes, lazy, extra=st)}</div><i class="db__l" aria-hidden="true"></i>{s}</div>'


def nav(p, cur=''):
    c = lambda h: ' aria-current="page"' if h == cur else ''
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="nav"><a class="nav__z" href="{p}index.html" aria-label="Zyeta, home">ZYETA</a><p class="nav__n" role="note">Design concept, not the official Zyeta website</p>
<nav class="nav__l" aria-label="Main">{''.join(f'<a href="{p}{h}"{c(h)}>{t}</a>' for t, h in NAV)}</nav><a class="nav__c" href="{p}contact.html"{c('contact.html')}>Start a brief</a>
<button class="nav__m" type="button" aria-expanded="false" aria-controls="menu">Menu</button></header>
<div class="menu" id="menu" hidden><nav aria-label="Menu">{''.join(f'<a href="{p}{h}"{c(h)}>{t}</a>' for t, h in [('Home', 'index.html')] + NAV + [('Start a brief', 'contact.html')])}</nav></div><i class="sweep" aria-hidden="true"></i>'''


def foot(p, ask=True):
    ul = lambda xs, x=False: '<ul>' + ''.join(f'<li><a href="{h}"{" target=_blank rel=noopener" if x else ""}>{e(t)}</a></li>' for t, h in xs) + '</ul>'
    a = f'<a class="foot__a" href="{p}contact.html"><span class="out" aria-hidden="true">Draw us your floor</span><span class="sol">Draw us your floor</span></a>' if ask else ''
    return f'''<footer class="foot">{a}<div class="foot__g wrap"><div><h2>Bengaluru studio</h2><p>138, Field Marshal Cariappa Rd<br>Shanthala Nagar, Ashok Nagar<br>Bengaluru, Karnataka 560025</p><p><a href="tel:+916364599441">+91 63645 99441</a></p></div>
<div><h2>Site</h2>{ul([(t, p + h) for t, h in NAV + [('Contact', 'contact.html')]])}</div><div><h2>Follow</h2>{ul([('LinkedIn', 'https://www.linkedin.com/company/9431681/'), ('Instagram', 'https://www.instagram.com/zyeta_official/'), ('YouTube', 'https://www.youtube.com/channel/UCQvUrmPI_JJtdvjoc7bY1pQ')], True)}</div>
<div><h2>Official site</h2>{ul([('zyeta.com', 'https://www.zyeta.com/'), ('Privacy policy', 'https://www.zyeta.com/privacy-policy/')], True)}</div>
<p class="foot__s">Design concept, 2026. The floor on the home page is a 3D model, not a finished project. Blue drawings of real rooms are made from the photographs.</p></div></footer>'''


def page(path, title, desc, body, cur='', ask=True, js=('site',), cls='', head=''):
    p = '../' * path.count('/')
    t = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#F4F6F6">
<link rel="preload" as="font" href="{p}fonts/special-gothic.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}css/site.css?v={V}">{head}
<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion')</script>
</head>
<body class="{cls}">
{nav(p, cur)}
<main id="main">
{body}
</main>
{foot(p, ask)}
<script src="{p}../vendor/lenis.min.js" defer></script>
{''.join(f'<script type="module" src="{p}js/{s}.js?v={V}"></script>' for s in js)}
</body></html>
'''
    f = os.path.join(OUT, path); os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write(t); page.n += 1
page.n = 0


def programme(p, only=None, h='h3'):
    """The six services as a programme chart against the seven stages."""
    rows = ''
    for s in SERVICES:
        if only and s['slug'] != only: continue
        cells = ''.join(f'<i class="{"on" if i in s["stages"] else ""}" style="--i:{i}"></i>' for i in range(7)); lead = ', '.join(STAGES[i] for i in s['stages'])
        tag = f'<a href="{p}services/{s["slug"]}.html">' if not only else '<div>'
        rows += f'<li>{tag}<span class="pr__n">{e(s["name"])}</span><span class="pr__b" aria-hidden="true">{cells}</span><span class="vh">Covers: {e(lead)}.</span><span class="pr__l">{e(s["line"])}</span>{"</a>" if not only else "</div>"}</li>'
    return f'<div class="pr"><div class="pr__h" aria-hidden="true"><span></span><span class="pr__b">{"".join(f"<b>{x}</b>" for x in SHORT)}</span><span></span></div><ul>{rows}</ul></div>'


def plan(btn=True):
    return f'''<div class="plan" data-plan><div class="plan__s"><svg viewBox="0 0 1000 620" role="img" aria-label="A sketch plan that redraws as you change the numbers"></svg></div>
<div class="plan__f"><label>People<input type="number" name="people" inputmode="numeric" min="1" max="3000" value="180"></label><label>Square feet<input type="number" name="area" inputmode="numeric" min="500" max="400000" step="500" value="24000"></label>
<p class="plan__o" role="status"></p>{'<a class="btn" href="contact.html">Send this with a brief</a>' if btn else ''}</div></div>'''


def split(t, tag='h2', cls=''): return f'<{tag} class="split {cls}"><span class="out" aria-hidden="true">{t}</span><span class="sol">{t}</span></{tag}>'


def home():
    steps = ''.join(f'<li><div class="step"><h2>{e(h)}</h2><p>{e(t)}</p></div></li>' for h, t in STEPS)
    five = ''.join(f'''<li class="fl{" is-on" if i == 2 else ""}" style="--bg:{f['bg']};--fg:{f['fg']}{";--tx:-57%" if f["key"] == "seven2" else ""}"><div class="db" aria-hidden="true">{img('', f['hero'], kind='drawn', extra=f' style="object-position:{f["pos"]}"')}<div class="db__p">{img('', f['hero'], '', '(min-width:900px) 70vw, 100vw', extra=f' style="object-position:{f["pos"]}"')}</div><i class="db__l"></i></div>
<button class="fl__b" type="button" aria-expanded="{"true" if i == 2 else "false"}"><span>{e(f.get('short', f['name']))}</span></button><div class="fl__t"><h3>{e(f['idea'])}</h3><p>{e(f['line'])}</p><a class="go" href="work/{f['slug']}.html">See {e(f['name'])}</a></div></li>''' for i, f in enumerate(FLOORS))
    ask = ''.join(f'<details><summary>{e(FAQS[i][0])}</summary><p>{e(FAQS[i][1])}</p></details>' for i in ASK)
    qs = ''.join(f'<div id="q{i}" role="tabpanel" aria-labelledby="t{i}"{"" if i == 0 else " hidden"}><figure><blockquote>{e(q)}</blockquote><figcaption>{e(n)}, {e(c)}</figcaption></figure></div>' for i, (c, n, q) in enumerate(VOICES))
    tabs = ''.join(f'<button type="button" role="tab" id="t{i}" aria-controls="q{i}" aria-selected="{"true" if i == 0 else "false"}"{"" if i == 0 else " tabindex=-1"}>{e(c)}</button>' for i, (c, *_r) in enumerate(VOICES))
    ins = ''.join(f'<li><a href="{u}" target="_blank" rel="noopener"><span>{e(d)}</span><b>{e(t)}</b></a></li>' for c, d, t, im, u in (INSIGHTS[2], INSIGHTS[3], INSIGHTS[5]))
    body = f'''<div class="film" id="film">
<div class="film__s"><picture class="film__still"><source media="(max-width: 899px)" srcset="img/floor-tall.webp"><img src="img/floor.webp" width="1800" height="1012" alt="A 3D model of an office floor. Left of a blue line it is a drawing, right of it the room is built." fetchpriority="high"></picture><canvas id="gl" aria-hidden="true"></canvas><i class="film__l" aria-hidden="true"></i>
<div class="hero"><h1 class="split h0"><span class="out" aria-hidden="true"><span>We draw it.</span> <span>We build it.</span></span><span class="sol"><span>We draw it.</span> <span>We build it.</span></span></h1></div>
<label class="grip"><span class="vh">Move the line between the drawing and the finished floor</span><input type="range" min="0" max="100" step="1" value="42"><span class="grip__h" aria-hidden="true"><svg viewBox="0 0 44 20"><path d="M14 2 5 10l9 8M30 2l9 8-9 8" fill="none" stroke="currentColor" stroke-width="2.4"/></svg></span></label></div>
<div class="film__top" aria-hidden="true"></div><ol class="steps">{steps}</ol></div>
<section class="cut" aria-labelledby="cut-h"><div class="cut__s">{line('', 'linkedinbengaluruworkplacedesign-1', 'The finished LinkedIn reception in Bengaluru, with a rust sofa under a scalloped textile canopy', 'cut__i', pos='50% 60%')}</div><div class="cut__t wrap"><h2 class="h1" id="cut-h">Then it becomes theirs</h2><p>LinkedIn, Bengaluru. A real floor, designed by Zyeta.</p></div></section>
<section class="five" aria-labelledby="five-h"><div class="wrap five__h"><h2 class="h1" id="five-h">Five floors you could not swap</h2><p>Same trade, five clients, two cities. Each one starts from something only that client has.</p></div><ul class="fls">{five}</ul></section>
<section class="ask wrap" aria-labelledby="ask-h"><h2 class="h1" id="ask-h">What people ask before they call</h2><div>{ask}</div></section>
<section class="prog wrap" aria-labelledby="pr-h"><div class="prog__h"><h2 class="h1" id="pr-h">Start anywhere on the programme</h2><p>Six services against the seven stages of a floor. Some cover one stage. One covers all of them.</p></div>{programme('')}</section>
<section class="say wrap" aria-label="What clients say">{qs}<div class="tabs" role="tablist" aria-label="Choose a client">{tabs}</div></section>
<section class="set" id="plan" aria-labelledby="set-h"><div class="wrap"><div class="prog__h"><h2 class="h1" id="set-h">Set out your floor</h2><p>Two numbers are enough to start a drawing. This is a sketch to scale, not a quote.</p></div>{plan()}</div></section>
<section class="read wrap" aria-labelledby="re-h"><h2 class="h3" id="re-h">Lately from the studio</h2><ul>{ins}</ul></section>'''
    page('index.html', 'Zyeta concept: we draw it, we build it', 'Zyeta designs and builds workplaces across India and APAC. See a floor go from empty to finished, and five real ones.', body, js=('site', 'home'), cls='home')


def work():
    rows = ''.join(f'''<li style="--bg:{f['bg']};--fg:{f['fg']}"><a href="work/{f['slug']}.html">{line('', f['hero'], '', sizes='(min-width:900px) 66vw, 100vw', lazy=i > 0, pos=f['pos'])}<div class="wk__t"><h2>{e(f['idea'])}</h2><p>{e(f['name'])}, {e(f['city'])}</p></div></a></li>''' for i, f in enumerate(FLOORS))
    page('work.html', 'Work | Zyeta concept', 'Five workplaces by Zyeta in Bengaluru and Hyderabad.', f'<header class="top wrap"><h1 class="h0">Five floors</h1><p>Each one is built from something that belongs to that client and that city.</p></header><ul class="wk">{rows}</ul>', 'work.html')


def project(i, f):
    n = FLOORS[(i + 1) % len(FLOORS)]; p = '../'
    g = ''.join(f'<figure class="g-{k}">{line(p, im, alt, sizes="100vw" if k == "full" else "60vw") if k == "full" else img(p, im, alt, "60vw")}</figure>' for im, k, alt in f['gal'])
    src = next(x for x in PROJECTS if x['slug'] == f['slug'])
    svc = [s for s in SERVICES if s['related'] == f['slug']]
    body = f'''<div class="pj" style="--bg:{f['bg']};--fg:{f['fg']}">{line(p, f['hero'], f['name'] + ' in ' + f['city'], 'pj__h', slider=True, lazy=False, pos=f['pos'])}
<header class="pj__t wrap"><h1 class="h0">{e(f['idea'])}</h1><p class="lead">{e(f['line'])}</p><dl>{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in f['facts'])}</dl></header>
<div class="gal">{g}</div>
<section class="pj__n wrap"><h2 class="h1">What to look for</h2><ul>{''.join(f'<li>{e(x)}</li>' for x in f['look'])}</ul></section></div>
<a class="nx" href="{n['slug']}.html" style="--bg:{n['bg']};--fg:{n['fg']}">{line(p, n['hero'], '', 'nx__i', pos=n['pos'])}<span class="nx__t wrap"><span>Next floor: {e(n['name'])}, {e(n['city'])}</span><span class="h1">{e(n['idea'])}</span></span></a>'''
    page(f'work/{f["slug"]}.html', f'{f["name"]}, {f["city"]} | Zyeta concept', f['line'], body, 'work.html', cls='on-project')


def services():
    page('services.html', 'Services | Zyeta concept', 'Six services set against the seven stages of building a floor.', f'<header class="top wrap"><h1 class="h0">The programme</h1><p>Every floor goes through seven stages. Each service covers some of them, and one covers them all.</p></header><section class="prog wrap">{programme("")}</section>', 'services.html')


def service(s):
    p = '../'; f = BY[s['related']]; st = ''
    if s['slug'] == 'design-and-build': st = '<p class="note">Standard turnaround is 45 days under ideal conditions. Scope and complexity change that, and the first conversation is about what would change yours.</p>'
    o = ''.join(f'<li><a href="{x["slug"]}.html">{e(x["name"])}</a></li>' for x in SERVICES if x is not s); im = SIMG.get(s['slug'], s['img'])
    body = f'''<header class="top wrap"><h1 class="h0">{e(s['name'])}</h1><p>{e(s['line'])}.</p></header><section class="wrap prog prog--one">{programme(p, s['slug'])}</section>
<section class="wrap two"><p class="lead">{e(s['intro'])}</p><div><h2 class="h3">What is included</h2><ul class="tick">{''.join(f'<li>{e(x)}</li>' for x in s['inc'])}</ul>{st}</div></section>
<div class="wide">{line(p, im, '' if s['slug'] in SIMG else s['alt'])}</div>
<section class="wrap two two--c"><div><h2 class="h1">See it on a floor</h2><p><a class="go" href="../work/{f['slug']}.html">{e(f['idea'])}</a></p></div><div><h2 class="h3">Other services</h2><ul class="tick">{o}</ul></div></section>'''
    page(f'services/{s["slug"]}.html', f'{s["name"]} | Zyeta concept', s['intro'], body, 'services.html')


def studio():
    page('studio.html', 'Studio | Zyeta concept', 'The people behind the floors, how they work and where.', f'''<header class="top wrap"><h1 class="h0">Architects, engineers and builders in one room</h1><p>A privately held design and build firm, run by the people who own it.</p></header>
<div class="wrap duo">{img('', 'people-zyeta-bangalore', 'The Zyeta team laughing together under a neon sign', '55vw', False)}{img('', 'people-zyeta-employees-bangalore', 'Three colleagues talking in the Bengaluru studio', '45vw', False)}</div>
<section class="wrap ask"><h2 class="h1">How it works here</h2><dl class="dl">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d.replace(" Zyeta was the first firm of its kind in India to use them.", ""))}</dd></div>' for t, d in ATTRS)}</dl></section>
<section class="wrap ppl"><h2 class="h1">Who you would deal with</h2><ul>{''.join(f'<li><b>{e(n)}</b><span>{e(t)}</span></li>' for n, t in PEOPLE)}</ul></section>
<section class="wrap ppl"><h2 class="h1">Twelve cities</h2><ul>{''.join(f'<li data-tz="{tz}"><b>{e(c)}</b><span>{e(cn)} <span data-t></span></span></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>''', 'studio.html')


def insights():
    cats = ['All', 'Case study', 'Report', 'Blog']
    page('insights.html', 'Insights | Zyeta concept', 'Writing and research on workplaces from Zyeta.', f'''<header class="top wrap"><h1 class="h0">Reading</h1><p>Case studies, reports and articles. Each opens on zyeta.com.</p></header><section class="wrap ins"><div class="tabs" role="group" aria-label="Filter by type">{''.join(f'<button type="button" aria-pressed="{"true" if c == "All" else "false"}" data-filter="{c}">{c}</button>' for c in cats)}</div><p class="vh" role="status"></p>
<ul>{''.join(f'<li data-cat="{c}"><a href="{u}" target="_blank" rel="noopener"><span>{e(c)}, {e(d)}</span><b>{e(t)}</b>{img("", im, "", "(min-width:900px) 24vw, 40vw")}</a></li>' for c, d, t, im, u in INSIGHTS)}</ul></section>''', 'insights.html')


def careers():
    page('careers.html', 'Careers | Zyeta concept', 'Work at Zyeta: designers, architects, engineers and technologists.', f'''<header class="top wrap"><h1 class="h0">Draw it, then go and stand in it</h1><p>Designers, architects, engineers and technologists, from concept through completion.</p></header>
<div class="wrap duo">{img('', 'people-zyeta-employes', 'The Zyeta team on an outing', '55vw', False)}{img('', 'people-zyeta-bangalore', 'The Zyeta team laughing together under a neon sign', '45vw', False)}</div>
<section class="wrap ask"><h2 class="h1">What it is like</h2><dl class="dl">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for t, d in CAREERS)}</dl></section>
<section class="wrap jobs"><h2 class="h1">Open roles are on LinkedIn</h2><p>Send your CV with the role and the city you want.</p><a class="btn" href="https://www.linkedin.com/company/9431681/jobs/" target="_blank" rel="noopener">See open roles</a></section>''', 'careers.html', ask=False)


def contact():
    f = lambda i, l, a='', err='': f'<div class="fd"><label for="f-{i}">{l}</label><input id="f-{i}" name="{i}" {a}{f" aria-describedby=f-{i}-e" if err else ""}>{f"<p id=f-{i}-e hidden>{err}</p>" if err else ""}</div>'
    s = lambda i, l, o: f'<div class="fd"><label for="f-{i}">{l}</label><select id="f-{i}" name="{i}">{"".join(f"<option>{e(x)}</option>" for x in o)}</select></div>'
    page('contact.html', 'Start a brief | Zyeta concept', 'Send Zyeta your headcount, floor area and date.', f'''<header class="top wrap"><h1 class="h0">Draw us your floor</h1><p>A Client Success Officer replies to every enquiry within one working day. Or call <a href="tel:+916364599441">+91 63645 99441</a>.</p></header>
<section class="set set--c"><div class="wrap">{plan(False)}</div></section>
<section class="wrap brief"><h2 class="h1">Then tell us who you are</h2><form class="fm" novalidate>{f('name', 'Full name', 'autocomplete="name" required', 'Enter your name so we know who to reply to.')}{f('email', 'Work email', 'type="email" autocomplete="email" required', 'Enter an email address like name@company.com.')}{f('company', 'Company', 'autocomplete="organization"')}{s('city', 'City', [o[0] for o in OFFICES] + ['Another city'])}{f('date', 'When you need to move in', 'placeholder="June next year"')}{s('service', 'What you need', ['Not sure yet'] + [x['name'] for x in SERVICES])}<div class="fm__e"><button class="btn" type="submit">Send the brief</button><p class="fm__m" role="status" tabindex="-1"></p></div></form></section>
<section class="wrap ask"><h2 class="h1">What people ask</h2><div>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in FAQS)}</div></section>
<section class="wrap ppl"><h2 class="h1">Studios</h2><ul>{''.join(f'<li><b>{e(c)}</b><span>{e(a)}</span><a href="tel:{ph.replace(" ", "")}">{e(ph)}</a></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>''', 'contact.html', ask=False)


if __name__ == '__main__':
    home(); work(); services(); studio(); insights(); careers(); contact()
    for i, f in enumerate(FLOORS): project(i, f)
    for s in SERVICES: service(s)
    print('built', page.n, 'pages')
