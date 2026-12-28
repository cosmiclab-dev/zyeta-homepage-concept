#!/usr/bin/env python3
"""Builds version 4 ("Worth the commute"). Run from the repo root: python3 v4/build/build.py   (needs Pillow)
The 3D bundle is built separately: see v4/README.md"""
import html, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE); REPO = os.path.dirname(OUT)
sys.dont_write_bytecode = True; sys.path[:0] = [HERE, os.path.join(REPO, 'build'), os.path.join(REPO, 'v3/build')]
from content import *; from content3 import FLOORS, ASK, VOICES
from content4 import *
from PIL import Image
V = '1'; e = html.escape; KEY = {f['key']: f for f in FLOORS}; BY = {f['slug']: f for f in FLOORS}; ORDER = ['linkedin', 'seven1', 'seven2', 'iff', 'tdcx']; ROUTE = [KEY[k] for k in ORDER]
NAV = [('Work', 'work.html'), ('Services', 'services.html'), ('Studio', 'studio.html'), ('Insights', 'insights.html'), ('Careers', 'careers.html')]
SIMG = {'design-and-build': 'portfolio-5', 'design-consultancy': '7elevenphase2-5'}
SHORT = ['Strategy', 'Design', 'MEP', 'Build', 'Furniture', 'Testing', 'Handover']


def img(p, name, alt='', sizes='100vw', lazy=True, extra=''):
    m = p + '../media/'; w, h = Image.open(os.path.join(REPO, 'media/img', name + '.webp')).size
    ss = f' srcset="{m}thumb/{name}.webp 480w, {m}img/{name}.webp {w}w" sizes="{sizes}"' if w > 900 and os.path.exists(os.path.join(REPO, 'media/thumb', name + '.webp')) else ''
    return f'<img src="{m}img/{name}.webp"{ss} width="{w}" height="{h}" alt="{e(alt)}" loading="{"lazy" if lazy else "eager"}" decoding="async"{extra}>'


def still(p, k, alt='', lazy=True, cls='', prio=False):
    return f'<picture class="{cls}"><source media="(max-aspect-ratio: 86/100)" srcset="{p}img/{k}-tall.webp" width="900" height="1200"><img src="{p}img/{k}.webp" width="1600" height="900" alt="{e(alt)}" loading="{"lazy" if lazy else "eager"}" decoding="async"{" fetchpriority=high" if prio else ""}></picture>'


def nav(p, cur=''):
    c = lambda h: ' aria-current="page"' if h == cur else ''
    st = ''.join(f'<li><a href="{p}index.html#stop-{s["id"]}"><b>{e(s["place"].split(", 8")[0] if s["id"] != "home" else "Start")}</b><span>{s["time"]}</span></a></li>' for s in STOPS)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="nav"><div class="nav__a"><a class="nav__z" href="{p}index.html" aria-label="Zyeta, home">Zyeta</a><p class="nav__n" role="note">Design concept, not the official Zyeta website</p></div>
<div class="nav__r"><a class="btn nav__c" href="{p}contact.html"{c('contact.html')}>Start a brief</a><button class="nav__m" type="button" aria-expanded="false" aria-controls="menu">Menu</button></div></header>
<div class="menu" id="menu" hidden><div class="menu__b"><nav aria-label="Pages"><ul class="menu__p">{''.join(f'<li><a href="{p}{h}"{c(h)}>{t}</a></li>' for t, h in NAV + [('Start a brief', 'contact.html')])}</ul></nav><nav aria-label="Stops on the ride"><p>The ride</p><ul class="menu__s">{st}</ul></nav></div></div>'''


def foot(p, ask=True):
    ul = lambda xs, x=False: '<ul>' + ''.join(f'<li><a href="{h}"{" target=_blank rel=noopener" if x else ""}>{e(t)}</a></li>' for t, h in xs) + '</ul>'
    a = f'<a class="foot__a" href="{p}contact.html">Where are your people coming from?<span class="btn">Start a brief</span></a>' if ask else ''
    return f'''<footer class="foot"><div class="wrap">{a}<div class="foot__g"><div><h2>Bengaluru studio</h2><p>138, Field Marshal Cariappa Rd<br>Shanthala Nagar, Ashok Nagar<br>Bengaluru, Karnataka 560025</p><p><a href="tel:+916364599441">+91 63645 99441</a></p></div>
