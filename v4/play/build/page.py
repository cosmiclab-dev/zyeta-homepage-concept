"""Writes ../index.html. Facts come from build/content.py and v3/build/content3.py; nothing is added to them.
Usage: python page.py"""
import sys, os, html, json
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{H}/../../..')
sys.path[:0] = [f'{ROOT}/build', f'{ROOT}/v3/build']
import content as C, content3 as C3
e = html.escape


def pic(name, alt, cls='', lazy=True, sizes='100vw'):
    p = f'{ROOT}/media/img/{name}.webp'
    w, h = Image.open(p).size
    return f'<img class="{cls}" src="../../media/img/{name}.webp" width="{w}" height="{h}" alt="{e(alt)}"{" loading=lazy" if lazy else ""} decoding="async">'


order = ['seven-eleven-bengaluru', 'linkedin-bengaluru', 'seven-eleven-phase-2', 'iff-hyderabad', 'tdcx-hyderabad']
F = {f['slug']: f for f in C3.FLOORS}; P = {p['slug']: p for p in C.PROJECTS}
work = ''
for s in order:
    f = F[s]
    work += f'''<li class="wk"><a href="../work/{s}.html"><span class="wk__i">{pic(f['hero'], f['gal'][0][2] if False else f"{f['name']}, {f['city']}")}</span><span class="wk__t"><strong>{e(f['idea'])}</strong><span>{e(f['name'])}, {e(f['city'])}, {P[s]['year']}</span></span></a><p>{e(f['line'])}</p></li>'''
