"""Writes ../index.html. Facts come from build/content.py and v3/build/content3.py; nothing is added to them.
Usage: python page.py"""
import sys, os, html, json
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(f'{H}/../../..')
sys.path[:0] = [f'{ROOT}/build', f'{ROOT}/v3/build']
import content as C, content3 as C3
e = html.escape
C3.STEPS = [(n, t.replace('on the plate', 'on the floor')) for n, t in C3.STEPS]      # 'plate' is a trade word


def pic(name, alt, cls='', lazy=True, sizes='100vw'):
    p = f'{ROOT}/media/img/{name}.webp'
    w, h = Image.open(p).size
    return f'<img class="{cls}" src="../../media/img/{name}.webp" width="{w}" height="{h}" alt="{e(alt)}"{" loading=lazy" if lazy else ""} decoding="async">'


order = ['seven-eleven-bengaluru', 'linkedin-bengaluru', 'seven-eleven-phase-2', 'iff-hyderabad', 'tdcx-hyderabad']
F = {f['slug']: f for f in C3.FLOORS}; P = {p['slug']: p for p in C.PROJECTS}
work = ''
for s in order:
    f = F[s]
    work += f'''<li class="wk"><a href="work/{s}.html"><span class="wk__i">{pic(f['hero'], f['gal'][0][2] if False else f"{f['name']}, {f['city']}")}</span><span class="wk__t"><strong>{e(f['idea'])}</strong><span>{e(f['name'])}, {e(f['city'])}, {P[s]['year']}</span></span></a><p>{e(f['line'])}</p></li>'''
s1 = F['seven-eleven-bengaluru']
real = ''.join(f'<figure class="rl rl--{k}">{pic(n, a)}<figcaption>{e(a)}</figcaption></figure>' for n, k, a in s1['gal'])
facts = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in s1['facts'])
serv = ''.join(f'<li><a href="services/{x["slug"]}.html">{e(x["name"])}</a><span>{e(x["line"])}</span></li>' for x in C.SERVICES)
paints = ''.join(f'<label style="--a:{a};--b:{b}"><input type="radio" name="paint" value="{k}"><span></span>{n}</label>' for k, n, a, b in (('green', 'City green', '#12804A', '#F2B51D'), ('black', 'Night black', '#1B1C20', '#F2B51D'), ('blue', 'Lake blue', '#1F5FA8', '#F4EEE0'), ('red', 'Stall red', '#B5271E', '#F2B51D'), ('marigold', 'Marigold', '#E98A12', '#2B2A33')))
skies = ''.join(f'<label><input type="radio" name="sky" value="{k}"><span>{n}</span></label>' for k, n in (('live', 'As it is in Bengaluru'), ('sunny', 'Sunny'), ('cloudy', 'Cloudy'), ('rain', 'Rain')))
ICON = {'live': '<path d="M12 21s7-6.2 7-11.4A7 7 0 0 0 5 9.6C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.7" r="2.5"/>', 'sunny': '<circle cx="12" cy="12" r="4.2"/><path d="M12 3v2.2M12 18.8V21M3 12h2.2M18.8 12H21M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M5.6 18.4l1.6-1.6M16.8 7.2l1.6-1.6"/>', 'cloudy': '<path d="M7.5 18.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.3 1.2 3.5 3.5 0 0 1-.4 6.8z"/>', 'rain': '<path d="M7.5 14.5a4 4 0 0 1-.4-8 5.4 5.4 0 0 1 10.3 1.2 3.5 3.5 0 0 1-.4 6.8z"/><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3"/>', 'night': '<path d="M19.5 14.2A8 8 0 0 1 9.8 4.5a8 8 0 1 0 9.7 9.7z"/>'}
ico = lambda k: f'<svg viewBox="0 0 24 24" aria-hidden="true">{ICON[k]}</svg>'
times = ''.join(f'<label><input type="radio" name="time" value="{k}"><span>{n}</span></label>' for k, n in (('now', 'As it is now'), ('day', 'Day'), ('night', 'Night')))
quick = ''.join(f'<label>{""}<input type="radio" name="wx" value="{k}"><span>{ico(k)}{n}</span></label>' for k, n in (('live', 'As in Bengaluru'), ('sunny', 'Sunny'), ('cloudy', 'Cloudy'), ('rain', 'Rain')))
T = {n: x for n, x in C3.STEPS}
SAY = {'Strategy and space planning': 'Headcount, growth, ways of working. Then the walls.', 'Design': 'I have the drawings. Mind the potholes.', 'MEP and networking': 'Air, power and data go in first. Not later.', 'Build': 'We build what we drew.', 'Furniture': 'Which chair? That depends on the team.', 'Commissioning': 'I test everything before people arrive.', 'Handover': 'I have the keys.'}
def thumb(n): return f'<img data-src="../../media/img/{n}.webp" width="900" height="600" alt="" decoding="async">'
def spot(i, name, head, body, foot): return f'<section class="here__c" id="s-{i}" data-name="{e(name)}" hidden>{head}{body}<p class="here__b">{foot}</p></section>'
def lk(h, t, c='btn btn--m'): return f'<a class="{c}" href="{h}">{e(t)}</a>'
PLAY = {'seven-eleven-bengaluru': 'Snack toss', 'seven-eleven-phase-2': 'Neon run', 'iff-hyderabad': 'Scent lines', 'linkedin-bengaluru': 'Untangle', 'tdcx-hyderabad': 'Every call'}
here = ''
for s in order:
    f = F[s]; first = s == 'seven-eleven-bengaluru'
    here += spot(s, f['name'], thumb(f['hero']), f'<h2>{e(f["idea"])}</h2><p class="here__w">{e(f["name"])}, {e(f["city"])}, {P[s]["year"]}</p><p>{e(f["line"])}</p><ul class="here__k">' + ''.join(f'<li>{e(x)}</li>' for x in f['look'][:4]) + '</ul>', f'<button class="btn btn--b" type="button" data-do="play" data-slug="{s}">Play: {PLAY[s]}</button><button class="btn btn--m" type="button" data-do="{"real" if first else "inside"}" data-slug="{s}">See the real one</button>' + lk(f'work/{s}.html', 'Full project page', 'btn btn--w'))
