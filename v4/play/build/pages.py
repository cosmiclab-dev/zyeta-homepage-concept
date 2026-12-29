"""Writes every page around the game: work, services, studio, insights, careers and contact. Facts come from
build/content.py and v3/build/content3.py; nothing is added to them.   Usage: python pages.py"""
import sys, os, html, json
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{H}/../../..'); OUT = os.path.abspath(f'{H}/..')
sys.dont_write_bytecode = True; sys.path[:0] = [f'{ROOT}/build', f'{ROOT}/v3/build']
import content as C, content3 as C3
e = html.escape
F = {f['slug']: f for f in C3.FLOORS}; P = {p['slug']: p for p in C.PROJECTS}
ORDER = ['seven-eleven-bengaluru', 'linkedin-bengaluru', 'seven-eleven-phase-2', 'iff-hyderabad', 'tdcx-hyderabad']
NAV = [('Work', 'work.html'), ('Services', 'services.html'), ('Studio', 'studio.html'), ('Insights', 'insights.html'), ('Careers', 'careers.html')]
C3.STEPS = [(n, t.replace('on the plate', 'on the floor')) for n, t in C3.STEPS]; STEP = dict(C3.STEPS); SIMG = {'design-and-build': ('portfolio-5', 'A Zyeta lounge with a coral sofa and a timber screen'), 'design-consultancy': ('7elevenphase2-5', 'A Zyeta cafeteria with orange chairs and long timber tables')}


def pic(p, n, alt='', sizes='100vw', lazy=True, cls='', extra=''):
    w, h = Image.open(f'{ROOT}/media/img/{n}.webp').size; m = f'{p}../../media/'
    ss = f' srcset="{m}thumb/{n}.webp 480w, {m}img/{n}.webp {w}w" sizes="{sizes}"' if w > 900 and os.path.exists(f'{ROOT}/media/thumb/{n}.webp') else ''
    return f'<img{f" class={cls}" if cls else ""} src="{m}img/{n}.webp"{ss} width="{w}" height="{h}" alt="{e(alt)}" loading="{"lazy" if lazy else "eager"}"{"" if lazy else " fetchpriority=high"} decoding="async"{extra}>'


def scene(p, n):
    """a view from inside the game, in the light Bengaluru has right now"""
    im = lambda k: f'<picture class="scene__p"><source media="(max-aspect-ratio: 5/6)" srcset="{p}img/{n}-{k}-tall.webp"><img src="{p}img/{n}-{k}.webp" width="1800" height="960" alt="" fetchpriority="high"></picture>'
    return f'<div class="scene" data-scene="{n}"><script>document.write(`{im("${document.documentElement.dataset.light}")}`)</script><noscript>{im("sunny")}</noscript><canvas class="scene__r" aria-hidden="true" hidden></canvas></div>'


def hero(p, n, h, t): return f'<header class="hero">{scene(p, n)}<div class="hero__t"><h1>{e(h)}</h1><p>{t}</p><p class="hero__w" data-wx hidden></p></div></header>'


def page(path, title, desc, body, cur='', js='', light=False, ask=True):
    stop = path[5:-5] if path.startswith('work/') else 'services' if path.startswith('services') else path[:-5] if path != 'work.html' else 'seven-eleven-bengaluru'      # going back to the auto puts you at this page's stop
    p = '../' * path.count('/'); c = lambda h: ' aria-current="page"' if h == cur else ''; links = ''.join(f'<li><a href="{p}{h}"{c(h)}>{t}</a></li>' for t, h in NAV)
    call = f'<div class="end__t"><p class="end__h">Where are your people coming from?</p><p class="end__c"><a class="btn btn--b" href="{p}contact.html">Start a brief</a><a class="btn btn--g" href="{p}index.html?at={stop}">Back to the auto</a></p></div>'
    t = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title><meta name="description" content="{e(desc)}"><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#1B2340">