<div><h2>Site</h2>{ul([(t, p + h) for t, h in NAV + [('Contact', 'contact.html')]])}</div><div><h2>Follow</h2>{ul([('LinkedIn', 'https://www.linkedin.com/company/9431681/'), ('Instagram', 'https://www.instagram.com/zyeta_official/'), ('YouTube', 'https://www.youtube.com/channel/UCQvUrmPI_JJtdvjoc7bY1pQ')], True)}</div>
<div><h2>Official site</h2>{ul([('zyeta.com', 'https://www.zyeta.com/'), ('Privacy policy', 'https://www.zyeta.com/privacy-policy/')], True)}</div></div>
<p class="foot__s">Design concept, 2026. The city is a model. Each open building is a toy version of a real Zyeta project, and the photographs on the project pages show the real one.</p></div></footer>'''


def page(path, title, desc, body, cur='', ask=True, js=('site',), cls='', head=''):
    p = '../' * path.count('/')
    t = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#0B6B43">
<link rel="preload" as="font" href="{p}fonts/baloo-2.woff2" type="font/woff2" crossorigin><link rel="preload" as="font" href="{p}fonts/anek-latin.woff2" type="font/woff2" crossorigin>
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


def top(p, pic, h, t, cls=''): return f'<header class="top {cls}">{still(p, pic, lazy=False, cls="top__i", prio=True)}<div class="wrap"><div class="board"><h1 class="h1">{e(h)}</h1><p>{t}</p></div></div></header>'


def rates(p, only=None):
    """Services as the rate card painted inside every auto."""
    r = ''
    for s in SERVICES:
        if only and s['slug'] != only: continue
        d = ''.join(f'<i class="{"on" if i in s["stages"] else ""}"></i>' for i in range(7)); tg = ('a', f' href="{p}services/{s["slug"]}.html"') if not only else ('div', '')
        r += f'<li><{tg[0]}{tg[1]}><span class="rate__n">{e(s["name"])}</span><span class="rate__l">{e(s["line"])}</span><span class="rate__d" aria-hidden="true">{d}</span><span class="vh">Covers: {e(", ".join(STAGES[i] for i in s["stages"]))}.</span></{tg[0]}></li>'
    return f'<div class="rate"><div class="rate__h" aria-hidden="true"><span>Service</span><span></span><span class="rate__d">{"".join(f"<b>{x}</b>" for x in SHORT)}</span></div><ul>{r}</ul></div>'


def plan(btn=True):
    return f'''<div class="plan" data-plan><div class="plan__s"><svg viewBox="0 0 1000 620" role="img" aria-label="A chalk plan that redraws as you change the numbers"></svg></div>
