import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../atlas-layouts.js';
import {
  compile,
  illuminate,
  vectors,
  reflected,
  surfaceOf,
  allSolutions,
  distance,
} from '../atlas-optics.js';
import { reflect, radians } from '../optics.js';

test('all dial detents reflect at the same angle as the classic continuous ray tracer', () => {
  for (let h = 0; h < 8; h++)
    for (let s = 0; s < 8; s++) {
      const incident = { x: Math.cos(radians(h * 45)), y: Math.sin(radians(h * 45)) };
      const actual = reflect(incident, s * 22.5);
      const [dx, dy] = vectors[reflected(h, s)],
        length = Math.hypot(dx, dy);
      assert.ok(Math.hypot(actual.x - dx / length, actual.y - dy / length) < 1e-10);
    }
});

for (const [i, layout] of layouts.entries()) {
  test(`chamber ${i + 1} has a unique legal solution at exactly ${layout.par} turns`, () => {
    const board = compile(layout),
      solutions = allSolutions(board);
    assert.equal(solutions.length, 1);
    assert.deepEqual(solutions, layout.solutions);
    assert.equal(distance(board.start, solutions[0]), board.par);
    assert.equal(board.par, 2 + i);
    assert.equal(illuminate(board, board.start).solved, false);
    const win = illuminate(board, solutions[0]);
    assert.ok(win.solved);
    const hit = new Set(win.lines.map((l) => l.hit.index));
    for (const [j, p] of board.pieces.entries()) {
      assert.ok(
        Number.isInteger(p.x) && p.x >= 0 && p.x < 10 && Number.isInteger(p.y) && p.y >= 0 && p.y < 7,
      );
      if (Number.isInteger(p.group)) {
        assert.ok(p.group >= 0 && p.group < board.start.length);
        assert.ok(hit.has(j), 'every movable optic participates');
      }
    }
    assert.equal(new Set(board.pieces.map((p) => [p.x, p.y].join())).size, board.pieces.length);
    // Validate nearest hits independently by projection onto each continuous ray.
    for (const [j, p] of board.pieces.entries())
      for (const [h, [dx, dy]] of vectors.entries()) {
        const forward = board.pieces
          .map((q, k) => ({ k, x: q.x - p.x, y: q.y - p.y }))
          .filter((q) => q.x * dy === q.y * dx && q.x * dx + q.y * dy > 0)
          .sort((a, b) => (a.x - b.x) * dx + (a.y - b.y) * dy);
        assert.equal(board.rays[j][h].index, forward[0]?.k ?? -1);
      }
  });
}
test('parallel split rays terminate, and returns to a splitter do not hide a live branch', () => {
  // At (2,2) the westbound return from the mirror reflects north to the second receiver.
  const b = compile({
    pieces: [
      { kind: 'source', x: 0, y: 2, heading: 0 },
      { kind: 'splitter', x: 2, y: 2, angle: 2 },
      { kind: 'mirror', x: 4, y: 2, group: 0, angle: 4 },
      { kind: 'receiver', x: 2, y: 4 },
      { kind: 'receiver', x: 2, y: 0 },
    ],
    start: [0],
  });
  assert.equal(illuminate(b, [0]).lit.size, 2);
  assert.equal(illuminate(b, [1]).lit.size, 1);
  b.pieces[1].angle = 0;
  assert.ok(illuminate(b, [0]).lines.length <= b.pieces.length * 8);
});
test('a trapped branch terminates while independently lit objectives count', () => {
  // The splitter lies in a square mirror loop. One transmitted branch exits it.
  const b = compile({
    pieces: [
      { kind: 'source', x: 3, y: 0, heading: 2 },
      { kind: 'splitter', x: 3, y: 2, angle: 2 },
      { kind: 'mirror', x: 5, y: 2, angle: 2, group: 0 },
      { kind: 'mirror', x: 5, y: 4, angle: 6, group: 1 },
      { kind: 'mirror', x: 1, y: 4, angle: 2, group: 2 },
      { kind: 'mirror', x: 1, y: 2, angle: 6, group: 3 },
      { kind: 'receiver', x: 3, y: 5 },
    ],
    start: [0, 0, 0, 0],
  });
  const result = illuminate(b, b.start);
  assert.ok(result.solved);
  assert.ok(result.lines.length < b.pieces.length * 8);
  assert.equal(new Set(result.lines.map((l) => l.from + ',' + l.heading)).size, result.lines.length);
});
test('inverted shafts rotate opposite ways; splitters retain their transmitted ray', () => {
  const minus = { kind: 'mirror', group: 0, angle: 1, gear: -1 };
  const plus = { kind: 'splitter', group: 0, angle: 1 };
  assert.equal(surfaceOf(minus, [1]), 7);
  assert.equal(surfaceOf(plus, [1]), 3);
  const b = compile({
    pieces: [
      { kind: 'source', x: 0, y: 2, heading: 0 },
      { ...plus, x: 2, y: 2 },
      { kind: 'receiver', x: 5, y: 2 },
    ],
    start: [0],
  });
  for (let n = 0; n < 4; n++) assert.ok(illuminate(b, [n]).solved);
});