<link rel="preload" as="font" href="{p}../fonts/baloo-2.woff2" type="font/woff2" crossorigin><link rel="preload" as="font" href="{p}../fonts/anek-latin.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}css/play.css"><link rel="stylesheet" href="{p}css/pages.css">
<script src="{p}js/light.js"></script>
</head>
<body class="pg{" pg--l" if light else ""}">
<a class="skip" href="#main">Skip to content</a>
<header class="top bar"><p class="top__a"><a class="top__z" href="{p}index.html" aria-label="Zyeta, home">Zyeta</a><span class="top__n">Design concept, not the official Zyeta website</span></p>
<nav class="top__r" aria-label="Main"><ul class="bar__l">{links}</ul><a class="btn btn--b" href="{p}contact.html"{c('contact.html')}>Start a brief</a><a class="btn btn--i bar__d" href="{p}index.html?at={stop}">Drive</a><button class="btn btn--i bar__m" type="button" aria-haspopup="dialog">Menu</button></nav></header>
<main id="main" tabindex="-1">
{body}
</main>
<footer class="end{'' if ask else ' end--s'}"><div class="end__k" aria-hidden="true"></div><div class="end__b">{call if ask else ''}
<div class="end__g"><p><strong>Bengaluru studio</strong><br>138, Field Marshal Cariappa Rd<br>Shanthala Nagar, Ashok Nagar<br>Bengaluru, Karnataka 560025<br><a href="tel:+916364599441">+91 63645 99441</a></p><ul>{links}<li><a href="{p}contact.html"{c('contact.html')}>Contact</a></li></ul><ul><li><a href="https://www.zyeta.com/">zyeta.com</a></li><li><a href="https://www.linkedin.com/company/9431681/">LinkedIn</a></li><li><a href="https://www.instagram.com/zyeta_official/">Instagram</a></li><li><a href="https://www.youtube.com/channel/UCQvUrmPI_JJtdvjoc7bY1pQ">YouTube</a></li></ul></div>
<p class="end__s">An unofficial design concept. The city is a model. Project photographs are of the real offices. Weather by <a href="https://open-meteo.com/">Open-Meteo</a>.</p></div></footer>
<dialog class="menu" id="menu" aria-labelledby="menu-t"><div class="menu__h"><h2 id="menu-t">Menu</h2><button class="btn btn--w" type="button" data-close>Close</button></div><ul class="menu__l">{links}<li><a href="{p}contact.html"{c('contact.html')}>Start a brief</a></li><li><a href="{p}index.html?at={stop}">Drive the auto</a></li></ul></dialog>
<script type="module" src="{p}js/site.js"></script>{f'<script type="module" src="{p}js/{js}.js"></script>' if js else ''}
</body>
</html>
'''
    f = f'{OUT}/{path}'; os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'w').write(t); page.n += 1


page.n = 0


def work():
    li = ''
    for i, s in enumerate(ORDER):
        f = F[s]
        li += f'''<li class="stp"><a class="stp__i" href="work/{s}.html" tabindex="-1" aria-hidden="true">{pic('', f['hero'], '', '(min-width: 900px) 52vw, 100vw', i > 0, '', f' style="object-position:{f["pos"]}"')}</a>
<div class="stp__t"><h2><a href="work/{s}.html">{e(f['idea'])}</a></h2><p class="stp__w">{e(f['name'])}, {e(f['city'])}, {P[s]['year']}</p><p>{e(f['line'])}</p></div><span class="stp__s" aria-hidden="true"></span></li>'''
    page('work.html', 'Work | Zyeta concept', 'Five workplaces Zyeta designed and built in Bengaluru and Hyderabad.', hero('', 'work', 'Five offices people travel to', 'Zyeta designed and built all five, in Bengaluru and Hyderabad. Scroll to drive past them.') + f'''
<section class="road" aria-label="The five projects"><svg class="road__s" aria-hidden="true"></svg><div class="road__a" aria-hidden="true"><i></i><img src="img/auto.webp" width="228" height="404" alt=""></div><ol class="stps">{li}</ol></section>''', 'work.html')


def project(i, s):
    f, d, n = F[s], P[s], ORDER[(i + 1) % 5]; N = F[n]; p = '../'
    g = [(f['hero'], 'full', f"{f['name']}, {f['city']}")] + [(im, k, a) for im, k, a in f['gal']]
    fig = lambda q, lazy=True: f'<figure class="ph ph--{q[1]}"><button type="button" class="ph__b" data-ph>{pic(p, q[0], q[2], "(min-width: 900px) 90vw, 100vw", lazy)}<span class="vh">Open larger</span></button>{f"<figcaption>{e(q[2])}</figcaption>" if q[0] != f["hero"] else ""}</figure>'
    body = f'''<article class="pj" style="--bg:{f['bg']};--fg:{f['fg']}"><header class="pj__h"><div><h1>{e(f['idea'])}</h1><p class="lead">{e(f['line'])}</p></div><dl class="pj__f">{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in f['facts'])}<div><dt>Year</dt><dd>{d['year']}</dd></div></dl></header>
