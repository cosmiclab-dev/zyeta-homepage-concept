// Which photograph sits behind which window. Row 0 is the top floor. Every one is a project with its own page.
const L = 'linkedinbengaluruworkplacedesign-', I = 'iffhyderabad-', S = '7elevenbengaluru-', C = '7elevenphase2-', T = 'tdcxasiasleadingdigitaltransformat-';
const info = [[L, 'LinkedIn, Bengaluru', 'linkedin-bengaluru'], [I, 'IFF, Hyderabad', 'iff-hyderabad'], [S, '7-Eleven, Bengaluru', 'seven-eleven-bengaluru'], [C, '7-Eleven phase 2, Bengaluru', 'seven-eleven-phase-2'], [T, 'TDCX, Hyderabad', 'tdcx-hyderabad']];
const r = (img, on = true) => { const f = info.find((x) => img.startsWith(x[0])); return { img, on, cap: f[1], href: `work/${f[2]}.html` }; };
const X = false; // nobody home yet: lights up when you pass over it
export const TARGET = [1, 4];
export const ROOMS = [
  [r(I + 5), r(C + 3), r(L + 2), r(I + 2), r(S + 2), r(T + 2), r(I + 6)],
  [r(T + 3), r(L + 5, X), r(S + 1), r(I + 7), r(L + 1), r(C + 1), r(L + 4, X)],
  [r(L + 3), r(I + 4), r(C + 5), r(T + 1), r(I + 3), r(S + 5), r(I + 1)],
  [r(S + 4), r(L + 6), r(T + 6, X), r(C + 2), r(T + 4), r(L + 5), r(S + 3)],
  [r(C + 6), r(T + 5), r(I + 2), r(S + 7), r(L + 2), r(C + 7, X), r(S + 6)],
  [r(I + 3), r(S + 3), r(L + 7), r(T + 1), r(C + 4), r(I + 6), r(T + 2)],
];
