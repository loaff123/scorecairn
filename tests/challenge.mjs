import assert from "node:assert/strict";
import { challenge, solve } from "../site/engine.mjs";
import { examples } from "../site/examples.mjs";

const seed = 71117;
let s = seed,
  boxes = 0,
  checks = 0;
const random = (n) => Math.floor(((s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 2 ** 32) * n);
const mask = (path) => path.reduce((m, j) => (j ? m | (1 << j) : m), 0);
// No common extreme or monotonicity assumption. Enumerate all partial
// permutations, then every integer vector up to the winning radius.
function check(input) {
  const rows = [];
  function walk(route, t) {
    const current = route.at(-1);
    const finish = t + input.seconds[current][0];
    if (finish <= input.limit + input.late)
      rows.push({
        set: mask(route),
        ids: route.slice(1),
        finish,
        fee: Math.ceil(Math.max(0, finish - input.limit) / 60) * input.rate,
      });
    for (let j = 1; j <= input.points.length; j++)
      if (!route.includes(j)) walk([...route, j], t + input.seconds[current][j]);
  }
  walk([0], 0);
  const result = challenge(input);
  const base = mask(result.original.route);
  assert.equal(base, mask(solve(input).best.route));
  function rival(points) {
    checks++;
    let high = -Infinity,
      fast,
      other = false;
    for (const r of rows) {
      let net = -r.fee;
      for (const j of r.ids) net += points[j - 1];
      if (net > high || (net === high && r.finish < fast)) {
        high = net;
        fast = r.finish;
        other = r.set !== base;
      } else if (net === high && fast === r.finish && r.set !== base) other = true;
    }
    return other;
  }
  if (result.radius === null) {
    assert.equal(rows.length, 1);
    return;
  }
  const d = result.radius;
  assert(d <= 5);
  assert(rival(result.points));
  const replay = solve({ ...input, points: result.points }).best;
  assert.deepEqual([replay.net, replay.time], [result.rival.net, result.rival.time]);
  assert.notEqual(base, mask(result.rival.route));
  const v = [];
  let minimum = Infinity;
  function enumerate(i, cost) {
    if (i === input.points.length) {
      if (rival(v)) minimum = Math.min(minimum, cost);
      return;
    }
    const p = input.points[i];
    for (v[i] = Math.max(0, p - d); v[i] <= Math.min(10000, p + d); v[i]++)
      enumerate(i + 1, Math.max(cost, Math.abs(p - v[i])));
  }
  enumerate(0, 0);
  boxes++;
  assert.equal(d, minimum);
}
for (let k = 0; k < 120; k++) {
  const n = 3 + random(2);
  const xy = Array.from({ length: n + 1 }, () => [0, 0]);
  const seconds = xy.map((_, i) => xy.map((_, j) => (i === j ? 0 : 5 + random(25))));
  const points = xy.slice(1).map(() => random(5));
  check({ xy, seconds, points, limit: 25 + random(50), late: random(30), rate: random(2) });
}
check(examples.tie);
check(examples.cutoff);
const city = challenge(examples.city);
assert.deepEqual([city.radius, city.repricedOriginal.net, city.rival.net], [4, 478, 480]);
const one = {
  points: [10000],
  xy: [
    [0, 0],
    [0, 0],
  ],
  seconds: [
    [0, 1],
    [1, 0],
  ],
  limit: 2,
  late: 0,
  rate: 0,
};
assert.equal(challenge(one).radius, 10000);
assert.equal(challenge({ ...one, limit: 1 }).radius, null);
assert.equal(
  challenge({
    ...one,
    limit: 1,
    late: 1,
    rate: 1000,
    seconds: [
      [0, 1],
      [1, 0],
    ],
    points: [0],
  }).radius,
  1001,
);
console.log(JSON.stringify({ seed, boxes, checks, mismatches: 0 }));