<div class="pj__o">{fig(g[0], False)}</div>
<div class="pj__b"><div class="pj__p">{''.join(f'<p>{e(x)}</p>' for x in d['brief'])}</div><div class="pj__l"><h2>Look out for</h2><ul>{''.join(f'<li>{e(x)}</li>' for x in f['look'])}</ul></div></div>
<div class="phs">{''.join(fig(q) for q in g[1:])}</div>
<p class="pj__d"><a class="btn btn--i" href="../index.html?at={'slide' if s == 'seven-eleven-bengaluru' else s}">{'Play Snack toss' if s == 'seven-eleven-bengaluru' else 'Drive there and play'}</a></p></article>
<a class="nxt" href="{n}.html"><span class="nxt__t"><span>Next stop: {e(N['name'])}, {e(N['city'])}</span><strong>{e(N['idea'])}</strong></span><span class="nxt__r" aria-hidden="true"><img src="../img/auto.webp" width="228" height="404" alt=""></span><span class="nxt__i">{pic(p, N['hero'], '', '50vw')}</span></a>
<dialog class="big" id="big" aria-label="Photograph"><img alt=""><p></p><button class="btn btn--w" type="button" data-close>Close</button><button class="btn btn--w big__n" type="button" data-go="-1" aria-label="Previous photograph">Back</button><button class="btn btn--w big__n" type="button" data-go="1" aria-label="Next photograph">Next</button></dialog>'''
    page(f'work/{s}.html', f"{f['name']}, {f['city']} | Zyeta concept", f['line'], body, 'work.html')


def turner(p, on, k):
    """the pavilion from the park; turn.js makes it live, the picture stays if it cannot"""
    return f'''<div class="turn" data-turn="{k}" data-base="{p}"><div class="turn__v"><img src="{p}img/stage-{k}.webp" width="1200" height="900" alt="A model of a small pavilion, built up to {e(C.STAGES[k - 1].lower())}"><canvas aria-hidden="true"></canvas></div>
<ol class="turn__l">{''.join(f'<li><button type="button" data-k="{i + 1}" aria-pressed="false"{" class=on" if i in on else ""} data-t="{e(STEP[x])}">{e(x)}</button></li>' for i, x in enumerate(C.STAGES))}</ol><p class="turn__p" role="status"></p></div>'''


def services():
    li = ''.join(f'''<li class="sv" data-stages="{','.join(str(i + 1) for i in x['stages'])}"><h2><a href="services/{x['slug']}.html">{e(x['name'])}</a></h2><p>{e(x['line'])}.</p><p class="sv__c"><span class="vh">Covers: {e(', '.join(C.STAGES[i] for i in x['stages']))}</span>{''.join(f'<i class="{"on" if i in x["stages"] else ""}"></i>' for i in range(7))}</p></li>''' for x in C.SERVICES)
    page('services.html', 'Services | Zyeta concept', 'Six services, set against the seven stages of a Zyeta project.', hero('', 'services', 'How an office gets built', 'Every project goes through seven stages. Each service covers some of them, and one covers them all.') + f'''
<section class="svs" aria-label="Services"><ul class="svs__l">{li}</ul><div class="svs__m">{turner('', range(7), 7)}</div></section>''', 'services.html', 'turn')


def service(x):
    p = '../'; f = F[x['related']]; im, alt = SIMG.get(x['slug'], (x['img'], x['alt'])); a = x['stat']
    stat = f'<p class="stat"><strong>{a[0]}{"" if a[1] == "days" else a[1]}</strong><span>{"days, " if a[1] == "days" else ""}{e(a[2])}</span></p>' if a else ''
    o = ''.join(f'<li><a href="{y["slug"]}.html">{e(y["name"])}</a><span>{e(y["line"])}</span></li>' for y in C.SERVICES if y is not x)
    page(f"services/{x['slug']}.html", f"{x['name']} | Zyeta concept", x['intro'], f'''<section class="sd"><div class="sd__t"><h1>{e(x['name'])}</h1><p class="sd__s">{e(x['line'])}.</p><p>{e(x['intro'])}</p>{stat}</div>{turner(p, x['stages'], max(x['stages']) + 1)}</section>