s1 = F['seven-eleven-bengaluru']
real = ''.join(f'<figure class="rl rl--{k}">{pic(n, a)}<figcaption>{e(a)}</figcaption></figure>' for n, k, a in s1['gal'])
facts = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in s1['facts'])
serv = ''.join(f'<li><a href="../services/{x["slug"]}.html">{e(x["name"])}</a><span>{e(x["line"])}</span></li>' for x in C.SERVICES)
paints = ''.join(f'<label style="--a:{a};--b:{b}"><input type="radio" name="paint" value="{k}"><span></span>{n}</label>' for k, n, a, b in (('green', 'City green', '#12804A', '#F2B51D'), ('black', 'Night black', '#1B1C20', '#F2B51D'), ('blue', 'Lake blue', '#1F5FA8', '#F4EEE0'), ('red', 'Stall red', '#B5271E', '#F2B51D'), ('marigold', 'Marigold', '#E98A12', '#2B2A33')))
skies = ''.join(f'<label><input type="radio" name="sky" value="{k}"><span>{n}</span></label>' for k, n in (('live', 'As it is in Bengaluru'), ('sunny', 'Sunny'), ('cloudy', 'Cloudy'), ('rain', 'Rain'), ('night', 'Night')))
T = {n: x for n, x in C3.STEPS}
SAY = {'Strategy and space planning': 'Headcount, growth, ways of working. Then the walls.', 'Design': 'I have the drawings. Mind the potholes.', 'MEP and networking': 'Air, power and data go in first. Not later.', 'Build': 'We build what we drew.', 'Furniture': 'Which chair? That depends on the team.', 'Commissioning': 'I test everything before people arrive.', 'Handover': 'I have the keys.'}
stages = [[n, x, SAY[n]] for n, x in C3.STEPS[1:]]
facts_js = json.dumps(dict(stages=stages, numbers=[f"{a}{b} {n[0].lower() + n[1:]}." if not c else f"{c}{a} {n[0].lower() + n[1:]}." for a, b, c, n in C.NUMBERS]), ensure_ascii=False).replace('</', '<\\/')
peeks = ''
for s in order[1:]:
    f = F[s]
    peeks += f'''<dialog class="sheet" id="p-{s}" data-name="{e(f['name'])}, {e(f['city'])}" aria-labelledby="t-{s}"><button class="sheet__x btn btn--w" type="button" data-do="close">Back to driving</button>
<h2 id="t-{s}">{e(f['idea'])}</h2><p class="lead">{e(f['line'])}</p><dl class="facts">{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in f['facts'])}</dl>
<div class="rls"><figure class="rl rl--full">{pic(f['hero'], f"{f['name']}, {f['city']}")}</figure>{''.join(f'<figure class="rl rl--{k}">{pic(n, a)}<figcaption>{e(a)}</figcaption></figure>' for n, k, a in f['gal'])}</div>
<p class="sheet__f"><a class="btn btn--m" href="../work/{s}.html">Read the project</a><button class="btn btn--w" type="button" data-do="close">Back to driving</button></p></dialog>
'''
out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Worth the commute: drive an auto to five Zyeta offices</title>
<meta name="description" content="Drive an auto-rickshaw through Bengaluru and wake the city up, one passenger at a time. Or go straight to the offices Zyeta designed and built."><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#1B2340">
<link rel="preload" as="font" href="../fonts/baloo-2.woff2" type="font/woff2" crossorigin><link rel="preload" as="font" href="../fonts/anek-latin.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/play.css">
</head>
<body>
<a class="skip" href="#work">Skip the game and see the work</a>
<header class="top"><p class="top__a"><a class="top__z" href="../index.html">Zyeta</a><span class="top__n">Design concept, not the official Zyeta website</span></p>
<nav class="top__r" aria-label="Main"><a class="btn btn--w" href="#work" data-do="work">See the work</a><a class="btn btn--b" href="../contact.html">Start a brief</a><button class="btn btn--i" type="button" data-do="menu" aria-haspopup="dialog">Menu</button></nav></header>
<main>
<section class="stage" id="stage" aria-label="The game">
<picture class="poster"><source media="(max-aspect-ratio: 4/5)" srcset="assets/poster-tall.webp"><img src="assets/poster.webp" width="1600" height="900" alt="" fetchpriority="high"></picture>
<canvas id="gl" tabindex="-1" aria-label="The city. Drive with the arrow keys, or press and drag."></canvas>
<div class="title"><h1>Worth the commute</h1><p>The city is still half asleep. Drive an auto, bring people to offices worth the trip, and wake it up.</p>
<button class="go" id="start" type="button" hidden><i></i><b>Start driving</b></button><p class="title__w" data-wx hidden></p><p class="title__f" id="fail" hidden>The game could not start on this device. Every project is below.</p></div>
<p class="task" id="task" role="status" aria-hidden="true"><span></span><b class="pips" id="pips" role="img" hidden><i></i><i></i><i></i><i></i><i></i><i></i><i></i></b></p>
<div class="card" id="card" role="status" aria-hidden="true"><small></small><strong></strong><p></p></div>
<button class="peek" id="peek" type="button" data-do="peek" aria-hidden="true" inert><b></b><span>See inside</span></button>
<p class="hint" id="hint" role="status" aria-hidden="true"></p>
<p class="say" id="say" role="status" aria-hidden="true"></p>
<p class="vh" id="status" role="status"></p>
<button class="horn" id="horn" type="button">Horn</button>
<div class="stick" id="stick" aria-hidden="true"><i></i></div>
<div class="toy" id="toy" aria-hidden="true" inert><div class="rings" id="rings" aria-hidden="true"><i></i><i></i><i></i></div>
<button class="hold" id="hold" type="button">Hold to lie back</button>
<div class="after" id="after" hidden><p></p><div><button class="btn btn--g" id="again" type="button" data-do="again">Send her down again</button><button class="btn btn--m" id="next" type="button" data-do="real" hidden>See the real one</button></div></div></div>
<div class="snap"><button class="btn btn--m" type="button" data-do="snap">Save the picture</button><button class="btn btn--w" type="button" data-do="photo-off">Back to driving</button></div>
</section>
<section class="work" id="work" tabindex="-1"><h2>Five offices people travel to</h2><p class="lead">Nobody crosses a city for a desk. They cross it for a place. Zyeta designed and built these five in Bengaluru and Hyderabad.</p><ol class="wks">{work}</ol></section>
<section class="serv"><h2>What Zyeta does</h2><ul>{serv}</ul><p class="serv__c"><a class="btn btn--m" href="../contact.html">Start a brief</a><a class="btn btn--w can" href="#stage" data-do="top">Back to the auto</a></p></section>
</main>
<footer class="foot"><p>An unofficial design concept. The city is a model. Project photographs are of the real offices. Weather by <a href="https://open-meteo.com/">Open-Meteo</a>.</p><p><a href="../studio.html">Studio</a><a href="../insights.html">Insights</a><a href="../careers.html">Careers</a><a href="../contact.html">Contact</a></p></footer>
<dialog class="sheet" id="real" aria-labelledby="real-t"><button class="sheet__x btn btn--w" type="button" data-do="close">Close and wake the street</button>
<div class="won"><span class="won__i" aria-hidden="true"></span><p><strong>You won the slide.</strong> It is waiting on your own plot.</p></div>
<h2 id="real-t">{e(s1['idea'])}</h2><p class="lead">{e(s1['line'])}</p><dl class="facts">{facts}</dl>
<div class="rls"><figure class="rl rl--full">{pic(s1['hero'], 'The real floor: a red spiral slide, ring swings and a seesaw beside deep planting')}<figcaption>The real floor: a red spiral slide, ring swings and a seesaw beside deep planting</figcaption></figure>{real}</div>
<p class="sheet__f"><a class="btn btn--m" href="../work/seven-eleven-bengaluru.html">Read the project</a><button class="btn btn--w" type="button" data-do="close">Close and wake the street</button></p></dialog>
{peeks}<dialog class="sheet sheet--s" id="keys" aria-labelledby="keys-t"><h2 id="keys-t">The keys are yours</h2><p class="lead">You drove seven stages of a Zyeta project to the park, and the office is open. {e(T['Handover'])}</p><p class="sheet__f"><a class="btn btn--m" href="../contact.html">Start a brief</a><button class="btn btn--w" type="button" data-do="close">Keep driving</button></p></dialog>
<script type="application/json" id="facts">{facts_js}</script>
<dialog class="menu" id="menu" aria-labelledby="menu-t"><div class="menu__h"><h2 id="menu-t">Menu</h2><button class="btn btn--w" type="button" data-do="close">Close</button></div>
<div class="menu__b"><ul class="menu__l"><li><a href="#work" data-do="work">See the work</a></li><li><a href="../services.html">Services</a></li><li><a href="../studio.html">Studio</a></li><li><a href="../insights.html">Insights</a></li><li><a href="../careers.html">Careers</a></li><li><a href="../contact.html">Start a brief</a></li></ul>
<div class="menu__g"><fieldset id="paints"><legend>Paint the auto</legend>{paints}</fieldset>
<fieldset id="skies"><legend>Sky</legend>{skies}</fieldset><p class="menu__w" data-wx hidden></p>
<p class="menu__k"><button class="btn btn--w" type="button" data-do="photo">Take a postcard</button><button class="btn btn--w" type="button" data-do="slide">Go straight to the slide</button><button class="btn btn--w" type="button" data-do="sound" aria-pressed="true">Sound</button><button class="btn btn--w" type="button" data-do="reset">Start again</button></p>
<p class="menu__n">Arrow keys or WASD to drive, Space to brake, H for the horn. On a touch screen, press anywhere and push.</p></div></div></dialog>
<script type="module" src="js/play.js"></script>
</body>
</html>
'''
open(f'{H}/../index.html', 'w').write(out)
print('index.html', len(out))
