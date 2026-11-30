import test from 'node:test';
import assert from 'node:assert/strict';
import { layouts } from '../atlas-layouts.js';
import { compile, illuminate, surfaceOf } from '../atlas-optics.js';

for (const [i, layout] of layouts.entries()) {
  test('chamber ' + (i + 1) + ' has a playable solution at tenth-degree precision', () => {
    const board = compile(layout),
      offsets = [...layout.start];
    assert.ok(!illuminate(board, offsets).solved);
    for (const p of board.pieces) {
      if (p.group === undefined) continue;
      offsets[p.group] = (Math.round(p.angle * 10) / 10 - p.angle) * (p.gear ?? 1);
    }
    const win = illuminate(board, offsets);
    assert.ok(win.solved);
    assert.ok(
      board.pieces.filter((p) => p.kind === 'receiver').every((p) => ['amber', 'blue'].includes(p.band)),
    );
    const hits = new Set(win.lines.map((l) => l.hit.index));
    board.pieces.forEach((p, j) => {
      if (p.group !== undefined) assert.ok(hits.has(j), 'designed path uses each movable optic');
    });
  });
}
test('off-center impacts and arbitrary angles obey equal incidence and reflection', () => {
  const board = compile({
    pieces: [
      { kind: 'source', x: 0, y: 2.05, heading: 0 },
      { kind: 'mirror', x: 3, y: 2, angle: 24.37, group: 0 },
    ],
  });
  for (const offset of [0, 0.1, 1.24, 3.51, 9.98]) {
    const { lines } = illuminate(board, [offset]);
    assert.equal(lines.length, 2);
    const { from, hit } = lines[1];
    const angle = (Math.atan2(hit.y - from.y, hit.x - from.x) * 180) / Math.PI;
    assert.ok(Math.abs(angle - 2 * (24.37 + offset)) < 1e-8);
    assert.ok(from.x > 3 && Math.abs(from.y - 2.05) < 1e-9);
    assert.deepEqual(from, lines[0].hit);
  }
});
test('a receiver checks the incident band and a nearer stop absorbs the ray', () => {
  const pieces = [
    { kind: 'source', x: 0, y: 2, heading: 0 },
    { kind: 'splitter', x: 2, y: 2, angle: 45, prism: true },
    { kind: 'receiver', x: 4, y: 2, band: 'amber' },
    { kind: 'receiver', x: 2, y: 5, band: 'blue' },
  ];
  assert.ok(illuminate(compile({ pieces }), []).solved);
  pieces[2].band = 'blue';
  assert.deepEqual([...illuminate(compile({ pieces }), []).lit], [3]);
  pieces[2].band = 'amber';
  pieces.push({ kind: 'stop', x: 3, y: 2 });
  assert.deepEqual([...illuminate(compile({ pieces }), []).lit], [3]);
});
test('opposed gears preserve fractional rotation', () => {
  assert.equal(surfaceOf({ angle: 23, group: 0, gear: -1 }, [2.75]), 20.25);
  assert.equal(surfaceOf({ angle: 23, group: 0 }, [2.75]), 25.75);
});
test('a circulating branch terminates and the other branch reaches its receiver', () => {
  const pieces = [
    { kind: 'source', x: 3, y: 0, heading: 2 },
    { kind: 'splitter', x: 3, y: 2, angle: 45 },
    { kind: 'mirror', x: 5, y: 2, angle: 45 },
    { kind: 'mirror', x: 5, y: 4, angle: 135 },
    { kind: 'mirror', x: 1, y: 4, angle: 45 },
    { kind: 'mirror', x: 1, y: 2, angle: 135 },
    { kind: 'receiver', x: 3, y: 5 },
  ];
  const result = illuminate(compile({ pieces }), []);
  assert.ok(result.solved && result.lines.length < 20);
});
test('arbitrary free-angle traces stay bounded and finite', () => {
  let seed = 12117;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
  for (const layout of layouts) {
    const board = compile(layout);
    for (let i = 0; i < 200; i++) {
      const { lines } = illuminate(
        board,
        layout.start.map(() => random() * 180),
      );
      assert.ok(lines.length <= 256);
      for (const { hit } of lines)
        assert.ok(hit.x >= -0.500001 && hit.x <= 9.500001 && hit.y >= -0.500001 && hit.y <= 6.500001);
    }
  }
});