<section class="sec two"><h2>What is included</h2><ul class="tick">{''.join(f'<li>{e(q)}</li>' for q in x['inc'])}</ul></section>
<div class="wide">{pic(p, im, alt)}</div>
<section class="sec two"><h2>See it on a real floor</h2><p class="lead"><a href="../work/{x['related']}.html">{e(f['idea'])}</a><br>{e(f['name'])}, {e(f['city'])}</p></section>
<section class="sec two"><h2>Other services</h2><ul class="rows">{o}</ul></section>''', 'services.html', 'turn', light=True)


def studio():
    col = ['#0B6B43', '#B5271E', '#1F5FA8', '#7A2F5B', '#C2570C', '#14555C', '#8A5A12', '#3B3F8C', '#0B6B43', '#B5271E', '#1F5FA8', '#7A2F5B']
    sh = ''.join(f'''<li class="shop" data-tz="{tz}" style="--c:{col[i]}"><div class="shop__s"><strong>{e(c)}</strong><span data-t></span></div><div class="shop__w"><p>{e(a)}<br>{e(cn)}</p><a href="tel:{ph.replace(' ', '')}">{e(ph)}</a><button class="shop__d" type="button" aria-expanded="true"><span>Lift the shutter</span></button></div></li>''' for i, (c, cn, a, ph, tz) in enumerate(C.OFFICES))
    page('studio.html', 'Studio | Zyeta concept', 'The people behind the offices, how they work and where to find them.', hero('', 'studio', 'Architects, engineers and builders, together', 'One team runs the whole project, from strategy to the keys.') + f'''
<section class="sec duo">{pic('', 'people-zyeta-bangalore', 'The Zyeta team laughing together under a neon sign', '55vw')}{pic('', 'people-zyeta-employees-bangalore', 'Three colleagues talking in the Bengaluru studio', '45vw')}</section>
<section class="sec two"><h2>How the work is done</h2><dl class="rows">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d.replace(" Zyeta was the first firm of its kind in India to use them.", ""))}</dd></div>' for t, d in C.ATTRS)}</dl></section>
<section class="sec shops" aria-labelledby="sh-h"><h2 id="sh-h">Twelve studios, on one street</h2><p class="lead">Shutters follow the clock in each city: up by day, down at night. Lift one to find the number.</p><ul class="street">{sh}</ul></section>
<section class="sec two"><h2>Who you would work with</h2><ul class="names">{''.join(f'<li><strong>{e(n)}</strong><span>{e(t)}</span></li>' for n, t in C.PEOPLE)}</ul></section>''', 'studio.html')


def insights():
    cats = [('All', 'Everything'), ('Case study', 'Case studies'), ('Report', 'Reports'), ('Blog', 'Articles')]; tilt = [-1.1, .7, -.4, 1.2, -.8, .5, 1, -.6, .9, -1.2, .4, -.7]
    li = ''.join(f'''<li class="pos" data-cat="{c}" style="--r:{tilt[i]}deg;view-transition-name:pos-{i}"><a href="{u}">{pic('', im, '', '(min-width: 900px) 30vw, 92vw')}<strong>{e(t)}</strong><span>{e({'Blog': 'Article'}.get(c, c))}, {e(d)}</span></a></li>''' for i, (c, d, t, im, u) in enumerate(C.INSIGHTS))
    page('insights.html', 'Insights | Zyeta concept', 'Case studies, reports and articles on workplaces, by Zyeta.', hero('', 'insights', 'Posted on the wall', 'Case studies, reports and articles by Zyeta. Each one opens on zyeta.com.') + f'''
<section class="wall" aria-label="Insights"><div class="chips" role="group" aria-label="Show">{''.join(f'<button type="button" aria-pressed="{"true" if k == "All" else "false"}" data-filter="{k}">{n}</button>' for k, n in cats)}</div><p class="vh" role="status" id="shown"></p><ul class="poss">{li}</ul></section>''', 'insights.html')


def careers():
    page('careers.html', 'Careers | Zyeta concept', 'Work at Zyeta: designers, architects, engineers and technologists.', hero('', 'careers', 'Your commute should be worth it too', 'Zyeta is designers, architects, engineers and technologists, from concept through completion.') + f'''
