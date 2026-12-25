#!/usr/bin/env python3
"""Builds version 2 of the Zyeta concept ("Blue hour"). All words come from ../../build/content.py,
which both versions share. Run from the repo root:  python3 v2/build/build.py"""
import html, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE); REPO = os.path.dirname(OUT)
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(REPO, 'build'))
from content import *

V = '2'
e = html.escape
PROJ = {p['slug']: p for p in PROJECTS}
NAV = [('Work', 'work.html'), ('Services', 'services.html'), ('Studio', 'studio.html'), ('Insights', 'insights.html'), ('Careers', 'careers.html'), ('Contact', 'contact.html')]
CLIENTS = ['LinkedIn', '7-Eleven', 'IFF', 'TDCX', 'MediaTek', 'SMC Squared', 'Druva', 'Harbinger Group']
AWARDS = [('Asia Pacific Property Awards', 'Winner', '2025 to 2026'), ('Giants of Design', 'Top 10 International', '2026'), ('Muse Design Awards', 'Gold Winner', '2026'), ('Asian Design Awards', 'Winner', '2026')]
VOICES = [('Patricia Connolly', 'SMC Squared', "Zyeta's reputation for innovation and client-centric approach made them ideal choice for us.", 'portfolio-5', 'A curved coral sofa in a Zyeta reception'),
          ("Dominic D'cruz", 'Druva', 'I would like to commend Zyeta team for their exceptional design and work in executing the project according to the timeline', 'careers-5', 'A long shared table under ring lights'),
          ('Adiraj Gadgil', 'Harbinger Group', 'I am really grateful to have partnered with Zyeta and would like to share this experience with my industry peers as well.', 'wellconsultation-1', 'Work benches beside a full-height window')]
STAGE_TEXT = ['Headcount, ways of working and growth, set out on the plate before a wall goes up.', 'Rooms, routes and neighbourhoods drawn to the brief.', 'Air, power and data planned into the ceiling void, not added later.', 'Ceiling, lighting and finishes built by the same team that drew them.', 'Settings chosen for how each team actually works.', 'Every system tested and signed off before people arrive.', 'One Client Success Officer, from kickoff to the keys.']
SVC_IMG = {'design-and-build': 'portfolio-5', 'design-consultancy': '7elevenphase2-5'}  # sharper photographs than the 1060px originals
LEVELS = [('6', 'Work', 'work'), ('5', 'How we build', 'build'), ('4', 'Services', 'services'), ('3', 'Track record', 'record'), ('2', 'Clients', 'clients'), ('1', 'Research', 'research'), ('G', 'Contact', 'contact')]


def img(m, name, alt='', lazy=True, cls='', sizes='100vw', extra=''):
    from PIL import Image
    w, h = Image.open(os.path.join(REPO, 'media/img', name + '.webp')).size
    ss = f' srcset="{m}thumb/{name}.webp 480w, {m}img/{name}.webp {w}w" sizes="{sizes}"' if w > 900 and os.path.exists(os.path.join(REPO, 'media/thumb', name + '.webp')) else ''
    return f'<img src="{m}img/{name}.webp"{ss} width="{w}" height="{h}" alt="{e(alt)}"{f" class={chr(34)}{cls}{chr(34)}" if cls else ""}{" loading=lazy" if lazy else " fetchpriority=high"} decoding="async"{extra}>'


