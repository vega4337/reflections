import { layouts } from './atlas-layouts.js';
import { compile, illuminate, surfaceOf, mod, distance } from './atlas-optics.js';
import { backdrop, glyph, boardPiece, coord, shaftLines, beamArt, dialArt } from './atlas-art.js';

const catalog = [
  [
    'First bearing',
    'Catch the light',
    'Tap a silver mirror to turn it 45°. Guide the gold beam into the copper star receiver.',
  ],
  [
    'The lantern eye',
    'Through the relay',
    'Pass through the hollow diamond on your way to the receiver. The relay lets light continue straight.',
  ],
  [
    'High arc',
    'Plot the return',
    'Three mirrors fold a single ray across the chart. Try tracing back from the receiver to find the last turn.',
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
    'The splitter with a turning ring can rotate. Its transmitted ray stays on course while its reflected branch swings through 90°.',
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
];
const chapters = ['First light', 'Divided light', 'Orbital mechanics', 'Deep sky'];
const boardList = layouts.map(compile);
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');
const storageKey = 'reflections-meridian-atlas-v1';
let saved = { index: 0, logs: {}, bests: {} };
try {
  const raw = JSON.parse(localStorage.getItem(storageKey));
  if (raw && Number.isInteger(raw.index) && boardList[raw.index]) {
    const record = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
    saved = { index: raw.index, logs: record(raw.logs), bests: record(raw.bests) };
  }
} catch {
  /* Storage is optional. */
}
let index, board, turns, history, selected, trace;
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
  return Number.isInteger(n) && n >= boardList[i].par ? n : null;
}
const controlIndices = () => board.pieces.flatMap((p, i) => (Number.isInteger(p.group) ? [i] : []));
const directionName = (d) => (d > 0 ? 'clockwise' : 'counterclockwise');
function note(text) {
  $('note').textContent = text;
}
function showAtlas() {
  renderChart();
  $('atlasDialog').showModal();
}
function load(i) {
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
          [1, -1].includes(m[1]),
      )
    : [];
  for (const [g, d] of history) turns[g] = mod(turns[g] + d, 4);
  selected = controlIndices()[0];
  const [name, title, brief] = catalog[i];
  $('chamberTag').textContent = 'Chamber ' + pad(i + 1);
  $('chamberTitle').textContent = name;
  $('chapter').textContent =
    'Chapter ' + ['I', 'II', 'III', 'IV'][Math.floor(i / 3)] + ' / ' + chapters[Math.floor(i / 3)];
  $('briefTitle').textContent = title;
  $('brief').textContent = brief;
  $('footerPlate').textContent = 'Plate ' + pad(i + 1) + ' of ' + pad(boardList.length);
  $('par').textContent = board.par;
  $('selector').innerHTML = controlIndices()
    .map(
      (j) =>
        `<button data-select="${j}" aria-label="Select ${board.pieces[j].kind} ${coord(board.pieces[j])}">${coord(board.pieces[j])}</button>`,
    )
    .join('');
  const names = {
    source: 'Source',
    mirror: 'Mirror',
    receiver: 'Receiver',
    stop: 'Stop',
    splitter: 'Splitter',
    relay: 'Relay',
  };
  $('legend').innerHTML =
    '<span class="legend-title">Plate key</span>' +
    Object.entries(names)
      .filter(([kind]) => board.pieces.some((p) => p.kind === kind))
      .map(
        ([kind, label]) =>
          `<span><svg viewBox="-23 -23 46 46" aria-hidden="true">${glyph({ kind, heading: 0 }, kind === 'mirror' ? -35 : 0)}</svg>${label}</span>`,
      )
      .join('');
  render();
  renderChart();
  save();
  note(
    trace.solved
      ? 'Chamber recorded. Inspect the path or continue.'
      : i === 0
        ? 'Start at the gold source on the left.'
        : history.length
          ? 'Your light path has been restored.'
          : 'Select a coordinate to inspect its mirror.',
  );
}
function render() {
  trace = illuminate(board, turns);
  const focused = document.activeElement?.closest('[data-piece]')?.dataset.piece;
  $('light').innerHTML = beamArt(board, trace.lines);
  $('links').innerHTML = shaftLines(board, selected);
  $('pieces').innerHTML = board.pieces
    .map((p, i) => boardPiece(p, i, board, turns, trace, selected))
    .join('');
  if (focused !== undefined)
    $('pieces').querySelector(`[data-piece="${focused}"]`)?.focus({ preventScroll: true });
  const p = board.pieces[selected],
    angle = surfaceOf(p, turns) * 22.5;
  $('coord').textContent = coord(p);
  $('angle').textContent = angle + '°';
  $('dial').innerHTML = dialArt(angle, p.kind);
  controlTitle.textContent = p.kind === 'splitter' ? 'Splitter control' : 'Mirror control';
  for (const button of $('selector').children)
    button.setAttribute('aria-pressed', Number(button.dataset.select) === selected);
  $('moves').textContent = history.length;
  $('best').textContent = best(index) ?? '—';
  $('signal').textContent = trace.lit.size + ' / ' + board.goals.length + ' lit';
  $('signal').setAttribute(
    'aria-label',
    trace.lit.size + ' of ' + board.goals.length + ' receivers and relays lit',
  );
  $('undo').disabled = history.length === 0;
  $('restart').disabled = history.length === 0;
  $('left').disabled = $('right').disabled = trace.solved;
  $('hint').innerHTML = trace.solved ? 'Continue →' : '<span class="hint-star">✧</span> Hint';
}
function renderChart() {
  const count = boardList.filter((_, i) => best(i) !== null).length;
  $('chartCount').textContent = pad(count) + ' / ' + pad(boardList.length) + ' charted';
  const heights = [38, 32, 36, 20, 24, 14, 21, 18, 29, 22, 26, 12];
  const positions = heights.map((y, i) => [15 + 30 * i, y + 6]);
  const stars = positions
    .map(([x, y], i) => {
      const color = i === index ? '#f4c47b' : best(i) !== null ? '#bddbca' : '#8c9e99';
      return `<g transform="translate(${x} ${y})">${i === index ? '<circle r="8" fill="#48422e" stroke="#b39361"/>' : ''}<path d="M0 -4l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="${color}"/></g>`;
    })
    .join('');
  $('chart').innerHTML =
    `<svg viewBox="0 0 360 58" preserveAspectRatio="none" aria-hidden="true"><path d="M0 51h360" stroke="#687970" stroke-dasharray="1 7" opacity=".6"/><polyline points="${positions.map((a) => a.join(',')).join(' ')}" fill="none" stroke="#7b897c" stroke-width=".8"/>${stars}</svg>` +
    catalog
      .map(
        ([name], i) =>
          `<button data-chamber="${i}" aria-label="Open chamber ${i + 1}, ${name}" title="${pad(i + 1)} · ${name}"></button>`,
      )
      .join('');
  $('atlasList').innerHTML = catalog
    .map(
      ([name], i) =>
        (i % 3 === 0 ? `<h3>${chapters[i / 3]}</h3>` : '') +
        `<button data-chamber="${i}" ${i === index ? 'aria-current="step"' : ''}><span>${pad(i + 1)}</span>${name}<b aria-label="${best(i) === null ? 'Unsolved' : 'Completed'}">${best(i) === null ? '' : best(i) === boardList[i].par ? '✦' : '✓'}</b></button>`,
    )
    .join('');
}
function turn(i, physical) {
  if (trace.solved) return;
  selected = i;
  const p = board.pieces[i],
    d = physical * (p.gear ?? 1);
  turns[p.group] = mod(turns[p.group] + d, 4);
  history.push([p.group, d]);
  render();
  note(
    coord(p) +
      ' turned ' +
      directionName(physical) +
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
      ' turns. ' +
      (history.length === board.par
        ? 'You found the shortest possible path.'
        : 'The shortest solution takes ' + board.par + ' turns.');
    $('next').textContent = index === boardList.length - 1 ? 'Open chamber atlas →' : 'Next chamber →';
    $('winDialog').showModal();
  }
  save();
}
function undo() {
  const move = history.pop();
  if (!move) return;
  const [g, d] = move;
  turns[g] = mod(turns[g] - d, 4);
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
  if (trace.solved) {
    next();
    return;
  }
  const answer = board.solutions.reduce((a, b) => (distance(turns, a) <= distance(turns, b) ? a : b));
  // Prefer a mirror that the current beam actually hits.
  const reached = trace.lines.map((l) => l.hit.index).filter((i) => Number.isInteger(board.pieces[i]?.group));
  selected = [...reached, ...controlIndices()].find(
    (i) => turns[board.pieces[i].group] !== answer[board.pieces[i].group],
  );
  const p = board.pieces[selected],
    delta = mod(answer[p.group] - turns[p.group], 4);
  const physical = (delta === 3 ? -1 : 1) * (p.gear ?? 1);
  render();
  note('Turn ' + coord(p) + ' one step ' + directionName(physical) + '.');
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
$('pieces').addEventListener('click', (e) => {
  const node = e.target.closest('[data-piece]');
  if (!node) return;
  const i = Number(node.dataset.piece);
  if (trace.solved) inspect(i);
  else turn(i, e.shiftKey ? -1 : 1);
});
$('pieces').addEventListener('keydown', (e) => {
  const node = e.target.closest('[data-piece]');
  if (!node || !['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const i = Number(node.dataset.piece);
  if (trace.solved) inspect(i);
  else turn(i, e.key === 'ArrowLeft' || e.shiftKey ? -1 : 1);
});
$('selector').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-select]');
  if (btn) inspect(Number(btn.dataset.select));
});
$('left').onclick = () => turn(selected, -1);
$('right').onclick = () => turn(selected, 1);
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
$('engraving').innerHTML = backdrop();
load(saved.index);