<div class="plan__f"><label>People<input type="number" name="people" inputmode="numeric" min="1" max="3000" value="180"></label><label>Square feet<input type="number" name="area" inputmode="numeric" min="500" max="400000" step="500" value="24000"></label>
<p class="plan__o" role="status"></p>{'<a class="btn" href="contact.html">Send this with a brief</a>' if btn else ''}</div></div>'''


def faqs(ix): return ''.join(f'<details><summary>{e(FAQS[i][0])}</summary><p>{e(FAQS[i][1])}</p></details>' for i in ix)


def home():
    li = ''
    for i, s in enumerate(STOPS):
        f = KEY.get(s.get('f')); col = f' style="--bg:{f["bg"]};--fg:{f["fg"]}"' if f else ''
        if i == 0: t = '<h1 class="h0">Worth the commute</h1><p>Nobody crosses a city for a desk. They cross it for a place. Zyeta designs and builds offices people choose to travel to.</p>'
        elif f: t = f'<h2 class="h1">{e(f["idea"])}</h2><p class="who">{e(f["client"])}, {e(f["city"])}</p><p>{e(LINES[s["f"]])}</p><a class="btn" data-off href="work/{f["slug"]}.html">Get off here<span class="vh">: see {e(f["name"])}</span></a>'
        else: t = f'<h2 class="h1">{e(s["h"])}</h2><p>{e(s["p"])}</p>' + ('<a class="btn" href="contact.html">Start a brief</a>' if s['id'] == 'plot' else '')
        li += f'<li class="stop stop--{s["id"]}" id="stop-{s["id"]}" data-place="{e(s["place"].split(", 8")[0])}"><div class="stop__in">{still("", s["id"], "", lazy=i > 0, cls="stop__i", prio=i == 0)}<div class="kerb{" kerb--c" if f else ""}"{col}>{t}</div></div></li>'
    qs = ''.join(f'<figure><blockquote>{e(q)}</blockquote><figcaption>{e(n)}, {e(c)}</figcaption></figure>' for c, n, q in VOICES)
    ins = ''.join(f'<li><a href="{u}" target="_blank" rel="noopener"><b>{e(t)}</b><span>{e(d)}</span></a></li>' for c, d, t, im, u in (INSIGHTS[2], INSIGHTS[3], INSIGHTS[5]))
    body = f'''<div class="ride" id="ride"><div class="ui"><div class="meter" aria-hidden="true"><span class="meter__t">8:40</span><span class="meter__p">Scroll to ride</span></div><div class="ui__r"><p class="dr__h" role="status"></p><button class="ui__d" type="button" aria-pressed="false">Drive<span> it yourself</span></button><button class="ui__h" type="button">Honk</button></div><div class="dr"><button class="dr__br" type="button">Brake</button><button class="dr__go" type="button">Go</button></div></div><div class="stage"><canvas id="gl" aria-hidden="true"></canvas></div>
<ol class="stops">{li}</ol></div>
<section class="sec plot" aria-labelledby="pl-h"><div class="wrap"><div class="hd"><h2 class="h1" id="pl-h">Chalk it on the plot</h2><p>Two numbers are enough to start a plan. This is a sketch to scale, not a quote.</p></div>{plan()}</div></section>
<section class="sec wrap" aria-labelledby="ra-h"><div class="hd"><h2 class="h1" id="ra-h">The rate card, without the haggling</h2><p>Six services. The lamps show which stages of a project each one covers.</p></div>{rates('')}</section>
<section class="sec said" aria-labelledby="sa-h"><div class="wrap"><h2 class="h1" id="sa-h">What clients say</h2><div class="said__g">{qs}</div></div></section>
<section class="sec wrap two" aria-labelledby="fa-h"><h2 class="h1" id="fa-h">What people ask on the way</h2><div>{faqs(ASK)}</div></section>
<section class="sec wrap two read" aria-labelledby="re-h"><h2 class="h1" id="re-h">Something to read at the lights</h2><ul>{ins}</ul></section>
<dialog id="sheet" class="sheet" aria-labelledby="sheet-t"><button class="sheet__x sheet__c" type="button">Back on the road</button><div class="sheet__b"></div></dialog>'''
    page('index.html', 'Zyeta concept: worth the commute', 'Ride an auto-rickshaw through a toy India and get off at five real workplaces designed by Zyeta.', body, js=('home',), cls='home', head="<script>if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion3')</script>")


def work():
    rows = ''.join(f'''<li style="--bg:{f['bg']};--fg:{f['fg']}"><a href="work/{f['slug']}.html">{img('', f['hero'], '', '(min-width:900px) 60vw, 100vw', i > 0, f' style="object-position:{f["pos"]}"')}<div><h2 class="h2">{e(f['idea'])}</h2><p>{e(f['name'])}, {e(f['city'])}</p></div></a></li>''' for i, f in enumerate(ROUTE))
    page('work.html', 'Work | Zyeta concept', 'Five workplaces by Zyeta in Bengaluru and Hyderabad.', top('', 'linkedin', 'Five stops, two cities', 'Every one is a real office. Prefer to arrive properly? <a href="index.html">Take the ride</a>.') + f'<ul class="wk wrap">{rows}</ul>', 'work.html')


def project(i, f):
    n = ROUTE[(i + 1) % 5]; p = '../'; k = next(s['id'] for s in STOPS if s.get('f') == f['key'])
    g = ''.join(f'<figure class="g-{k2}">{img(p, im, alt, "100vw" if k2 == "full" else "60vw")}</figure>' for im, k2, alt in f['gal'])
    body = f'''<div class="pj" style="--bg:{f['bg']};--fg:{f['fg']}"><header class="pj__t"><h1 class="h0">{e(f['idea'])}</h1><p>{e(f['line'])}</p></header>