def slab(level='', name='', tone='light'):
    """A cut through the floor between two levels: concrete, then the ceiling void with its ducts, pipes, tray and hangers."""
    uid = 's' + (level or name or 'x').lower().replace(' ', '')
    mark = f'<p class="slab__lv"><svg viewBox="0 0 20 18" aria-hidden="true"><path d="M1 1h18L10 16z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>{"Ground level" if level == "G" else "Level " + level}</p>' if level else ''
    return f'''<div class="slab slab--{tone}">{mark}<svg class="slab__d" aria-hidden="true" width="100%" height="150">
<defs><pattern id="{uid}h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V9" stroke="currentColor" stroke-width="1.1" opacity=".55"/></pattern>
<pattern id="{uid}v" width="980" height="150" patternUnits="userSpaceOnUse"><g fill="none" stroke="currentColor" stroke-width="1.2">
<path d="M150 30V58M270 30V58M150 58h120v44H150zM150 58l120 44M270 58L150 102"/>
<circle cx="372" cy="78" r="23"/><path d="M356 62l32 32M388 62l-32 32M372 30v25"/>
<path d="M470 30v62h84V30M470 80h84"/><path d="M480 76h10v-7h-10zM494 76h12v-10h-12zM510 76h8v-6h-8zM522 76h13v-9h-13z" fill="currentColor" stroke="none"/>
<path d="M640 30v28M640 58m-9 9a9 9 0 1 0 18 0a9 9 0 1 0-18 0M668 30v28M668 58m-9 9a9 9 0 1 0 18 0a9 9 0 1 0-18 0M640 76v40M634 118h12"/>
<path d="M745 30v36M905 30v36M745 66h160v30H745zM745 66l160 30M905 66L745 96"/><path d="M50 30v88M960 30v88" stroke-dasharray="3 4"/></g>
<g class="slab__lights"><rect x="40" y="119" width="86" height="6"/><rect x="560" y="119" width="60" height="6"/><rect x="780" y="119" width="86" height="6"/></g></pattern></defs>
<rect width="100%" height="30" fill="url(#{uid}h)"/><path d="M0 .8H6000M0 30H6000" stroke="currentColor" stroke-width="1.6"/><rect width="100%" height="150" fill="url(#{uid}v)"/><path d="M0 126H6000" stroke="currentColor" stroke-width="2.4"/></svg></div>'''


def head(p, title, desc, extra=''):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="{e(desc)}">
<meta name="theme-color" content="#14203A">
<link rel="preload" as="font" href="{p}fonts/archivo.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}css/site.css?v={V}">
{extra}<script>if(!matchMedia('(prefers-reduced-motion: reduce), (max-height: 480px)').matches)document.documentElement.classList.add('motion')</script>
</head>'''


def nav(p, current=''):
    cur = lambda h: ' aria-current="page"' if h == current else ''
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="nav">
  <a class="nav__mark" href="{p}index.html" aria-label="Zyeta, home">ZYETA</a>
  <p class="nav__note" role="note">Design concept. Not the official Zyeta website.</p>
  <nav class="nav__links" aria-label="Main">{''.join(f'<a href="{p}{h}"{cur(h)}>{t}</a>' for t, h in NAV[:-1])}</nav>
  <a class="btn nav__cta" href="{p}contact.html">Send a brief</a>
  <button class="nav__menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
</header>
<div class="menu" id="menu" hidden><nav aria-label="Menu">{''.join(f'<a href="{p}{h}"{cur(h)}>{t}</a>' for t, h in [('Home', 'index.html')] + NAV)}</nav></div>'''


def footer(p, ask=True):
    q = f'<div class="foot__ask"><p class="h1">Send the floor, the headcount and the date.</p><a class="btn btn--big" href="{p}contact.html">Send a brief</a></div>' if ask else ''
    li = lambda xs, ext=False: '<ul>' + ''.join(f'<li><a href="{h}"{" target=_blank rel=noopener" if ext else ""}>{e(t)}</a></li>' for t, h in xs) + '</ul>'
    return f'''<footer class="foot">
  {q}
  <div class="foot__grid">
    <div><h2>Studio</h2><p>138, Field Marshal Cariappa Rd<br>Shanthala Nagar, Ashok Nagar<br>Bengaluru, Karnataka 560025</p><p><a href="tel:+916364599441">+91 63645 99441</a></p></div>
    <div><h2>Services</h2>{li([(s['name'], f"{p}services/{s['slug']}.html") for s in SERVICES])}</div>
    <div><h2>Explore</h2>{li([(t, p + h) for t, h in NAV])}</div>
    <div><h2>Follow</h2>{li([('LinkedIn', 'https://www.linkedin.com/company/9431681/'), ('Instagram', 'https://www.instagram.com/zyeta_official/'), ('YouTube', 'https://www.youtube.com/channel/UCQvUrmPI_JJtdvjoc7bY1pQ'), ('Medium', 'https://zyeta.medium.com/')], True)}</div>
    <div><h2>Official site</h2>{li([('zyeta.com', 'https://www.zyeta.com/'), ('Privacy policy', 'https://www.zyeta.com/privacy-policy/'), ('Terms', 'https://www.zyeta.com/terms-and-conditions/')], True)}</div>
  </div>
  <div class="foot__base"><p>Design concept for Zyeta, 2026</p><p><a href="{p}../index.html">See version 1</a></p><a href="#top">Back to the roof</a></div>
</footer>'''


