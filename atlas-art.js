import { surfaceOf } from './atlas-optics.js';

export const px = (x) => 60 + 72 * x,
  py = (y) => 59 + 72 * y;
export const coord = (p) => String.fromCharCode(65 + p.x) + (p.y + 1);
const mint = '#b3dbcc',
  amber = '#f6c67c',
  coral = '#edaf98';
const line = (x1, y1, x2, y2, stroke, extra = '') =>
  `<line ${extra} x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}"/>`;

export function backdrop(rotation = 0) {
  let seed = 524331;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  let art = '';
  for (let i = 0; i < 690; i++) {
    const x = rand() * 768,
      y = rand() * 550,
      r = 0.28 + rand() ** 3 * 1.04;
    art += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" opacity="${(0.13 + rand() * 0.45).toFixed(2)}" fill="#d7e3dc"/>`;
  }
  // A graduated celestial globe engraved into the back plate.
  art +=
    '<g transform="translate(561 157) rotate(-27)" fill="none" stroke="#a0baaf" stroke-width=".7" opacity=".16">';
  for (const r of [98, 140, 146, 197, 204, 265])
    art += `<circle r="${r}" stroke-dasharray="${r === 197 ? '1 7' : 'none'}"/>`;
  for (const rx of [38, 83, 117]) art += `<ellipse rx="${rx}" ry="140"/>`;
  for (const y of [-82, -43, 0, 43, 82])
    art += `<path d="M${-Math.sqrt(140 ** 2 - y ** 2)} ${y} Q0 ${y + 26} ${Math.sqrt(140 ** 2 - y ** 2)} ${y}"/>`;
  for (let n = 0; n < 180; n++)
    art += `<path transform="rotate(${2 * n})" d="M0 -146v${n % 5 === 0 ? -6 : -2}"/>`;
  art += '</g>';
  const constellations = [
    [
      [40, 118],
      [81, 84],
      [113, 92],
      [148, 55],
      [172, 59],
    ],
    [
      [80, 466],
      [127, 447],
      [159, 467],
      [199, 441],
      [183, 422],
    ],
    [
      [574, 437],
      [604, 401],
      [667, 426],
      [692, 414],
      [720, 449],
    ],
  ];
  for (const points of constellations) {
    art += `<polyline points="${points.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#aebfb0" opacity=".19"/>`;
    for (const [x, y] of points)
      art += `<path transform="translate(${x} ${y})" d="M0 -3.7L.8 -1 3.7 0 .8 1 0 3.7 -.8 1 -3.7 0 -.8 -1Z" fill="#a9b9ad" opacity=".7"/>`;
  }
  art += '<g stroke="#91aca5" opacity=".22" stroke-width=".65">';
  for (let x = 0; x < 10; x++)
    for (let y = 0; y < 7; y++) art += `<path d="M${px(x) - 3} ${py(y)}h6m-3 -3v6"/>`;
  art +=
    '</g><rect x="24" y="23" width="720" height="504" rx="2" fill="none" stroke="#6f8580" opacity=".45"/>';
  for (let x = 0; x < 10; x++)
    art += `<text transform="rotate(${-rotation} ${px(x)} 12)" x="${px(x)}" y="16" fill="#99aaa1" font-size="9" text-anchor="middle">${String.fromCharCode(65 + x)}</text>`;
  for (let y = 0; y < 7; y++)
    art += `<text transform="rotate(${-rotation} 12 ${py(y)})" x="12" y="${py(y) + 3}" fill="#99aaa1" font-size="9" text-anchor="middle">${y + 1}</text>`;
  return art;
}

export function glyph(p, angle = 0, lit = false) {
  if (p.kind === 'mirror')
    return `<circle r="15" fill="#172b2d" stroke="#65827d"/><g transform="rotate(${angle})"><rect x="-23" y="-4" width="46" height="8" rx="2" fill="url(#silver)" stroke="#b2d9c8"/><path d="M-20 -3h40" stroke="#edf8e8" stroke-width="1.6"/><circle cx="-21" r="3.3" fill="#ebfff3" stroke="#548376"/><circle cx="21" r="3.3" fill="#ebfff3" stroke="#548376"/><circle r="2" fill="#436959"/></g>`;
  if (p.kind === 'source')
    return `<circle r="36" fill="url(#lampHalo)"/><circle r="19" fill="#2f3028" stroke="#c49b63"/><circle r="15.5" fill="none" stroke="#6d5e46"/><g transform="rotate(${p.heading * 45})"><path d="M16 -6h8v12h-8" fill="#bd9153" stroke="#efc583"/><circle r="10" fill="url(#lamp)"/><path d="M-3 -5l7 5-7 5" fill="none" stroke="#805834" stroke-width="2"/></g>`;
  if (p.kind === 'receiver') {
    const tint = p.band === 'blue' ? '#9ed9ff' : p.band === 'amber' ? amber : coral;
    const mark =
      p.band === 'blue'
        ? 'M3 -7A7 7 0 1 0 7 4A7 7 0 0 1 3 -7Z'
        : p.band === 'amber'
          ? 'M0 -8l2.6 5.4L8 0 2.6 2.6 0 8 -2.6 2.6 -8 0 -2.6 -2.6Z'
          : 'M0 -7l1.7 5.3L7 0 1.7 1.7 0 7 -1.7 1.7 -7 0 -1.7 -1.7Z';
    return `<circle r="20" fill="${lit ? tint : '#1d292d'}" stroke="${tint}" stroke-width="2"/><circle r="15" fill="none" stroke="${lit ? '#253438' : tint}" stroke-dasharray="2 4"/><path d="${mark}" fill="${lit ? '#172d34' : tint}"/>`;
  }
  if (p.kind === 'splitter')
    return `<g transform="rotate(${angle})"><path d="M0 -19L20 0 0 19 -20 0Z" stroke="#b7a3dd" stroke-width="1.5" fill="#403950"/>${p.prism ? '<path d="M0 -18L19 0h-38Z" fill="#af8556"/><path d="M0 18L19 0h-38Z" fill="#5888a4"/>' : ''}<path d="M0 -19L-8 0 0 19 8 0Z" fill="#8d78ac" opacity=".5"/><path d="M-20 0h40" stroke="#eee1ff" stroke-width="3"/></g>`;
  if (p.kind === 'relay')
    return `<path d="M0 -15L15 0 0 15 -15 0Z" fill="${lit ? '#d3ac63' : '#233639'}" stroke="${lit ? amber : '#a7ccc8'}" stroke-width="2"/><path d="M0 -8L8 0 0 8 -8 0Z" fill="none" stroke="${lit ? '#382d27' : '#8eaaa9'}"/>`;
  return '<path d="M-13 -17h26l4 4v26l-4 4h-26l-4-4v-26Z" fill="#243337" stroke="#728080"/><rect x="-13" y="-13" width="26" height="26" fill="url(#engrave)"/>';
}