<figure class="pj__h">{img(p, f['hero'], f['name'] + ' in ' + f['city'], '100vw', False, f' style="object-position:{f["pos"]}"')}</figure>
<div class="pj__m"><dl>{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in f['facts'])}</dl><div><h2 class="h3">Look out for</h2><ul>{''.join(f'<li>{e(x)}</li>' for x in f['look'])}</ul></div></div><div class="gal">{g}</div></div>
<a class="nx" href="{n['slug']}.html" style="--bg:{n['bg']};--fg:{n['fg']}"><span class="nx__t"><span>Next stop: {e(n['name'])}, {e(n['city'])}</span><span class="h1">{e(n['idea'])}</span></span>{still(p, next(s['id'] for s in STOPS if s.get('f') == n['key']), cls='nx__i')}</a>'''
    page(f'work/{f["slug"]}.html', f'{f["name"]}, {f["city"]} | Zyeta concept', f['line'], body, 'work.html', cls='on-pj')


def services(): page('services.html', 'Services | Zyeta concept', 'Six services set against the seven stages of a project.', top('', 'mustang', 'The rate card', 'Every project goes through seven stages. Each service covers some of them, and one covers them all.') + f'<section class="sec wrap">{rates("")}</section>', 'services.html')


def service(s):
    p = '../'; f = BY[s['related']]; st = '<p class="note">Standard turnaround is 45 days under ideal conditions. Scope and complexity change that, and the first conversation is about what would change yours.</p>' if s['slug'] == 'design-and-build' else ''
    o = ''.join(f'<li><a href="{x["slug"]}.html">{e(x["name"])}</a></li>' for x in SERVICES if x is not s); im = SIMG.get(s['slug'], s['img'])
    page(f'services/{s["slug"]}.html', f'{s["name"]} | Zyeta concept', s['intro'], f'''<header class="plain wrap"><h1 class="h0">{e(s['name'])}</h1><p>{e(s['line'])}.</p></header><section class="wrap">{rates(p, s['slug'])}</section>
<section class="sec wrap two"><p class="lead">{e(s['intro'])}</p><div><h2 class="h3">What is included</h2><ul class="tick">{''.join(f'<li>{e(x)}</li>' for x in s['inc'])}</ul>{st}</div></section>
<div class="wrap wide">{img(p, im, '' if s['slug'] in SIMG else s['alt'])}</div>
<section class="sec wrap two"><div><h2 class="h1">See it at a stop</h2><p><a href="../work/{f['slug']}.html">{e(f['idea'])}</a></p></div><div><h2 class="h3">Other services</h2><ul class="tick">{o}</ul></div></section>''', 'services.html')


def studio():
    page('studio.html', 'Studio | Zyeta concept', 'The people behind the offices, how they work and where.', top('', 'home', 'Architects, engineers and builders in one room', 'A privately held design and build firm, run by the people who own it.') + f'''