def page(path, title, desc, body, current='', ask=True, scripts=('site',), extra='', cls='inner'):
    p = '../' * path.count('/')
    out = head(p, title, desc, extra) + f'''
<body class="{cls}" id="top">
{nav(p, current)}
<main id="main">
{body}
</main>
{footer(p, ask)}
<script src="{p}../vendor/lenis.min.js" defer></script>
{''.join(f'<script type="module" src="{p}js/{s}.js?v={V}"></script>' for s in scripts)}
</body>
</html>
'''
    full = os.path.join(OUT, path); os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w').write(out); page.n += 1
page.n = 0


def title(h1, sub='', crumb=''):
    return f'<header class="top wrap">{f"<p class=top__crumb>{crumb}</p>" if crumb else ""}<h1 class="h1">{h1}</h1>{f"<p class=top__sub>{sub}</p>" if sub else ""}</header>'


def stages(on):
    return f'<ol class="stages">{"".join(f"<li class={chr(34)}{chr(105)+chr(115)+chr(45)+chr(111)+chr(110) if i in on else str()}{chr(34)}><i aria-hidden=true></i><span>{e(s)}</span></li>" for i, s in enumerate(STAGES))}</ol>'


def svc_rows(p, m, items):
    return '<ul class="rows">' + ''.join(f'''<li><a href="{p}services/{s['slug']}.html"><span class="rows__n">{e(s['name'])}</span><span class="rows__l">{e(s['line'])}</span><span class="rows__i">{img(m, SVC_IMG.get(s['slug'], s['img']), '', sizes='(min-width:900px) 34vw, 40vw')}</span></a></li>''' for s in items) + '</ul>'


