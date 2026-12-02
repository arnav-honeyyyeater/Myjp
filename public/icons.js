/* Local outline icons, drawn on a 24 pixel grid. */
const glyphs = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16"/>',
  book: '<path d="M12 6C8 3.5 5.5 3.5 2.5 4.5v14c3-1 5.5-1 9.5 1.5 4-2.5 6.5-2.5 9.5-1.5v-14C18.5 3.5 16 3.5 12 6Zm0 0v14"/>',
  cards:
    '<rect x="7" y="6" width="13" height="15" rx="2"/><path d="m4 15-1.2-11A1.8 1.8 0 0 1 4.5 2l10-1M11 11h5m-5 4h3"/>',
  bell: '<path d="M5 16c1.8-2.2 2-3.8 2-7a5 5 0 0 1 10 0c0 3.2.2 4.8 2 7l.8 1H4.2ZM10 20a2.4 2.4 0 0 0 4 0"/>',
  flame:
    '<path d="M13.7 2c.7 5.7-4 6.7-3.5 10.2-1.9-.9-2.4-2.9-2.2-4.2-3.7 3.7-4.8 6.8-2.7 10.2C8 22.5 15.1 23 18.2 18.5c3.1-4.4-.1-9.1-2.5-11.2.4 2.6-.5 3.8-1.2 4.2C16.3 7 15.5 4.5 13.7 2Z"/>',
  play: '<path d="m8 4 12 8-12 8Z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  list: '<path d="m3 6 1.4 1.4L7 4.8m3.5 1.6h9M3 12l1.4 1.4L7 10.8m3.5 1.6h9M3 18l1.4 1.4L7 16.8m3.5 1.6h9"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  headphones:
    '<path d="M3.5 14v-2.5a8.5 8.5 0 0 1 17 0V14"/><rect x="3" y="12" width="4.5" height="8" rx="2.1"/><rect x="16.5" y="12" width="4.5" height="8" rx="2.1"/>',
  external:
    '<path d="M13 4h7v7m-1-6-9 9M9 6H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/>',
  arrow: '<path d="M5 12h14m-5-5 5 5-5 5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  pencil: '<path d="m14 5 5 5M4 20l4.5-1 12-12a2 2 0 0 0-4.5-4.5l-12 12Z"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  minus: '<path d="M5 12h14"/>',
  plus: '<path d="M5 12h14m-7-7v14"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  volume:
    '<path d="m3 9 5 0 5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  flag: '<path d="M5 21V4c5-4 9 4 15 0v11c-6 4-10-4-15 0"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  moon: '<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8Zm-9 10 9 5 9-5m-18 5 9 5 9-5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  repeat:
    '<path d="m17 2 4 4-4 4M3 11a5 5 0 0 1 5-5h12M7 22l-4-4 4-4m14-1a5 5 0 0 1-5 5H4"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  leaf: '<path d="M20 3C6 3 1 10 5 17s17 7 15-14ZM5 20l10-12"/>',
  rotate: '<path d="M3 10a9 9 0 1 1 .6 6M3 4v6h6"/>',
};
function icon(name, size = 20) {
  return (
    '<svg class="icon" aria-hidden="true" height="' +
    size +
    '" width="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    (glyphs[name] || "") +
    "</svg>"
  );
}