<div class="wrap duo">{img('', 'people-zyeta-bangalore', 'The Zyeta team laughing together under a neon sign', '55vw')}{img('', 'people-zyeta-employees-bangalore', 'Three colleagues talking in the Bengaluru studio', '45vw')}</div>
<section class="sec wrap two"><h2 class="h1">How it works here</h2><dl class="dl">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d.replace(" Zyeta was the first firm of its kind in India to use them.", ""))}</dd></div>' for t, d in ATTRS)}</dl></section>
<section class="sec wrap ppl"><h2 class="h1">Who you would deal with</h2><ul>{''.join(f'<li><b>{e(n)}</b><span>{e(t)}</span></li>' for n, t in PEOPLE)}</ul></section>
<section class="sec wrap ppl"><h2 class="h1">Twelve cities</h2><ul>{''.join(f'<li data-tz="{tz}"><b>{e(c)}</b><span>{e(cn)} <span data-t></span></span></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>''', 'studio.html')


def insights():
    cats = ['All', 'Case study', 'Report', 'Blog']
    page('insights.html', 'Insights | Zyeta concept', 'Writing and research on workplaces from Zyeta.', top('', 'highway', 'Reading for a long road', 'Case studies, reports and articles. Each opens on zyeta.com.') + f'''<section class="sec wrap ins"><div class="chips" role="group" aria-label="Filter by type">{''.join(f'<button type="button" aria-pressed="{"true" if c == "All" else "false"}" data-filter="{c}">{c}</button>' for c in cats)}</div><p class="vh" role="status"></p>
<ul>{''.join(f'<li data-cat="{c}"><a href="{u}" target="_blank" rel="noopener">{img("", im, "", "(min-width:900px) 24vw, 40vw")}<b>{e(t)}</b><span>{e(c)}, {e(d)}</span></a></li>' for c, d, t, im, u in INSIGHTS)}</ul></section>''', 'insights.html')


def careers():
    page('careers.html', 'Careers | Zyeta concept', 'Work at Zyeta: designers, architects, engineers and technologists.', top('', 'slide', 'Your commute should be worth it too', 'Designers, architects, engineers and technologists, from concept through completion.') + f'''
<section class="sec wrap two"><h2 class="h1">What it is like</h2><dl class="dl">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for t, d in CAREERS)}</dl></section>
<div class="wrap duo">{img('', 'people-zyeta-employes', 'The Zyeta team on an outing', '55vw')}{img('', 'people-zyeta-bangalore', 'The Zyeta team laughing together under a neon sign', '45vw')}</div>
<section class="sec wrap two"><h2 class="h1">Open roles are on LinkedIn</h2><div><p class="lead">Send your CV with the role and the city you want.</p><a class="btn" href="https://www.linkedin.com/company/9431681/jobs/" target="_blank" rel="noopener">See open roles</a></div></section>''', 'careers.html', ask=False)


def contact():
    f = lambda i, l, a='', err='': f'<div class="fd"><label for="f-{i}">{l}</label><input id="f-{i}" name="{i}" {a}{f" aria-describedby=f-{i}-e" if err else ""}>{f"<p id=f-{i}-e hidden>{err}</p>" if err else ""}</div>'
    s = lambda i, l, o: f'<div class="fd"><label for="f-{i}">{l}</label><select id="f-{i}" name="{i}">{"".join(f"<option>{e(x)}</option>" for x in o)}</select></div>'
    page('contact.html', 'Start a brief | Zyeta concept', 'Send Zyeta your headcount, floor area and date.', top('', 'plot', 'This one is yours', 'A Client Success Officer replies to every enquiry within one working day. Or call <a href="tel:+916364599441">+91 63645 99441</a>.') + f'''
<section class="sec plot"><div class="wrap"><div class="hd"><h2 class="h1">Chalk it on the plot</h2><p>Two numbers are enough to start a plan. This is a sketch to scale, not a quote.</p></div>{plan(False)}</div></section>
<section class="sec wrap two"><h2 class="h1">Then tell us who you are</h2><form class="fm" novalidate>{f('name', 'Full name', 'autocomplete="name" required', 'Enter your name so we know who to reply to.')}{f('email', 'Work email', 'type="email" autocomplete="email" required', 'Enter an email address like name@company.com.')}{f('company', 'Company', 'autocomplete="organization"')}{s('city', 'City', [o[0] for o in OFFICES] + ['Another city'])}{f('date', 'When you need to move in', 'placeholder="June next year"')}{s('service', 'What you need', ['Not sure yet'] + [x['name'] for x in SERVICES])}<div class="fm__e"><button class="btn" type="submit">Send the brief</button><p class="fm__m" role="status" tabindex="-1"></p></div></form></section>
<section class="sec wrap two"><h2 class="h1">What people ask</h2><div>{faqs(range(len(FAQS)))}</div></section>
<section class="sec wrap ppl"><h2 class="h1">Studios</h2><ul>{''.join(f'<li><b>{e(c)}</b><span>{e(a)}</span><a href="tel:{ph.replace(" ", "")}">{e(ph)}</a></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>''', 'contact.html', ask=False)


if __name__ == '__main__':
    home(); work(); services(); studio(); insights(); careers(); contact()
    for i, f in enumerate(ROUTE): project(i, f)
    for s in SERVICES: service(s)
    print('built', page.n, 'pages')