# ---------------- home ----------------
def home():
    m = '../media/'
    panels = ''
    for i, pr in enumerate(PROJECTS):
        n = pr['img']
        panels += f'''<li class="room{' room--first' if i == 0 else ''}"><div class="room__a">{img(m, n + '-' + ('1' if n != '7elevenphase2' else '3'), f"{pr['client']}, {pr['city']}", sizes='max(100vw, 150vh)')}</div>
<div class="room__b"><div class="room__t"><h3 class="h2">{e(pr['short'] + (' phase 2' if 'phase-2' in pr['slug'] else ''))}</h3><p class="room__name">{e(pr['name'])}</p><p>{e(pr['city'].split(',')[0])}, {pr['year']}. {e(pr['floor'])}.</p><a class="link" href="work/{pr['slug']}.html">See the {e(pr['short'])}{' phase 2' if 'phase-2' in pr['slug'] else ''} floor</a></div>
<div class="room__c">{img(m, n + '-' + {'linkedinbengaluruworkplacedesign': '5', 'iffhyderabad': '3', '7elevenphase2': '5', '7elevenbengaluru': '2'}.get(n, '3'), '', sizes='40vw')}</div></div></li>'''
    steps = ''.join(f'<li><button type="button"><span class="bs__n">{i + 1}</span><span class="bs__h">{e(s)}</span></button><p>{e(STAGE_TEXT[i])}</p></li>' for i, s in enumerate(STAGES))
    lift = ''.join(f'<li><a href="#{i}" data-level="{l}"><span class="lift__n">{l}</span><span class="lift__t">{e(t)}</span></a></li>' for l, t, i in LEVELS)
    quotes = ''.join(f'<figure class="q{" is-on" if i == 0 else ""}" id="q{i}" role="tabpanel" aria-labelledby="qt{i}"{"" if i == 0 else " hidden"}>{img(m, im, alt, sizes="(min-width:900px) 42vw, 100vw")}<div><blockquote>{e(t)}</blockquote><figcaption>{e(n)}, {e(c)}</figcaption></div></figure>' for i, (n, c, t, im, alt) in enumerate(VOICES))
    tabs = ''.join(f'<button type="button" role="tab" id="qt{i}" aria-controls="q{i}" aria-selected="{"true" if i == 0 else "false"}"{"" if i == 0 else " tabindex=-1"}>{e(c)}</button>' for i, (n, c, *_r) in enumerate(VOICES))
    pick = [INSIGHTS[2], INSIGHTS[3], INSIGHTS[5]]
    res = ''.join(f'<li><a href="{u}" target="_blank" rel="noopener">{img(m, im, "", sizes="(min-width:900px) 56vw, 100vw")}<h3>{e(t)}</h3><p>{e(d)}</p></a></li>' for c, d, t, im, u in pick)
    facts = ''.join(f'<li><b>{e(pre + n + suf)}</b><span>{e(l)}</span></li>' for n, suf, pre, l in NUMBERS)
    body = f'''<section class="stage" id="work" data-level="6" aria-label="The building and its rooms">
  <div class="stage__pin">
    <div class="hero">
      <div class="hero__sky" aria-hidden="true"></div>
      <img class="hero__still" src="img/building.webp" width="1800" height="1125" alt="" fetchpriority="high">
      <canvas class="hero__gl" aria-hidden="true"></canvas>
      <div class="hero__t wrap"><h1 class="h0">Workplaces designed and built by one team</h1>
      <p class="hero__s">Every window below is a floor Zyeta has handed over. Scroll to step inside.</p></div>
      <p class="hero__cap" aria-hidden="true"></p>
    </div>
    <h2 class="vh">Work</h2>
    <ol class="track">{panels}<li class="room room--end"><div class="room__t"><p class="h2">186+ workplace projects, five countries</p><a class="btn btn--big" href="work.html">See all work</a></div></li></ol>
  </div>
</section>
{slab('5')}
<section class="build" id="build" data-level="5" aria-labelledby="build-h">
  <div class="build__pin wrap">
    <div class="build__side"><h2 class="h2" id="build-h">How a floor gets built</h2><ol class="bs">{steps}</ol></div>
    <canvas class="build__gl" role="img" aria-label="A white card model of an office floor. It gains walls, services, ceilings, furniture, light and people, stage by stage."></canvas>
  </div>
</section>
{slab('4')}
<section class="svc" id="services" data-level="4" aria-labelledby="svc-h">
  <div class="wrap"><h2 class="h1" id="svc-h">Six ways in, one contract</h2></div>
  {svc_rows('', m, SERVICES)}
</section>
{slab('3', tone='dusk')}
<section class="rec" id="record" data-level="3" aria-labelledby="rec-h">
  <div class="wrap rec__grid">
    <div class="rec__tower" aria-hidden="true">{'<i></i>' * 186}</div>
    <div class="rec__side"><h2 class="h1" id="rec-h">186+ projects, each one a window</h2><ul class="facts">{facts}</ul></div>
  </div>
  <div class="wrap rec__more">
    <div><h3 class="h3">Recognised</h3><ul class="aw">{''.join(f'<li><span>{e(a)}</span><span>{e(r)}</span><span>{e(y)}</span></li>' for a, r, y in AWARDS)}</ul></div>
    <div><h3 class="h3">Floors handed over to</h3><p class="cl">{', '.join(CLIENTS[:-1])} and {CLIENTS[-1]}.</p></div>
  </div>
</section>
{slab('2', tone='sky')}
<section class="voices" id="clients" data-level="2" aria-labelledby="vo-h">
  <div class="wrap"><h2 class="vh" id="vo-h">What clients say</h2><div class="voices__q">{quotes}</div><div class="tabs" role="tablist" aria-label="Choose a client">{tabs}</div></div>
</section>
{slab('1')}
<section class="res" id="research" data-level="1" aria-labelledby="res-h">
  <div class="wrap"><div class="res__h"><h2 class="h1" id="res-h">From the research desk</h2><a class="link" href="insights.html">Read all twelve</a></div><ul class="res__l">{res}</ul></div>
</section>
{slab('G', tone='dusk')}
<section class="ground" id="contact" data-level="G" aria-labelledby="gr-h">
  <div class="wrap"><h2 class="vh" id="gr-h">Send a brief</h2>
  <form class="mad" action="contact.html" method="get">
    <p>We have <label><span class="vh">Floor area in square feet</span><input name="area" inputmode="numeric" placeholder="40,000" size="7" autocomplete="off"></label> square feet for <label><span class="vh">Number of people</span><input name="people" inputmode="numeric" placeholder="300" size="4" autocomplete="off"></label> people, and want to move in by <label><span class="vh">Move-in month</span><input name="by" placeholder="June" size="7" autocomplete="off"></label></p>
    <div class="mad__e"><button class="btn btn--big" type="submit">Continue the brief</button><p>Or call <a href="tel:+916364599441">+91 63645 99441</a>. A Client Success Officer replies within one working day.</p></div>
  </form></div>
</section>
<nav class="lift" aria-label="Levels of this page"><ol>{lift}</ol></nav>'''
    page('index.html', 'Zyeta concept, version 2', 'Zyeta designs and builds workplaces across India and APAC under one contract. 27 million square feet delivered.', body, ask=False, scripts=('site', 'home'), cls='home',
         extra='<link rel="preload" as="image" href="img/building.webp">\n')


