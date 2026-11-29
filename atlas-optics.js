import { normalizeAngle, radians, rayCircle, raySegment, reflect } from './optics.js';

export const surfaceOf = (piece, offsets) =>
  normalizeAngle(
    piece.angle + (Number.isInteger(piece.group) ? (piece.gear ?? 1) * offsets[piece.group] : 0),
  );

// Chart coordinates are spaced 72 SVG units apart. Collision sizes follow the glyphs.
const scale = 72;
function polygon(center, vertices) {
  const points = vertices.map(([x, y]) => ({ x: center.x + x / scale, y: center.y + y / scale }));
  return points.map((a, i) => [a, points[(i + 1) % points.length]]);
}
const bounds = polygon({ x: -0.5, y: -0.5 }, [
  [0, 0],
  [720, 0],
  [720, 504],
  [0, 504],
]);
const stopShape = [
  [-13, -17],
  [13, -17],
  [17, -13],
  [17, 13],
  [13, 17],
  [-13, 17],
  [-17, 13],
  [-17, -13],
];
export function compile(layout) {
  return {
    ...layout,
    source: layout.pieces.findIndex((p) => p.kind === 'source'),
    goals: layout.pieces.flatMap((p, i) => (['relay', 'receiver'].includes(p.kind) ? [i] : [])),
    edges: layout.pieces.map((p) =>
      p.kind === 'stop'
        ? polygon(p, stopShape)
        : p.kind === 'relay'
          ? polygon(p, [
              [0, -15],
              [15, 0],
              [0, 15],
              [-15, 0],
            ])
          : null,
    ),
  };
}

export function illuminate(board, offsets) {
  const { pieces, source, goals } = board,
    lamp = pieces[source];
  const surfaces = pieces.map((p, i) => {
    if (p.kind !== 'mirror' && p.kind !== 'splitter') return board.edges[i];
    const a = radians(surfaceOf(p, offsets)),
      size = (p.kind === 'mirror' ? 23 : 20) / scale;
    const dx = size * Math.cos(a),
      dy = size * Math.sin(a);
    return [
      [
        { x: p.x - dx, y: p.y - dy },
        { x: p.x + dx, y: p.y + dy },
      ],
    ];
  });
  const heading = radians(lamp.heading * 45);
  const pending = [
    {
      origin: lamp,
      previous: source,
      band: 'source',
      direction: { x: Math.cos(heading), y: Math.sin(heading) },
    },
  ];
  const lines = [],
    lit = new Set(),
    visited = new Set();
  // A limit also bounds non-repeating paths in nearly parallel splitter cavities.
  while (pending.length && lines.length < 256) {
    const { origin, previous, direction, band } = pending.pop();
    const state = [
      band,
      previous,
      origin.x.toFixed(6),
      origin.y.toFixed(6),
      direction.x.toFixed(7),
      direction.y.toFixed(7),
    ].join(',');
    if (visited.has(state)) continue;
    visited.add(state);
    let nearest = Infinity,
      index = -1;
    function consider(t, i) {
      if (t !== null && t < nearest) {
        nearest = t;
        index = i;
      }
    }
    for (const [a, b] of bounds) consider(raySegment(origin, direction, a, b), -1);
    pieces.forEach((p, i) => {
      if (i === previous) return;
      if (surfaces[i]) {
        for (const [a, b] of surfaces[i]) consider(raySegment(origin, direction, a, b), i);
      } else {
        consider(
          rayCircle(origin, direction, { ...p, radius: (p.kind === 'receiver' ? 20 : 19) / scale }),
          i,
        );
      }
    });
    if (!Number.isFinite(nearest)) continue;
    const hit = { x: origin.x + nearest * direction.x, y: origin.y + nearest * direction.y, index };
    lines.push({ from: origin, hit, band });
    if (index < 0) continue;
    const p = pieces[index];
    if ((p.kind === 'receiver' || p.kind === 'relay') && (!p.band || p.band === band)) lit.add(index);
    if (p.kind === 'relay' || (p.kind === 'splitter' && (!p.prism || band !== 'blue'))) {
      pending.push({ origin: hit, previous: index, direction, band: p.prism ? 'amber' : band });
    }
    if (p.kind === 'mirror' || (p.kind === 'splitter' && (!p.prism || band !== 'amber'))) {
      pending.push({
        origin: hit,
        previous: index,
        direction: reflect(direction, surfaceOf(p, offsets)),
        band: p.prism ? 'blue' : band,
      });
    }
  }
  return { lines, lit, solved: goals.length > 0 && lit.size === goals.length };
}
