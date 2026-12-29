# The pages around the game

One town, one road. Work, Services, Studio, Insights, Careers and Contact live in `v4/play/` beside the game and are places in the same city. The first version of these pages stays in `v4/` as it was.

- Each page opens on a view taken from inside the game, in the light Bengaluru has now (sun, cloud or night, with rain when it rains). A sky chosen in the game carries over.
- Work: scrolling drives the game's auto along a road through the five projects. Photographs wake as it arrives.
- Projects: photographs open from where they hang. "Drive there in the game" starts the game at that stop (`index.html?at=slug`).
- Services: the pavilion from the park, live in 3D, builds up to the last stage a service reaches.
- Studio: twelve shops with shutters that follow each city's clock.
- Insights: posters that move to their new places when filtered.
- Contact: a meter that reads the brief back and works out the floor for each person. Nothing is sent.

Files: `build/pages.py` writes the pages, `src/site.js` and `src/turn.js` are the behaviour, `css/pages.css` the look. `build/scenes.js` then `build/scenes.py` retake the pictures after the city changes. Tests: `node build/test.js URL site`.

Everything reads without JavaScript, works by keyboard, and stands still when less motion is asked for.