# ---------------- inner pages ----------------
def work():
    m = '../media/'
    items = ''.join(f'''<li><a href="work/{pr['slug']}.html"><span class="wk__i">{img(m, pr['img'] + '-' + ('3' if pr['img'] == '7elevenphase2' else '1'), '', lazy=i > 1, sizes='(min-width:900px) 60vw, 100vw')}</span><span class="wk__t"><span class="h2">{e(pr['name'])}</span><span>{e(pr['client'])}</span><span>{e(pr['city'].split(',')[0])}, {pr['year']}</span></span></a></li>''' for i, pr in enumerate(PROJECTS))
    page('work.html', 'Work | Zyeta concept', 'Workplaces designed and built by Zyeta across India and APAC.', title('Floors we have handed over', 'Five workplaces, photographed at handover, from more than 186 delivered across India and APAC.') + f'<section class="wrap"><ul class="wk">{items}</ul></section>', 'work.html')


def project(i, pr):
    m = '../../media/'; nx = PROJECTS[(i + 1) % len(PROJECTS)]; n = pr['img']; c = pr['client'] + ', ' + pr['city'].split(',')[0]
    gal = ''.join(f'<figure>{img(m, f"{n}-{k}", f"{c}, view {k - 1} of 6", sizes="(min-width:900px) 66vw, 100vw")}</figure>' for k in range(2, 8))
    body = f'''<div class="bleed">{img(m, n + '-1', c, lazy=False)}</div>
{title(e(pr['name']), e(pr['sub']), f'<a href="../work.html">Work</a> / {e(pr["short"])}')}
<section class="wrap two"><dl class="facts2"><div><dt>Client</dt><dd>{e(pr['client'])}</dd></div><div><dt>Location</dt><dd>{e(pr['city'])}</dd></div><div><dt>Year</dt><dd>{pr['year']}</dd></div><div><dt>On the floor</dt><dd>{e(pr['floor'])}</dd></div></dl>
<div class="prose"><h2 class="vh">The brief</h2><p class="lead">{e(pr['brief'][0])}</p><p>{e(pr['brief'][1])}</p></div></section>
<section class="gal" aria-label="Gallery">{gal}</section>
<a class="next" href="{nx['slug']}.html">{img(m, nx['img'] + '-' + ('3' if nx['img'] == '7elevenphase2' else '1'), '')}<span class="wrap"><span>Next floor down</span><span class="h1">{e(nx['name'])}</span><span>{e(nx['client'])}</span></span></a>'''
    page(f'work/{pr["slug"]}.html', f'{pr["name"]}, {pr["client"]} | Zyeta concept', pr['sub'], body, 'work.html')


def services():
    body = title('Six ways in, one contract', 'Strategy, design, build and certification, run by one team that answers for the whole floor.') + f'<section class="svc svc--page">{svc_rows("", "../media/", SERVICES)}</section>' + f'<section class="wrap seq"><h2 class="h2">Every service sits on one sequence</h2><p>The team that plans the floor also draws it, builds it and hands it over. Whichever service you start with, it connects to the same seven stages, so nothing is translated twice.</p>{stages(range(7))}</section>'
    page('services.html', 'Services | Zyeta concept', 'Design and build, consultancy, strategy, WELL and sustainability services from Zyeta.', body, 'services.html')


