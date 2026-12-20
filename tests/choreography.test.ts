import { test } from 'node:test'
import assert from 'node:assert/strict'
import { blade, duration, pose, timeline } from '../src/choreography'

test('the first four clicks shake the head without starting the attack', () => {
  const advance = timeline()
  for (let click = 1; click < 5; click++) {
    let held = advance(click, 0)
    const angles = []
    for (let i = 0; i < 240; i++) {
      held = advance(click, 1 / 60)
      assert.equal(held.t, 0)
      angles.push(held.shake)
    }
    assert.ok(Math.min(...angles) < -0.5 && Math.max(...angles) > 0.5)
    assert.equal(held.completed, click)
    assert.equal(held.resting, true)
    const later = advance(click, 60)
    assert.equal(later.t, held.t)
    assert.equal(later.shake, 0)
    assert.ok(later.clock > held.clock)
    assert.ok(later.t < duration)
    assert.equal(pose(later.t).frontFoot[1], 183)
    assert.equal(pose(later.t).backFoot[1], 183)
  }
})

test('a queued sequence is continuous at different display refresh rates', () => {
  for (const hz of [30, 60, 120]) {
    const advance = timeline()
    let state = advance(5, 0)
    const beats = new Set<number>()
    for (let i = 0; i < 11 * hz; i++) {
      const next = advance(5, 1 / hz)
      assert.ok(next.t >= state.t)
      assert.ok(next.t - state.t < 1.35 / hz)
      beats.add(next.completed)
      state = next
    }
    assert.deepEqual([...beats], [0, 1, 2, 3, 4, 5])
    assert.equal(state.t, duration)
  }
})

test('anatomy stays connected through wind-up, release and follow-through', () => {
  const distance = (a: number[], b: number[]) => Math.hypot(...a.map((n, i) => n - b[i]))
  let previous = pose(0)
  for (let i = 1; i <= duration * 240; i++) {
    const t = i / 240
    const p = pose(t)
    for (const side of ['near', 'far'] as const) {
      const { shoulder, elbow, wrist } = p[side]
      assert.ok(Math.abs(distance(shoulder, elbow) - 26) < 0.001)
      assert.ok(Math.abs(distance(elbow, wrist) - 25) < 0.001)
      assert.ok(distance(elbow, previous[side].elbow) < 5, 'elbow jump at ' + t)
      assert.ok(distance(wrist, previous[side].wrist) < 6, 'hand jump at ' + t)
    }
    if (t >= 2.78 && t <= 5.4) assert.deepEqual(blade(t).hand, p.right)
    else assert.deepEqual(blade(t).hand, [p.x - 3, p.y - 10])
    previous = p
  }
})

test('throws and sword attacks extend toward the viewer, not the side of the stage', () => {
  for (const [t, side] of [
    [1.72, 'far'],
    [2, 'near'],
    [2.29, 'far'],
    [3.78, 'near'],
    [4.26, 'near'],
    [4.68, 'near'],
  ] as const) {
    const { shoulder, wrist } = pose(t)[side]
    assert.ok(wrist[2] - shoulder[2] > 40, 'forward reach at ' + t)
    assert.ok(Math.abs(wrist[0] - 144) < 30)
  }
  for (const t of [3.78, 4.26, 4.68]) {
    const { tip, depth } = blade(t)
    assert.ok(depth > 0.94 && Math.abs(tip[0] - 144) < 26 && Math.abs(tip[1] - 112) < 36)
  }
})

test('the whole shot eases into slow motion as the weapons pass the lens', () => {
  for (const hz of [30, 60, 120]) {
    const advance = timeline()
    let slow = 0
    for (let i = 0; i < hz * 11; i++) {
      const { t } = advance(5, 1 / hz)
      if (t >= 2.36 && t <= 2.6) slow++
    }
    assert.ok(slow / hz >= 2 && slow / hz < 3, String(slow / hz))
  }
})

test('each stroke follows through past the lens and finishes below the hand', () => {
  for (const [hit, side] of [
    [3.78, -1],
    [4.26, 1],
    [4.68, 0],
  ]) {
    const windup = blade(hit - 0.12)
    const follow = blade(hit + 0.11)
    assert.ok(windup.tip[1] < windup.hand[1] - 24)
    assert.ok(follow.tip[1] > follow.hand[1] + 22, 'follow-through at ' + hit)
    if (side) assert.ok((follow.tip[0] - windup.tip[0]) * side > 75)
    else assert.ok(Math.abs(follow.tip[0] - follow.hand[0]) < 16)
    for (let i = -22; i <= 22; i++) {
      const t = hit + i / 240
      const a = blade(t - 1 / 240).tip,
        b = blade(t).tip,
        c = blade(t + 1 / 240).tip
      assert.ok(
        Math.hypot(a[0] - 2 * b[0] + c[0], a[1] - 2 * b[1] + c[1]) < 1,
        'blade jerk at ' + t,
      )
    }
  }
})

test('both hands grip the katana for the final overhead cut', () => {
  for (let i = 0; i <= 60; i++) {
    const t = 4.55 + i / 240
    const { left, right } = pose(t)
    const { angle } = blade(t)
    const r = (angle * Math.PI) / 180
    assert.ok(
      Math.hypot(left[0] - right[0] + 12 * Math.cos(r), left[1] - right[1] + 12 * Math.sin(r)) < 3,
      'grip at ' + t,
    )
  }
})

test('the sword returns to the same scabbard before the close-up', () => {
  for (const t of [2.78, 5.36]) {
    const { x, y } = pose(t)
    const { hand, angle, projection } = blade(t)
    assert.equal(projection, 0)
    assert.equal(angle, 24)
    assert.ok(Math.hypot(hand[0] - x + 3, hand[1] - y + 10) < 1)
  }
})