<section class="sec two"><h2>What it is like</h2><dl class="rows">{''.join(f'<div><dt>{e(t)}</dt><dd>{e(d)}</dd></div>' for t, d in C.CAREERS)}</dl></section>
<section class="sec duo duo--b">{pic('', 'people-zyeta-employes', 'The Zyeta team on an outing', '55vw')}{pic('', 'careers-5', 'A lounge with paper lanterns, a long planted bar and red stools', '45vw')}</section>
<section class="sec ask"><h2>Open roles are on LinkedIn</h2><p class="lead">Send your CV with the role and the city you want.</p><p class="ask__c"><a class="btn btn--m" href="https://www.linkedin.com/company/9431681/jobs/">See open roles</a><a class="btn btn--w" href="index.html?at=slide">Play on the slide first</a></p></section>''', 'careers.html')


def contact():
    f = lambda i, l, a='', err='': f'<div class="fd"><label for="f-{i}">{l}</label><input id="f-{i}" name="{i}" {a}{f" aria-describedby=f-{i}-e" if err else ""}>{f"<p id=f-{i}-e class=fd__e hidden>{err}</p>" if err else ""}</div>'
    s = lambda i, l, o: f'<div class="fd"><label for="f-{i}">{l}</label><select id="f-{i}" name="{i}">{"".join(f"<option>{e(x)}</option>" for x in o)}</select></div>'
    dig = lambda n, k: f'<span class="dig" data-dig="{k}" data-n="{n}" aria-hidden="true"></span>'
    page('contact.html', 'Start a brief | Zyeta concept', 'Tell Zyeta how many people, how much floor and when.', hero('', 'contact', 'This plot is yours', 'Tell us who is coming in, and we will work out what would make the trip worth it.') + f'''
<section class="sec brief" aria-label="Your brief"><form class="fm" novalidate><fieldset><legend>The floor</legend>{f('people', 'People', 'type="number" inputmode="numeric" min="1" max="99999" value="180"')}{f('area', 'Square feet', 'type="number" inputmode="numeric" min="1" max="9999999" step="any" value="24000"')}{s('city', 'City', [o[0] for o in C.OFFICES] + ['Another city'])}{f('date', 'When you need to move in', 'placeholder="June next year"')}{s('service', 'What you need', ['Not sure yet'] + [x['name'] for x in C.SERVICES])}</fieldset>
<fieldset><legend>You</legend>{f('name', 'Full name', 'autocomplete="name" required', 'Enter your name so we know who to reply to.')}{f('email', 'Work email', 'type="email" autocomplete="email" required', 'Enter an email address like name@company.com.')}{f('company', 'Company', 'autocomplete="organization"')}</fieldset>
<button class="btn btn--m fm__s" type="submit">Check the brief</button><p class="fm__m" role="status" tabindex="-1"></p></form>
<aside class="mtr" aria-label="Your brief on the meter"><div class="mtr__f"><span class="mtr__u">For hire</span></div><dl><div><dt>People</dt><dd>{dig(5, 'people')}<span class="vh" data-say="people"></span></dd></div><div><dt>Square feet</dt><dd>{dig(7, 'area')}<span class="vh" data-say="area"></span></dd></div><div class="mtr__e"><dt>Square feet each</dt><dd>{dig(5, 'each')}<span class="vh" data-say="each"></span></dd></div></dl><p class="mtr__p" data-line></p></aside></section>
<section class="sec two"><h2>What people ask first</h2><div class="faq">{''.join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in C.FAQS)}</div></section>
<section class="sec two"><h2>Rather talk?</h2><p class="lead">Call the Bengaluru studio on <a href="tel:+916364599441">+91 63645 99441</a>, or <a href="studio.html#sh-h">find the studio nearest you</a>.</p></section>''', 'contact.html', ask=False)


work(); services(); studio(); insights(); careers(); contact()
for i, s in enumerate(ORDER): project(i, s)
for x in C.SERVICES: service(x)
print('pages', page.n)