rows = lambda xs: '<ul class="here__l">' + ''.join(f'<li><a href="{h}"><strong>{e(a)}</strong><span>{e(b)}</span></a></li>' for h, a, b in xs) + '</ul>'
here += spot('services', 'Services', '', '<h2>How an office gets built</h2><p>Seven stages, from strategy to the keys. The pavilion beside you goes up one stage with each passenger you bring.</p>' + rows((f'services/{x["slug"]}.html', x['name'], x['line']) for x in C.SERVICES), lk('services.html', 'All services'))
here += spot('studio', 'Studio', thumb('people-zyeta-bangalore'), f'<h2>Architects, engineers and builders, together</h2><p>One team runs the whole project, from strategy to the keys. Find it in {len(C.OFFICES)} cities, from {C.OFFICES[0][0]} to {C.OFFICES[-1][0]}.</p>', lk('studio.html', 'Meet the studio') + lk('studio.html#sh-h', 'Find a city', 'btn btn--w'))
here += spot('insights', 'Insights', '', '<h2>Posted on the wall</h2><p>The latest from Zyeta. Each opens on zyeta.com.</p>' + rows((u, t, f"{dict(Blog='Article').get(c, c)}, {d}") for c, d, t, im, u in C.INSIGHTS[:4]), lk('insights.html', 'Everything on the wall'))
here += spot('careers', 'Careers', thumb('people-zyeta-employes'), '<h2>Your commute should be worth it too</h2><p>Zyeta is designers, architects, engineers and technologists, from concept through completion.</p>', lk('careers.html', 'What it is like') + lk('https://www.linkedin.com/company/9431681/jobs/', 'Open roles', 'btn btn--w'))
here += spot('contact', 'Start a brief', '', '<h2>Start a brief over chai</h2><p>Two numbers are enough to begin.</p><form class="here__f" action="contact.html"><label>People<input type="number" name="people" inputmode="numeric" min="1" max="99999" value="180"></label><label>Square feet<input type="number" name="area" inputmode="numeric" min="1" max="9999999" step="any" value="24000"></label><button class="btn btn--m" type="submit">Carry on with the brief</button></form>', lk('tel:+916364599441', 'Call +91 63645 99441', 'btn btn--w'))
drive = [('work', 'Work', 'work.html'), ('services', 'Services', 'services.html'), ('studio', 'Studio', 'studio.html'), ('insights', 'Insights', 'insights.html'), ('careers', 'Careers', 'careers.html')]
bar = ''.join(f'<li><a href="{h}" data-go="{k}">{t}</a></li>' for k, t, h in drive)
stages = [[n, x, SAY[n]] for n, x in C3.STEPS[1:]]
facts_js = json.dumps(dict(stages=stages, numbers=[f"{a}{b} {n[0].lower() + n[1:]}." if not c else f"{c}{a} {n[0].lower() + n[1:]}." for a, b, c, n in C.NUMBERS]), ensure_ascii=False).replace('</', '<\\/')
peeks = ''
for s in order[1:]:
    f = F[s]
    peeks += f'''<dialog class="sheet" id="p-{s}" data-name="{e(f['name'])}, {e(f['city'])}" aria-labelledby="t-{s}"><button class="sheet__x btn btn--w" type="button" data-do="close">Back to driving</button>
<h2 id="t-{s}">{e(f['idea'])}</h2><p class="lead">{e(f['line'])}</p><dl class="facts">{''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>' for a, b in f['facts'])}</dl>
<div class="rls"><figure class="rl rl--full">{pic(f['hero'], f"{f['name']}, {f['city']}")}</figure>{''.join(f'<figure class="rl rl--{k}">{pic(n, a)}<figcaption>{e(a)}</figcaption></figure>' for n, k, a in f['gal'])}</div>
<p class="sheet__f"><a class="btn btn--m" href="work/{s}.html">Read the project</a><button class="btn btn--w" type="button" data-do="close">Back to driving</button></p></dialog>
'''
out = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Worth the commute: drive an auto to five Zyeta offices</title>
<meta name="description" content="Drive an auto-rickshaw through Bengaluru and wake the city up, one passenger at a time. Or go straight to the offices Zyeta designed and built."><meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="#1B2340">
<link rel="preload" as="font" href="../fonts/baloo-2.woff2" type="font/woff2" crossorigin><link rel="preload" as="font" href="../fonts/anek-latin.woff2" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/play.css"><style>@view-transition{{navigation:auto}}</style>
</head>
<body>
<a class="skip" href="#work">Skip the game and see the work</a>
<header class="top"><p class="top__a"><a class="top__z" href="index.html">Zyeta</a><span class="top__n">Design concept, not the official Zyeta website</span></p>
<nav class="top__r" aria-label="Main"><ul class="bar__l">{bar}</ul><a class="btn btn--b" href="contact.html" data-go="contact">Start a brief</a><button class="btn btn--i" type="button" data-do="menu" aria-haspopup="dialog">Menu</button></nav></header>
<main>
<section class="stage" id="stage" aria-label="The game">
<picture class="poster"><source media="(max-aspect-ratio: 4/5)" srcset="assets/poster-tall.webp"><img src="assets/poster.webp" width="1600" height="900" alt="" fetchpriority="high"></picture>
<canvas id="gl" tabindex="-1" aria-label="The city. Drive with the arrow keys, or press and drag."></canvas>
<div class="title"><h1>Worth the commute</h1><p>The city is still half asleep. Scroll to ride through it, or take the handlebars yourself. Every stop is part of Zyeta.</p>
<button class="go" id="start" type="button" hidden><i></i><b>Start driving</b></button><a class="title__s" href="#work" data-do="work">See the work without driving</a><p class="title__w" data-wx hidden></p><p class="title__m" id="mine" role="status" hidden></p><p class="title__f" id="fail" hidden>The game could not start on this device. Every project is below.</p></div>
<div class="pins" id="pins"></div>
<div class="mates" id="names" aria-hidden="true"></div><p class="count" id="count" role="status"></p>
<div class="dock"><ul class="mlog" id="mlog" role="log" aria-label="Messages"></ul><div class="chat"><button class="chat__b" id="together" type="button" data-do="mates"><span>Play together</span></button><button class="chat__b chat__on" id="saybtn" type="button" data-do="chat">Say</button><button class="chat__b chat__on" id="talk" type="button">Hold to talk</button></div><button class="next next--phone" id="phone" type="button" data-do="project" hidden>The phone is ringing</button><div class="proj" id="proj"><p class="proj__t"><b id="clock"></b><button class="btn btn--b" id="ritu" type="button" data-do="ritu" hidden>Show Ritu</button><button class="btn btn--g" type="button" data-do="project-off">Stop</button></p></div><button class="next" id="next-stop" type="button">Next stop: <b></b></button>
<p class="task" id="task" role="status" aria-hidden="true"><span></span><b class="pips" id="pips" role="img" hidden><i></i><i></i><i></i><i></i><i></i><i></i><i></i></b></p></div>
<div class="city" id="city"><button class="map" id="mini" type="button" data-do="map" aria-haspopup="dialog" aria-label="Open the map"><canvas width="176" height="150" aria-hidden="true"></canvas></button>
<div class="city__b"><button class="sky" id="sky" type="button" aria-expanded="false" aria-controls="skyp" aria-label="Weather">{"".join(f'<i data-k="{k}">{ico(k)}</i>' for k in ("live", "sunny", "cloudy", "rain"))}<span></span></button><button class="sky sky--n" id="night" type="button" role="switch" aria-checked="false" aria-label="Night"><i class="on">{ico("night")}</i></button></div>
<fieldset class="skyp" id="skyp" hidden><legend>Weather</legend>{quick}</fieldset></div>
<div class="card" id="card" role="status" aria-hidden="true"><small></small><strong></strong><p></p></div>
<aside class="here" id="here" aria-hidden="true" inert><button class="btn btn--w here__x" type="button" data-do="here-off">Close</button>{here}<p class="here__n"><button class="btn btn--w here__m" type="button" data-do="more" aria-expanded="false">More</button><button class="btn btn--i" type="button" data-do="drive-on">Drive on</button></p></aside>
<p class="hint" id="hint" role="status" aria-hidden="true"></p>
<p class="say" id="say" role="status" aria-hidden="true"></p>
<p class="vh" id="status" role="status"></p>
<div class="ctl"><button class="horn horn--b" id="brake" type="button">Brake</button><button class="horn" id="horn" type="button">Horn</button></div>
<div class="stick" id="stick" aria-hidden="true"><i></i></div>
<div class="toy" id="toy" aria-hidden="true" inert><div class="gm" id="gm"><div class="gm__h"><strong class="gm__n"></strong><span data-n></span><span data-t></span><button class="btn btn--g" type="button" data-do="end">Leave</button></div><p class="gm__l" role="status"></p><div class="gm__s"></div><div class="gm__b"></div></div>
<div class="after" id="after" hidden><b class="stars" role="img"></b><strong></strong><small></small><p></p><ol class="rivals" hidden></ol><div><button class="btn btn--b" id="again" type="button" data-do="again">Play again</button><button class="btn btn--m" id="next" type="button" data-do="real">See the real office</button><button class="btn btn--g" type="button" data-do="end">Back to driving</button></div></div></div>
<div class="snap"><button class="btn btn--m" type="button" data-do="snap">Save the picture</button><button class="btn btn--w" type="button" data-do="photo-off">Back to driving</button></div>
</section>
<section class="work" id="work" tabindex="-1"><h2>Five offices people travel to</h2><p class="lead">Nobody crosses a city for a desk. They cross it for a place. Zyeta designed and built these five in Bengaluru and Hyderabad.</p><ol class="wks">{work}</ol></section>
<section class="serv"><h2>What Zyeta does</h2><ul>{serv}</ul><p class="serv__c"><a class="btn btn--m" href="contact.html">Start a brief</a><a class="btn btn--w can" href="#stage" data-do="top">Back to the auto</a></p></section>
</main>
<footer class="foot"><p>An unofficial design concept. The city is a model. Project photographs are of the real offices. Weather by <a href="https://open-meteo.com/">Open-Meteo</a>.</p><p><a href="studio.html">Studio</a><a href="insights.html">Insights</a><a href="careers.html">Careers</a><a href="contact.html">Contact</a></p></footer>
<dialog class="sheet" id="real" aria-labelledby="real-t"><button class="sheet__x btn btn--w" type="button" data-do="close">Back to the street</button>
<h2 id="real-t">{e(s1['idea'])}</h2><p class="lead">{e(s1['line'])}</p><dl class="facts">{facts}</dl>
<div class="rls"><figure class="rl rl--full">{pic(s1['hero'], 'The real floor: a red spiral slide, ring swings and a seesaw beside deep planting')}<figcaption>The real floor: a red spiral slide, ring swings and a seesaw beside deep planting</figcaption></figure>{real}</div>
<p class="sheet__f"><a class="btn btn--m" href="work/seven-eleven-bengaluru.html">Read the project</a><button class="btn btn--w" type="button" data-do="close">Back to the street</button></p></dialog>
{peeks}<dialog class="sheet sheet--s" id="keys" aria-labelledby="keys-t"><h2 id="keys-t">The keys are yours</h2><p class="lead">You drove seven stages of a Zyeta project to the park, and the office is open. {e(T['Handover'])}</p><p class="sheet__f"><a class="btn btn--m" href="contact.html">Start a brief</a><button class="btn btn--w" type="button" data-do="close">Keep driving</button></p></dialog>
<script type="application/json" id="facts">{facts_js}</script>
<dialog class="menu mt" id="mates" aria-labelledby="mates-t"><div class="menu__h"><h2 id="mates-t">Drive together</h2><button class="btn btn--w" type="button" data-do="close">Close</button></div>
<form class="mt__f" id="mates-f"><label>Your name<input name="name" maxlength="16" autocomplete="nickname" placeholder="Someone" required></label><button class="btn btn--m" type="submit"><span class="mt__new">Start a room</span><span class="mt__join">Join the room</span></button></form>
<div class="mt__in"><p>Send this link to up to seven people. They land in your street.</p><div class="mt__l"><input id="mates-l" readonly aria-label="Invitation link"><button class="btn btn--b" type="button" data-do="invite">Share the link</button></div><ul class="mt__p" id="mates-p"></ul><p class="mt__a"><button class="btn btn--m" type="button" data-do="race">Race to the slide</button><button class="btn btn--w" type="button" data-do="unmate">Leave the room</button></p></div>
<p class="mt__s" role="status" id="mates-s"></p><p class="mt__n">Only people with your link can join. Your browsers connect directly, so people in the room could see your network address. The microphone is off until you hold the talk button.</p></dialog>
<dialog class="menu mt" id="chat" aria-labelledby="chat-t"><div class="menu__h"><h2 id="chat-t">Say something</h2><button class="btn btn--w" type="button" data-do="close">Close</button></div><p class="mt__q">{"".join(f'<button class="btn btn--w" type="button" data-say>{q}</button>' for q in ("Follow me", "Wait for me", "Which office next?", "Nice one", "Mind the cow", "Chai?"))}</p><form class="mt__f" id="chat-f"><label>Message<input name="t" maxlength="120" autocomplete="off"></label><button class="btn btn--m" type="submit">Send</button></form></dialog>
<dialog class="menu atlas" id="atlas" aria-labelledby="atlas-t"><div class="menu__h"><h2 id="atlas-t">The city</h2><button class="btn btn--w" type="button" data-do="close">Close</button></div><p class="atlas__p">Choose a place to go there.</p>
<div class="atlas__m" id="big"><canvas width="720" height="627" aria-hidden="true"></canvas></div><ul class="atlas__k" aria-hidden="true"><li class="k-me">You</li><li class="k-next">Next stop</li><li class="k-of">An office</li><li class="k-pl">Part of the site</li><li class="k-who">Passenger</li></ul></dialog>
<dialog class="menu" id="menu" aria-labelledby="menu-t"><div class="menu__h"><h2 id="menu-t">Menu</h2><button class="btn btn--w" type="button" data-do="close">Close</button></div>
<p class="menu__s" role="status"></p><div class="menu__b"><div><ul class="menu__l">{bar}<li><a href="contact.html" data-go="contact">Start a brief</a></li></ul><p class="menu__g menu__o">{"".join(f'<button class="btn btn--w" type="button" data-go="{s}">{e(F[s]["name"])}</button>' for s in order)}</p><p class="menu__n"><span class="menu__g">Choosing a place drives you there. </span><a href="#work" data-do="work">See the work without driving</a></p></div>
<div class="menu__g"><fieldset class="plays"><legend>With friends</legend><button class="btn btn--m" type="button" data-do="mates">Play together</button></fieldset><fieldset class="plays"><legend>Run a project</legend><button class="btn btn--m" type="button" data-do="project">Take the first call</button></fieldset><fieldset class="plays"><legend>Play a game</legend>{"".join(f'<button class="btn btn--b" type="button" data-do="play" data-slug="{s}">{PLAY[s]}</button>' for s in order)}</fieldset>
<fieldset class="skies" id="cars" hidden><legend>Drive</legend><label><input type="radio" name="car" value="car"><span>Your car</span></label><label><input type="radio" name="car" value="auto"><span>The auto</span></label><p class="menu__n">Your car opens on this device only. Keep your link to yourself. <button class="plain" type="button" data-do="forget">Remove it from this device</button></p></fieldset><fieldset id="paints"><legend>Paint the auto</legend>{paints}</fieldset>
<fieldset class="skies" id="skies"><legend>Weather</legend>{skies}</fieldset><fieldset class="skies" id="times"><legend>Time of day</legend>{times}</fieldset><p class="menu__w" data-wx hidden></p>
<p class="menu__k"><button class="btn btn--w" type="button" data-do="photo">Take a postcard</button><button class="btn btn--w" type="button" data-do="sound" aria-pressed="true">Sound</button><button class="btn btn--w" type="button" data-do="reset">Start again</button></p>
<p class="menu__n">Scroll to ride from place to place. Or drive: W A S D or the arrow keys, Space to brake, H for the horn, N for the next stop, M for the map. In a room, hold T to talk and press C to write. On a touch screen, press anywhere and push, or tap a place.</p></div></div></dialog>
<script type="module" src="js/play.js"></script>
</body>
</html>
'''
open(f'{H}/../index.html', 'w').write(out)
print('index.html', len(out))
