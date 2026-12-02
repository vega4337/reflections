import { layouts } from './atlas-layouts.js';
import { compile, illuminate, surfaceOf } from './atlas-optics.js';
import { normalizeAngle } from './optics.js';
import { px, py, backdrop, glyph, boardPiece, coord, shaftLines, beamArt } from './atlas-art.js';

const catalog = [
  [
    'First bearing',
    'Catch the light',
    'Tap a mirror, then slide to aim. Aim the amber beam at the sun and the blue beam at the crescent. Both must glow together.',
  ],
  [
    'The lantern eye',
    'Through the relay',
    'Steer the source into the prism, then fold its two branches past the stops. Keep the hollow relay and both receivers lit.',
  ],
  [
    'Counterweight',
    'Balance the pair',
    'Two mirrors share a shaft. Turn one and its partner turns the other way. Find the angle that serves both branches.',
  ],
  [
    'Binary star',
    'Divide the beam',
    'The violet splitter sends one ray straight through and one off its bright stripe. Light both receivers together.',
  ],
  [
    'The crossing',
    'Hold both paths',
    'A relay on the trunk feeds a splitter. Find the approach that sends both branches toward their receivers.',
  ],
  [
    'Tidal lock',
    'Share a shaft',
    'Mirrors with matching letters turn together. Select either one to reveal its partner before you rotate.',
  ],
  [
    'Parallax',
    'Read both branches',
    'A paired shaft and a relay share this chart. Watch the second mirror while you turn the first.',
  ],
  [
    'Triple transit',
    'Split the light twice',
    'Two splitters feed three receivers. Trace the shared stretch first, then work back along the individual branches.',
  ],
  [
    'Retrograde',
    'Reverse the gearing',
    'A plus and a minus on the same shaft turn in opposite directions. Both ends still obey the same reflection law.',
  ],
  [
    'Occultation',
    'Work past the stops',
    'The splitter with a turning ring can rotate. Its transmitted ray stays on course while its reflected branch turns with the splitter.',
  ],
  [
    'Syzygy',
    'Align three stars',
    'One splitter shares a shaft with a mirror. Aligning its reflected branch also changes the route at the other end of that shaft.',
  ],
  [
    'The long meridian',
    'Close the atlas',
    'Both splitters share a shaft. Rotate either to steer two reflected branches at once, then align the three geared mirror pairs.',
  ],
  [
    'Twin suns',
    'Divide both colors',
    'Two suns need amber and two crescents need blue. Follow each color from the prism to its own splitter. Those two splitters turn together.',
  ],
  [
    'Mutual eclipse',
    'Sight through the relays',
    'Each color has a relay on its way to a receiver. Use the diamonds to sight those paths, then follow the other two branches to their targets.',
  ],
  [
    'Libration',
    'Balance the forks',
    'The splitters at D2 and G4 turn in opposite directions. Trace the ray that goes straight through each one before aiming the reflected rays.',
  ],
  [
    'Amber cascade',
    'Find the third sun',
    'The relay at G5 sits between two amber splitters. Once it glows, follow its beam to the second splitter and use both rays to reach the remaining suns.',
  ],
  [
    'The lunar ladder',
    'Trace the three crescents',
    'Blue splits at C2 and again at C5. Turning C2 also moves the mirror at F2. Watch where that mirror sends the last blue branch.',
  ],
  [
    'Grand conjunction',
    'Hold ten targets',
    'Each color must reach three receivers. The first pair of forks turns together. The next pair turns in opposite directions. Use the four relays to track which paths hold.',
  ],
];
const chapters = [
  ['I', 'First light'],
  ['II', 'Divided light'],
  ['III', 'Orbital mechanics'],
  ['IV', 'Deep sky'],
  ['V', 'Double stars'],
  ['VI', 'Outer limits'],
];
const boardList = layouts.map(compile);
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const storageKey = 'reflections-meridian-atlas-v2';
let saved = { index: 0, logs: {}, bests: {} };
try {
  let raw = JSON.parse(localStorage.getItem(storageKey));
  if (!raw) {
    const old = JSON.parse(localStorage.getItem('reflections-meridian-atlas-v1'));
    if (old) {
      raw = { index: old.index, logs: {}, bests: {} };
      // The opening three plates have new optics. Later layouts retain their shafts.
      for (let i = 3; i < boardList.length; i++) {
        if (Array.isArray(old.logs?.[i]))
          raw.logs[i] = old.logs[i]
            .filter((m) => Array.isArray(m) && [1, -1].includes(m[1]))
            .map(([g, d]) => [g, 45 * d]);
        if (Number.isInteger(old.bests?.[i])) raw.bests[i] = old.bests[i];
      }
    }
  }
  if (raw && Number.isInteger(raw.index) && boardList[raw.index]) {
    const record = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
    saved = { index: raw.index, logs: record(raw.logs), bests: record(raw.bests) };
  }
} catch {
  /* Storage is optional. */
}
let index,
  board,
  turns,
  history,
  selected,
  trace,
  gesture = null;
