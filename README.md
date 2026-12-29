# Zyeta website concepts

Design concepts for a new Zyeta website. None of them is the official Zyeta website: a label on every screen says so, the contact forms send nothing, and articles open on zyeta.com.

## See the concepts live
| Concept | Idea | Open it | Files |
|---|---|---|---|
| **4. Worth the commute** (latest) | Ride an auto-rickshaw through a toy India, from morning to night, and get off at five real offices | [Open version 4](https://cosmiclab-dev.github.io/zyeta-homepage-concept/v4/) | [`v4/`](v4/), [storyboard and design](v4/docs/DESIGN.md) |
| **4, the game** (in progress) | Drive the auto yourself through an open Bengaluru quarter under its real sky, and wake the city up. The first stretch is playable | [Play it](https://cosmiclab-dev.github.io/zyeta-homepage-concept/v4/play/) | [`v4/play/`](v4/play/), [design](v4/docs/GAME.md) |
| **3. The line** | Move one line across any floor: drawn on one side, built on the other | [Open version 3](https://cosmiclab-dev.github.io/zyeta-homepage-concept/v3/) | [`v3/`](v3/), [storyboard and design](v3/docs/DESIGN.md) |
| **2. Blue hour** | A building at dusk where every lit window is a real project | [Open version 2](https://cosmiclab-dev.github.io/zyeta-homepage-concept/v2/) | [`v2/`](v2/) |
| **1. The first concept** | Thirteen scroll-driven scenes, from a photo globe to a 3D office floor | [Open version 1](https://cosmiclab-dev.github.io/zyeta-homepage-concept/) | repo root |

## Version 1: pages
- Home: thirteen scroll-driven scenes, from the photo globe to the 3D office floor that builds itself.
- Work, plus a page for each of five projects (LinkedIn, IFF, two for 7-Eleven, TDCX).
- Services, plus a page for each of the six services.
- Studio, Insights, Careers, Contact.

## Version 1: how it is built
- Static HTML, CSS and JavaScript; no build step is needed to view it.
- `build/build.py` generates the inner pages from `build/content.py` and keeps the navigation and footer of `index.html` in sync. After changing content, run `python3 build/build.py`.
- Motion: GSAP (ScrollTrigger, SplitText, CustomEase), Lenis smooth scroll, Three.js for the globe and the fit-out model.
- `js/shared.js`: page transitions, cursor labels, navigation, menu. `js/page.js`: inner-page motion. `js/app.js`: home.
- Content is from zyeta.com and the earlier demo site. Reduced motion gives a still, fully readable site.

## Building
All versions share the photographs in `media/`, the libraries in `vendor/` and the words in `build/content.py`. After changing content, run every build (versions 2, 3 and 4 need Pillow):

    python3 build/build.py
    python3 v2/build/build.py
    python3 v3/build/build.py
    python3 v4/build/build.py

Versions 3 and 4 also have a 3D bundle: see [`v3/README.md`](v3/README.md) and [`v4/README.md`](v4/README.md).

To view the concepts locally, run `python3 -m http.server` from the repo root and open `/`, `/v2/`, `/v3/` or `/v4/`.
