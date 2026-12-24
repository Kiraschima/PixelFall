import test from 'node:test';
import assert from 'node:assert/strict';
import { extendedFingers, Gesture } from '../src/hands.js';

function pose(extended, x = .5) {
  const points = Array.from({ length: 21 }, () => ({ x, y: .5 }));
  points[0].y = .75;
  for (const [i, tip] of [8, 12, 16, 20].entries()) {
    points[tip - 2].y = .35;
    points[tip].y = i < extended ? .15 : .62;
  }
  return points;
}

test('finger classification uses the wrist as its reference', () => {
  for (let i = 0; i <= 4; i++) assert.equal(extendedFingers(pose(i), 16/9), i);
});

test('one frame of noise or a partial pose cannot start attraction', () => {
  const g = new Gesture();
  const result = [4, 0, 4, 0, 2, 1, 3].map((n, i) => g.update(pose(n), 1, i * 50).action);
  assert.deepEqual(result, [0, 0, 0, 0, 0, 0, 0]);
});

test('one burst per stable fist-to-palm transition', () => {
  const g = new Gesture();
  const result = [4, 0, 0, 0, 4, 2, 4, 4, 4].map((n, i) => g.update(pose(n), 1, i * 50).action);
  assert.deepEqual(result, [0, 0, 2, 2, 2, 2, 2, 3, 0]);
});

test('a lost or stale fist does not burst on reacquisition', () => {
  for (const missing of [true, false]) {
    const g = new Gesture();
    g.update(pose(0), 1, 0);
    assert.equal(g.update(pose(0), 1, 50).action, 2);
    if (missing) assert.equal(g.update(null, 1, 100), null);
    const now = missing ? 150 : 600;
    assert.equal(g.update(pose(4), 1, now).action, 0);
    assert.equal(g.update(pose(4), 1, now + 50).action, 0);
  }
});

test('the palm cursor follows mirrored motion in picture-height units', () => {
  const g = new Gesture();
  assert.equal(g.update(pose(4, .25), 2, 0).x, .5);
  const next = g.update(pose(4, .4), 2, 50);
  assert.ok(next.dx < 0);
  assert.equal(next.action, 1);
});