const tenth = (value) => Math.round(value * 10) / 10;
const displayedAngle = (value) => tenth(normalizeAngle(value)) % 180;
let frame = 0;
const tallBoard = matchMedia('(orientation: portrait) and (max-width: 900px)');
let rotation = 0;
let hintVisible = false;
function save() {
  saved.index = index;
  saved.logs[index] = history;
  try {
    localStorage.setItem(storageKey, JSON.stringify(saved));
  } catch {
    /* Continue in memory. */
  }
}
function best(i) {
  const n = saved.bests[i];
  return Number.isInteger(n) && n > 0 ? n : null;
}
const controlIndices = () => board.pieces.flatMap((p, i) => (Number.isInteger(p.group) ? [i] : []));
function note(text) {
  hintVisible = false;
  $('note').textContent = text;
}
function showAtlas() {
  renderChart();
  $('atlasDialog').showModal();
}
function load(i) {
  finish(true);
  index = i;
  board = boardList[i];
  turns = [...board.start];
  const stored = saved.logs[i];
  history = Array.isArray(stored)
    ? stored.filter(
        (m) =>
          Array.isArray(m) &&
          Number.isInteger(m[0]) &&
          m[0] >= 0 &&
          m[0] < turns.length &&
          Number.isFinite(m[1]) &&
          Math.abs(m[1]) <= 180,
      )
    : [];
  for (const [g, d] of history) turns[g] = normalizeAngle(turns[g] + d);
  selected = controlIndices()[0];
  const [name, title, brief] = catalog[i];
  $('chamberTag').textContent = 'Chamber ' + pad(i + 1);
  $('chamberTitle').textContent = name;
  $('chapter').textContent = 'Chapter ' + chapters[Math.floor(i / 3)].join(' / ');
  $('briefTitle').textContent = title;
  $('brief').textContent = brief;
  $('footerPlate').textContent = 'Plate ' + pad(i + 1) + ' of ' + pad(boardList.length);
  $('goalCount').textContent = board.goals.length;
  const key = new Map();
  for (const p of board.pieces) {
    const label = p.prism
      ? 'Color prism'
      : p.band === 'amber'
        ? 'Amber sun'
        : p.band === 'blue'
          ? 'Blue crescent'
          : p.kind[0].toUpperCase() + p.kind.slice(1);
    key.set(label, p);
  }
  $('legend').innerHTML =
    '<span class="legend-title">Plate key</span>' +
    [...key]
      .map(
        ([label, p]) =>
          `<span><svg viewBox="-23 -23 46 46" aria-hidden="true">${glyph(p, p.kind === 'mirror' ? -35 : 0)}</svg>${label}</span>`,
      )
      .join('');
  render();
  renderChart();
  save();
  note(
    trace.solved
      ? 'Chamber recorded. Inspect the path or continue.'
      : i === 0
        ? 'The slider below Undo turns the selected mirror.'
        : history.length
          ? 'Your light path has been restored.'
          : 'Tap a mirror to select it.',
  );
}
function render() {
  if (frame) {
    cancelAnimationFrame(frame);
    frame = 0;
  }
  trace = illuminate(board, turns);
  const focused = document.activeElement?.closest('[data-piece]')?.dataset.piece;
  $('light').innerHTML = beamArt(trace.lines);
  $('links').innerHTML = shaftLines(board, selected);
  $('pieces').innerHTML = board.pieces
    .map((p, i) => boardPiece(p, i, board, turns, trace, selected, gesture?.i === i, rotation))
    .join('');
  if (focused !== undefined)
    $('pieces').querySelector(`[data-piece="${focused}"]`)?.focus({ preventScroll: true });
  const optic = board.pieces[selected];
  const angle = displayedAngle(surfaceOf(optic, turns) + rotation);
  $('aimLabel').textContent = (optic.kind === 'splitter' ? 'Splitter ' : 'Mirror ') + coord(optic);
  $('aim').value = angle;
  $('aim').setAttribute('aria-valuetext', angle + ' degrees');
  $('aim').disabled = trace.solved && !gesture;
  $('aimDegrees').textContent = angle + '°';
  $('moves').textContent = history.length;
  $('best').textContent = best(index) ?? '—';
  $('signal').textContent = trace.lit.size + ' / ' + board.goals.length + ' lit';
  $('signal').setAttribute(
    'aria-label',
    trace.lit.size + ' of ' + board.goals.length + ' receivers and relays lit',
  );
  $('undo').disabled = history.length === 0;
  $('restart').disabled = history.length === 0;
  $('hint').innerHTML = trace.solved ? 'Continue →' : '<span class="hint-star">✧</span> Hint';
}
function renderChart() {
  const count = boardList.filter((_, i) => best(i) !== null).length;
  $('chartCount').textContent = pad(count) + ' / ' + pad(boardList.length) + ' charted';
  const heights = [38, 32, 36, 20, 24, 14, 21, 18, 29, 22, 26, 12];
  const positions = catalog.map((_, i) => [15 + 30 * i, heights[i % heights.length] + 6]);
  const chartWidth = 30 * positions.length;
  const stars = positions
    .map(([x, y], i) => {
      const color = i === index ? '#f4c47b' : best(i) !== null ? '#bddbca' : '#8c9e99';
      return `<g transform="translate(${x} ${y})">${i === index ? '<circle r="8" fill="#48422e" stroke="#b39361"/>' : ''}<path d="M0 -4l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="${color}"/></g>`;
    })
    .join('');
  $('chart').innerHTML =
    `<svg viewBox="0 0 ${chartWidth} 58" preserveAspectRatio="none" aria-hidden="true"><path d="M0 51h${chartWidth}" stroke="#687970" stroke-dasharray="1 7" opacity=".6"/><polyline points="${positions.map((a) => a.join(',')).join(' ')}" fill="none" stroke="#7b897c" stroke-width=".8"/>${stars}</svg>` +
    catalog
      .map(
        ([name], i) =>
          `<button data-chamber="${i}" aria-label="Open chamber ${i + 1}, ${name}" title="${pad(i + 1)} · ${name}"></button>`,
      )
      .join('');
  $('atlasList').innerHTML = catalog
    .map(
      ([name], i) =>
        (i % 3 === 0 ? `<h3>${chapters[i / 3][1]}</h3>` : '') +
        `<button data-chamber="${i}" ${i === index ? 'aria-current="step"' : ''}><span>${pad(i + 1)}</span>${name}<b aria-label="${best(i) === null ? 'Unsolved' : 'Completed'}">${best(i) === null ? '' : '✦'}</b></button>`,
    )
    .join('');
}
function begin(kind, i) {
  if (gesture || trace.solved) return false;
  selected = i;
  const group = board.pieces[i].group;
  gesture = { kind, group, start: turns[group], i };
  return true;
}
function aim(surface) {
  const p = board.pieces[gesture.i];
  turns[p.group] = normalizeAngle((surface - p.angle) * (p.gear ?? 1));
  if (gesture.kind === 'board') {
    if (!frame) frame = requestAnimationFrame(render);
  } else render();
}
function finish(cancel = false) {
  if (!gesture) return;
  const move = gesture;
  gesture = null;
  if (move.pointerId !== undefined && $('sky').hasPointerCapture(move.pointerId))
    $('sky').releasePointerCapture(move.pointerId);
  if (cancel) turns[move.group] = move.start;
  const delta = normalizeAngle(turns[move.group] - move.start + 90) - 90;
  if (Math.abs(delta) < 1e-7) {
    render();
    return;
  }
  history.push([move.group, delta]);
  render();
  note(
    coord(board.pieces[move.i]) +
      ' aligned to ' +
      displayedAngle(surfaceOf(board.pieces[move.i], turns) + rotation) + '°' +
      '. ' +
      trace.lit.size +
      ' of ' +
      board.goals.length +
      ' lit.',
  );
  if (trace.solved) {
    saved.bests[index] = Math.min(best(index) ?? Infinity, history.length);
    $('best').textContent = best(index);
    renderChart();
    $('winTag').textContent = 'Chamber ' + pad(index + 1) + ' / recorded';
    $('winTitle').textContent = boardList.every((_, i) => best(i) !== null)
      ? 'Atlas complete.'
      : 'Light received.';
    $('winText').textContent =
      catalog[index][0] +
      ' is aligned in ' +
      history.length +
      (history.length === 1 ? ' adjustment.' : ' adjustments.') +
      ' All receivers and relays are lit.';
    $('next').textContent = index === boardList.length - 1 ? 'Open chamber atlas →' : 'Next chamber →';
    $('winDialog').showModal();
  }
  save();
}
function undo() {
  finish(true);
  const move = history.pop();
  if (!move) return;
  const [g, d] = move;
  turns[g] = normalizeAngle(turns[g] - d);
  render();
  save();
  note('Last turn undone.');
}
function next() {
  $('winDialog').close();
  if (index === boardList.length - 1) showAtlas();
  else load(index + 1);
}
function hint() {
  if (gesture) return;
  if (trace.solved) {
    next();
    return;
  }
  const reached = trace.lines.map((l) => l.hit.index).filter((i) => Number.isInteger(board.pieces[i]?.group));
  // Hints name one angle on the designed route. Off-center solutions are also valid.
  const candidates = [...new Set([...reached, ...controlIndices()])];
  const error = (i) => Math.abs(normalizeAngle(turns[board.pieces[i].group] + 90) - 90);
  selected =
    candidates.find((i) => error(i) > 0.06) ?? candidates.reduce((a, b) => (error(a) > error(b) ? a : b));
  const p = board.pieces[selected];
  render();
  note('Aim ' + coord(p) + ' at ' + tenth(displayedAngle(p.angle + rotation)) + '°. Follow its outgoing light.');
  hintVisible = true;
}
function inspect(i) {
  selected = i;
  render();
  const p = board.pieces[i],
    partner = board.pieces.find((o) => o !== p && o.group === p.group);
  note(
    partner
      ? coord(p) +
          ' is linked to ' +
          coord(partner) +
          '. They turn ' +
          ((p.gear ?? 1) === (partner.gear ?? 1) ? 'together.' : 'in opposite directions.')
      : coord(p) + ' turns independently.',
  );
}
const slider = $('aim');
slider.addEventListener('input', () => {
  const angle = slider.valueAsNumber;
  if (gesture?.kind === 'slider' || begin('slider', selected)) aim(angle - rotation);
});
for (const type of ['change', 'pointerup', 'pointercancel']) {
  slider.addEventListener(type, () => {
    if (gesture?.kind === 'slider') finish(type === 'pointercancel');
  });
}

