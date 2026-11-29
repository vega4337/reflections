// Headings are eighth turns clockwise from east in screen coordinates.
// Surface angles are sixteenth turns. Thus 2 * surface - incident, in
// heading units, is exactly surfaceIndex - incidentIndex.
export const vectors = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
export const mod = (n, base) => ((n % base) + base) % base;
export const reflected = (heading, surface) => mod(surface - heading, 8);
export const surfaceOf = (piece, turns) =>
  mod(piece.angle + (Number.isInteger(piece.group) ? 2 * (piece.gear ?? 1) * turns[piece.group] : 0), 8);
export const width = 10,
  height = 7;

export function compile(chamber) {
  const { pieces } = chamber;
  const cells = new Map(pieces.map((p, i) => [p.y * width + p.x, i]));
  const rays = pieces.map((p) =>
    vectors.map(([dx, dy]) => {
      let x = p.x,
        y = p.y;
      while (true) {
        x += dx;
        y += dy;
        if (x < 0 || x >= width || y < 0 || y >= height) {
          return { index: -1, x: x - dx / 2, y: y - dy / 2 };
        }
        const index = cells.get(y * width + x);
        if (index !== undefined) return { index, x, y };
      }
    }),
  );
  return {
    ...chamber,
    rays,
    source: pieces.findIndex((p) => p.kind === 'source'),
    goals: pieces.flatMap((p, i) => (['receiver', 'relay'].includes(p.kind) ? [i] : [])),
  };
}

export function illuminate(board, turns, draw = true) {
  const { rays, pieces, source, goals } = board;
  const queue = [source * 8 + pieces[source].heading],
    visited = new Set(),
    lit = new Set(),
    lines = [];
  while (queue.length) {
    const ray = queue.pop();
    if (visited.has(ray)) continue;
    visited.add(ray);
    const from = Math.floor(ray / 8),
      heading = ray % 8,
      hit = rays[from][heading];
    if (draw) lines.push({ from, hit, heading });
    if (hit.index < 0) continue;
    const piece = pieces[hit.index];
    if (piece.kind === 'receiver' || piece.kind === 'relay') lit.add(hit.index);
    if (piece.kind === 'relay' || piece.kind === 'splitter') queue.push(hit.index * 8 + heading);
    if (piece.kind === 'mirror' || piece.kind === 'splitter') {
      queue.push(hit.index * 8 + reflected(heading, surfaceOf(piece, turns)));
    }
  }
  return { lines, lit, solved: goals.length > 0 && lit.size === goals.length };
}

export function distance(a, b) {
  return a.reduce((total, value, i) => {
    const delta = Math.abs(value - b[i]);
    return total + Math.min(delta, 4 - delta);
  }, 0);
}

export function allSolutions(board) {
  const answers = [],
    turns = board.start.map(() => 0);
  for (let n = 0; n < 4 ** turns.length; n++) {
    let bits = n;
    for (let i = 0; i < turns.length; i++) {
      turns[i] = bits % 4;
      bits = Math.floor(bits / 4);
    }
    if (illuminate(board, turns, false).solved) answers.push([...turns]);
  }
  return answers;
}
