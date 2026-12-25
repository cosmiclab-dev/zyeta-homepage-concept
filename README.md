# Zyeta website concept

A design concept for a new Zyeta website. It is not the official Zyeta website: a label on every screen says so, the contact form sends nothing, and articles open on zyeta.com.

Live: https://cosmiclab-dev.github.io/zyeta-homepage-concept/

## Pages
- Home: thirteen scroll-driven scenes, from the photo globe to the 3D office floor that builds itself.
- Work, plus a page for each of five projects (LinkedIn, IFF, two for 7-Eleven, TDCX).
- Services, plus a page for each of the six services.
- Studio, Insights, Careers, Contact.

## How it is built
- Static HTML, CSS and JavaScript; no build step is needed to view it.
- `build/build.py` generates the inner pages from `build/content.py` and keeps the navigation and footer of `index.html` in sync. After changing content, run `python3 build/build.py`.
- Motion: GSAP (ScrollTrigger, SplitText, CustomEase), Lenis smooth scroll, Three.js for the globe and the fit-out model.
- `js/shared.js`: page transitions, cursor labels, navigation, menu. `js/page.js`: inner-page motion. `js/app.js`: home.
- Content is from zyeta.com and the earlier demo site. Reduced motion gives a still, fully readable site.

## Versions
- **Version 1** is the site at the root of this repo.
- **Version 3, "The line"**, is in `v3/`. Drag one line across any floor to see it drawn or built. See `v3/README.md`.
- **Version 2, "Blue hour"**, is in `v2/`. The site is a building at dusk: every lit window is a real project, and the page rides down through its levels. It has its own CSS and JavaScript, and shares `media/`, `vendor/` and `build/content.py` with version 1.

After changing content, run both builds (version 2 needs Pillow):

    python3 build/build.py
    python3 v2/build/build.py

To view either version locally, run `python3 -m http.server` from the repo root and open `/` or `/v2/`.