const sky = $('sky');
const consoleArea = document.querySelector('.console');
for (const type of ['selectstart', 'contextmenu']) {
  consoleArea.addEventListener(type, event => event.preventDefault());
}
function pointer(e) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform($('plateView').getScreenCTM().inverse());
}
sky.addEventListener('pointerdown', (e) => {
  const node = e.target.closest('[data-piece]');
  if (!node || gesture || !e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  const i = Number(node.dataset.piece);
  inspect(i);
  $('pieces')
    .querySelector('[data-piece="' + i + '"]')
    .focus({ preventScroll: true });
  if (!begin('board', i)) return;
  const p = board.pieces[i],
    pt = pointer(e),
    dx = pt.x - px(p.x),
    dy = pt.y - py(p.y);
  Object.assign(gesture, {
    pointerId: e.pointerId,
    clientX: e.clientX,
    clientY: e.clientY,
    hub: Math.hypot(dx, dy) < 11,
    phase: Math.atan2(dy, dx),
    surface: surfaceOf(p, turns),
    moved: false,
  });
  sky.setPointerCapture(e.pointerId);
});
function drag(e) {
  if (gesture?.kind !== 'board' || e.pointerId !== gesture.pointerId) return;
  const dx = e.clientX - gesture.clientX,
    dy = e.clientY - gesture.clientY;
  if (!gesture.moved && Math.hypot(dx, dy) < (e.pointerType === 'touch' ? 6 : 2)) return;
  gesture.moved = true;
  const p = board.pieces[gesture.i],
    pt = pointer(e);
  const x = pt.x - px(p.x),
    y = pt.y - py(p.y);
  if (!gesture.hub && Math.hypot(x, y) < 6) return;
  const delta = gesture.hub ? dx * 0.5 : ((Math.atan2(y, x) - gesture.phase) * 180) / Math.PI;
  aim(gesture.surface + delta);
}
sky.addEventListener('pointermove', drag);
sky.addEventListener('pointerup', (e) => {
  if (gesture?.kind === 'board' && gesture.pointerId === e.pointerId) {
    drag(e);
    finish();
  }
});
for (const type of ['pointercancel', 'lostpointercapture'])
  sky.addEventListener(type, (e) => {
    if (gesture?.pointerId === e.pointerId) finish(true);
  });
window.addEventListener('blur', () => finish(true));
function nudge(i, degrees) {
  if (begin('nudge', i)) {
    aim(surfaceOf(board.pieces[i], turns) + degrees);
    finish();
  }
}
$('pieces').addEventListener('keydown', (e) => {
  const node = e.target.closest('[data-piece]');
  if (!node || !['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const i = Number(node.dataset.piece);
  if (e.key === 'Enter' || e.key === ' ') inspect(i);
  else nudge(i, (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1));
});
$('undo').onclick = undo;
$('restart').onclick = () => {
  saved.logs[index] = [];
  load(index);
  note('Opening angles restored.');
};
$('hint').onclick = hint;
$('next').onclick = next;
$('openAtlas').onclick = showAtlas;
$('openGuide').onclick = () => $('guideDialog').showModal();
for (const el of document.querySelectorAll('.close'))
  el.addEventListener('click', () => el.closest('dialog').close());
for (const id of ['chart', 'atlasList'])
  $(id).addEventListener('click', (e) => {
    const el = e.target.closest('[data-chamber]');
    if (!el) return;
    $('atlasDialog').close();
    load(Number(el.dataset.chamber));
  });
function orientBoard() {
  finish(true);
  rotation = tallBoard.matches ? 90 : 0;
  sky.setAttribute('viewBox', rotation ? '0 0 550 768' : '0 0 768 550');
  $('plateView').setAttribute('transform', rotation ? 'translate(550 0) rotate(90)' : 'rotate(0)');
  $('engraving').innerHTML = backdrop(rotation);
  if (board) {
    render();
    if (hintVisible) hint();
    else if (!trace.solved) inspect(selected);
  }
}
tallBoard.addEventListener('change', orientBoard);
orientBoard();
load(saved.index);
