// Small drawings used as labels in the games.
const S = (d, x = '') => `<svg viewBox="0 0 48 48" aria-hidden="true"${x}>${d}</svg>`;
export const ICON = {
  cup: S('<path d="M27 4l-4 14" stroke="#1E9E5A" stroke-width="4" stroke-linecap="round"/><path d="M11 17h26l-4 27H15z" fill="#E8412F"/><path d="M10 13h28v6H10z" rx="3" fill="#F6F1E6" stroke="#1b2030" stroke-opacity=".25"/>'),
  crisps: S('<path d="M12 5l3 3 3-3 3 3 3-3 3 3 3-3 3 3 3-3v38l-3-3-3 3-3-3-3 3-3-3-3 3-3-3-3 3z" fill="#F2A51A"/><circle cx="24" cy="24" r="8" fill="#C9302B"/>'),
  bun: S('<path d="M5 28C5 15 14 9 24 9s19 6 19 19z" fill="#D08A3E"/><path d="M4 28h40v5H4z" fill="#6FA83F"/><path d="M5 33h38c0 5-4 8-9 8H14c-5 0-9-3-9-8z" fill="#C07A32"/><g fill="#F6E7C2"><circle cx="17" cy="18" r="1.8"/><circle cx="26" cy="15" r="1.8"/><circle cx="33" cy="21" r="1.8"/></g>'),
  coffee: S('<path d="M13 14h22l-3 30H16z" fill="#F6F1E6" stroke="#1b2030" stroke-opacity=".25"/><path d="M14.500 24h19l-1.200 12H15.700z" fill="#6B4226"/><path d="M11 8h26v7H11z" fill="#2A2D30"/>'),
  music: S('<path d="M18 36V10l20-4v26" fill="none" stroke="#C9302B" stroke-width="5"/><ellipse cx="13" cy="37" rx="7" ry="5.500" fill="#C9302B"/><ellipse cx="33" cy="33" rx="7" ry="5.500" fill="#C9302B"/>'), cricket: S('<path d="M30 4l8 6-19 27-8-5z" fill="#C99A64"/><path d="M12 33l6 4-4 7-6-4z" fill="#2A2D30"/><circle cx="37" cy="36" r="7" fill="#C9302B"/>'),
  plants: S('<path d="M24 26V12" stroke="#2F6B34" stroke-width="4"/><path d="M24 20C12 20 9 12 9 7c11 0 15 5 15 13zm0-3c0-9 6-13 15-13 0 8-4 13-15 13z" fill="#4F9A45"/><path d="M12 27h24l-4 17H16z" fill="#C2653A"/>'), books: S('<path d="M7 9h9v32H7z" fill="#1F5FA8"/><path d="M17 5h9v36h-9z" fill="#F2A51A"/><path d="M28 11l8-3 10 30-8 3z" fill="#0B6B43"/>'),
  call: S('<path d="M8 27v-4C8 13 15 7 24 7s16 6 16 16v4" fill="none" stroke="currentColor" stroke-width="5"/><rect x="4" y="25" width="10" height="15" rx="5" fill="currentColor"/><rect x="34" y="25" width="10" height="15" rx="5" fill="currentColor"/>'),
};