def service(s):
    m = '../../media/'; rel = PROJ[s['related']]
    stat = ''
    if s['stat']:
        n, suf, lab = s['stat']; stat = f'<p class="stat"><b>{n}{" days" if suf == "days" else e(suf)}</b><span>{e(lab)}</span></p>'
    body = title(e(s['name']), e(s['line']), f'<a href="../services.html">Services</a> / {e(s["name"])}') + f'''<div class="wrap shot">{img(m, SVC_IMG.get(s['slug'], s['img']), s['alt'] if s['slug'] not in SVC_IMG else '', lazy=False)}</div>
<section class="wrap two"><div>{stat}</div><div class="prose"><p class="lead">{e(s['intro'])}</p><h2 class="h3">What is included</h2><ul class="ticks">{''.join(f'<li>{e(x)}</li>' for x in s['inc'])}</ul></div></section>
<section class="seq seq--dusk"><div class="wrap"><h2 class="h2">Where it sits in the build</h2><p>Lit stages are the ones this service leads. The rest are run by the same team.</p>{stages(s['stages'])}</div></section>
<section class="wrap rel"><h2 class="h3">See it on a floor</h2><ul class="wk"><li><a href="../work/{rel['slug']}.html"><span class="wk__i">{img(m, rel['img'] + '-2', '')}</span><span class="wk__t"><span class="h2">{e(rel['name'])}</span><span>{e(rel['client'])}</span><span>{e(rel['city'].split(',')[0])}, {rel['year']}</span></span></a></li></ul></section>
<section class="svc svc--page"><div class="wrap"><h2 class="h3">Other services</h2></div>{svc_rows('../', m, [x for x in SERVICES if x is not s])}</section>'''
    page(f'services/{s["slug"]}.html', f'{s["name"]} | Zyeta concept', s['intro'], body, 'services.html')


def studio():
    m = '../media/'
    body = title('A design and technology firm', 'An integrated workspace design and build firm, privately held by its executive management, delivering across India and APAC.') + f'''<div class="wrap duo">{img(m, 'people-zyeta-bangalore', 'The Zyeta team together in the office', lazy=False)}{img(m, 'people-zyeta-employees-bangalore', 'Zyeta colleagues talking in the Bengaluru studio', lazy=False)}</div>
<section class="wrap two"><h2 class="h2">Why we work differently</h2><dl class="defs">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for t, d in ATTRS)}</dl></section>
<section class="rec rec--page"><div class="wrap"><h2 class="vh">Track record</h2><ul class="facts facts--row">{''.join(f'<li><b>{e(pre + n + suf)}</b><span>{e(l)}</span></li>' for n, suf, pre, l in NUMBERS)}</ul></div></section>
<section class="wrap ppl"><h2 class="h2">The people who answer for the floor</h2><ul>{''.join(f'<li><b>{e(n)}</b><span>{e(t)}</span></li>' for n, t in PEOPLE)}</ul></section>
<section class="wrap locs"><h2 class="h2">Twelve cities, one standard</h2><ul>{''.join(f'<li data-tz="{tz}"><i aria-hidden="true"></i><b>{e(c)}</b><span>{e(cn)}</span><span data-t></span></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>'''
    page('studio.html', 'Studio | Zyeta concept', 'Why Zyeta works differently, the people behind it, and where it delivers.', body, 'studio.html')


def insights():
    m = '../media/'; cats = ['All', 'Case study', 'Report', 'Blog']
    body = title('From the research desk', 'Case studies, research papers and articles on how workplaces are changing. Each opens on zyeta.com.') + f'''<section class="wrap ins" aria-label="All insights"><div class="chips" role="group" aria-label="Filter by type">{''.join(f'<button type="button" aria-pressed="{"true" if c == "All" else "false"}" data-filter="{c}">{c} <span>{len(INSIGHTS) if c == "All" else sum(x[0] == c for x in INSIGHTS)}</span></button>' for c in cats)}</div><p class="vh" role="status"></p>
<ul class="ins__l">{''.join(f'<li data-cat="{c}"><a href="{u}" target="_blank" rel="noopener">{img(m, im, "", lazy=i > 1, sizes="(min-width:900px) 40vw, 100vw")}<h2>{e(t)}</h2><p>{e(c)}, {e(d)}</p></a></li>' for i, (c, d, t, im, u) in enumerate(INSIGHTS))}</ul></section>'''
    page('insights.html', 'Insights | Zyeta concept', 'Research and insights on the future of work from Zyeta.', body, 'insights.html')


