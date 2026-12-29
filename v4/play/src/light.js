// Runs before anything is drawn: picks the picture that matches Bengaluru's light, or the sky chosen in the game.
import { sunHeight, lightFor } from './wx.js';
const read = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } }, root = document.documentElement;
const pick = (read(localStorage, 'zyeta-v4-play') || {}).sky, k = read(sessionStorage, 'zyeta-wx'), w = k && Date.now() - k.at < 12e5 ? k.w : { cloud: 0, rain: 0 };
root.dataset.light = pick && pick !== 'live' ? (pick === 'rain' ? 'cloudy' : pick) : { night: 'night', cloudy: 'cloudy', awake: 'sunny' }[lightFor({ ...w, night: sunHeight() < -3 })];
root.classList.add('js'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('motion');