export function shaftLines(board, selected) {
  const p = board.pieces[selected];
  return board.pieces
    .filter((other) => other !== p && other.group === p.group)
    .map((other) =>
      line(px(p.x), py(p.y), px(other.x), py(other.y), '#b5a3dd', 'stroke-dasharray="2 7" opacity=".7"'),
    )
    .join('');
}

export function boardPiece(p, i, board, turns, trace, selected, aiming = false, rotation = 0) {
  const at = `transform="translate(${px(p.x)} ${py(p.y)})"`;
  const angle = p.angle === undefined ? 0 : surfaceOf(p, turns);
  if (!Number.isInteger(p.group))
    return `<g ${at}><title>${p.band ?? ''} ${p.prism ? 'color prism' : p.kind} ${coord(p)}</title>${glyph(p, angle, trace.lit.has(i))}</g>`;
  const screenAngle = (Math.round((angle + rotation) * 10) / 10) % 180;
  const linked = board.pieces.some((other) => other !== p && other.group === p.group);
  const partner = linked && board.pieces[selected].group === p.group;
  const letter = String.fromCharCode(65 + p.group);
  const mark = linked
    ? `<text transform="rotate(${-rotation})" y="29" text-anchor="middle" font-size="11" font-weight="bold" stroke="#19242a" stroke-width="3" paint-order="stroke" fill="#dcc8ff">${letter}${p.gear === -1 ? '−' : '+'}</text>`
    : '';
  const bearing =
    p.kind === 'splitter' ? '<circle r="25" fill="none" stroke="#c3b2d8" stroke-dasharray="2 4"/>' : '';
  const ring =
    i === selected || partner
      ? `<circle r="28" fill="none" stroke="${partner ? '#ccace7' : mint}" opacity=".8" stroke-dasharray="14 3 2 3"/>`
      : bearing;
  const readout = aiming
    ? `<g pointer-events="none"><path transform="rotate(${angle})" d="M0 -30v60" stroke="#cbdaae" opacity=".8" stroke-dasharray="2 4"/><g transform="rotate(${-rotation}) translate(0 ${(rotation ? p.x : p.y) === 0 ? 33 : -32})"><rect x="-22" y="-9" width="44" height="16" rx="4" fill="#0d1b1e" stroke="#60756a"/><text text-anchor="middle" y="3" font-size="11" fill="#f6e0aa">${screenAngle}°</text></g></g>`
    : '';
  return `<g ${at} class="turnable" role="button" tabindex="0" data-piece="${i}" aria-label="${p.kind} ${coord(p)}, ${screenAngle} degrees${linked ? ', linked shaft ' + letter : ''}. Drag to aim. Arrow keys fine-tune." aria-pressed="${i === selected}"><circle class="grip" r="33"/>${ring}${glyph(p, angle)}${mark}${readout}</g>`;
}

export function beamArt(lines) {
  const palette = {
    source: ['#ffbe70', '#ffe2a6'],
    amber: ['#f4a64a', '#ffd08a'],
    blue: ['#55a6ed', '#aff1ff'],
  };
  return Object.entries(palette)
    .map(([band, [glow, core]]) => {
      const path = lines
        .filter((l) => l.band === band)
        .map(({ from, hit }) => `M${px(from.x)} ${py(from.y)}L${px(hit.x)} ${py(hit.y)}`)
        .join('');
      if (!path) return '';
      return `<g data-band="${band}" fill="none" stroke-linecap="round"><path d="${path}" stroke="${glow}" stroke-width="8" opacity=".48" filter="url(#bloom)"/><path d="${path}" stroke="${core}" stroke-width="2.2"/><path d="${path}" class="rayflow" stroke="#fff" stroke-width="2.3" opacity=".75"/></g>`;
    })
    .join('');
}

export function dialArt(angle, kind = 'mirror') {
  let ticks = '';
  for (let i = 0; i < 24; i++)
    ticks += `<path transform="rotate(${i * 15})" d="M0 -31v${i % 3 === 0 ? 6 : 3}" stroke="${i % 3 === 0 ? '#a5bab0' : '#5c7771'}"/>`;
  return `<g transform="translate(58 39)"><circle r="36" fill="#172526" stroke="#4b605a"/><circle r="32" fill="none" stroke="#394e49"/>${ticks}<path d="M-25 0h50M0 -24v48" stroke="#42534f" stroke-dasharray="2 4"/>${glyph({ kind }, angle)}</g>`;
}