def careers():
    m = '../media/'
    body = title('Start your journey at Zyeta', 'Designers, architects, engineers and technologists, working together from concept through completion.') + f'''<div class="wrap duo">{img(m, 'people-zyeta-employes', 'The Zyeta team on an outing', lazy=False)}{img(m, 'people-zyeta-bangalore', 'The Zyeta team together in the office', lazy=False)}</div>
<section class="wrap two"><h2 class="h2">What it is like here</h2><dl class="defs">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for t, d in CAREERS)}</dl></section>
<section class="gal gal--3" aria-label="Zyeta floors">{''.join(f'<figure>{img(m, n, "", sizes="(min-width:900px) 50vw, 100vw")}</figure>' for n in ['careers-5', 'careers-6', 'careers-4'])}</section>
<section class="wrap jobs"><h2 class="h1">Open roles are listed on LinkedIn</h2><p>Send your CV with the role and city you want.</p><a class="btn btn--big" href="https://www.linkedin.com/company/9431681/jobs/" target="_blank" rel="noopener">See open roles on LinkedIn</a></section>'''
    page('careers.html', 'Careers | Zyeta concept', 'Careers at Zyeta: designers, architects, engineers and technologists.', body, 'careers.html', ask=False)


def contact():
    f = lambda i, l, a='', hint='', err='': f'<div class="fld"><label for="f-{i}">{l}</label><input id="f-{i}" name="{i}" {a}{f" aria-describedby=f-{i}-e" if err else ""}>{f"<p class=fld__e id=f-{i}-e hidden>{err}</p>" if err else ""}</div>'
    sel = lambda i, l, o: f'<div class="fld"><label for="f-{i}">{l}</label><select id="f-{i}" name="{i}">{"".join(f"<option>{e(x)}</option>" for x in o)}</select></div>'
    body = title('Send the floor, the headcount and the date', 'A Client Success Officer replies to every enquiry within one working day.') + f'''<section class="formw"><div class="wrap two"><div><h2 class="h2">Tell us about the floor</h2><p>Prefer to talk? Call <a href="tel:+916364599441">+91 63645 99441</a>, any time.</p></div>
<form class="form" novalidate>
{f('area', 'Floor area in square feet', 'inputmode="numeric" placeholder="40,000"')}{f('people', 'Number of people', 'inputmode="numeric" placeholder="300"')}{f('by', 'Move-in month', 'placeholder="June"')}{sel('location', 'City', [o[0] for o in OFFICES] + ['Another city'])}
{sel('service', 'Service', [s['name'] for s in SERVICES])}{f('company', 'Company', 'autocomplete="organization"')}{f('name', 'Full name', 'autocomplete="name" required', err='Enter your name so we know who to reply to.')}{f('email', 'Work email', 'type="email" autocomplete="email" required', err='Enter an email address like name@company.com.')}
<div class="form__e"><button class="btn btn--big" type="submit">Send the brief</button><p class="form__m" role="status" tabindex="-1"></p></div></form></div></section>
<section class="wrap two"><h2 class="h2">Studios</h2><ul class="off">{''.join(f'<li><b>{e(c)}</b><span>{e(a)}, {e(cn)}</span><a href="tel:{ph.replace(" ", "")}">{e(ph)}</a></li>' for c, cn, a, ph, tz in OFFICES)}</ul></section>
<section class="wrap two faq"><h2 class="h2">Questions buyers ask first</h2><div>{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in FAQS)}</div></section>'''
    page('contact.html', 'Contact | Zyeta concept', 'Send Zyeta your floor, headcount and date.', body, 'contact.html', ask=False)


if __name__ == '__main__':
    home(); work(); services(); studio(); insights(); careers(); contact()
    for i, pr in enumerate(PROJECTS): project(i, pr)
    for s in SERVICES: service(s)
    print('built', page.n, 'pages')
