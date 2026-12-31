import { solve, challenge } from "../site/engine.mjs";
import { examples } from "../site/examples.mjs";
import { writeFileSync } from "node:fs";
import os from "node:os";
import assert from "node:assert/strict";
const seed = 7101489;
let state = seed;
const rand = (n) => Math.floor(n * ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32));
function generate(n) {
  const xy = Array.from({ length: n + 1 }, () => [rand(1001), rand(1001)]);
  const seconds = xy.map(([x, y], i) =>
    xy.map(([a, b], j) => (i === j ? 0 : Math.ceil(Math.hypot(x - a, y - b)) + rand(80) + 1)),
  );
  return {
    xy,
    seconds,
    limit: 1300 + rand(2500),
    late: rand(1801),
    rate: 1 + rand(30),
    points: xy.slice(1).map(() => 10 * (rand(10) + 1)),
  };
}
const better = (x, y) => x.net > y.net || (x.net === y.net && x.time < y.time);
function baselines(c) {
  const ids = c.points.map((_, i) => i + 1);
  function score(r) {
    let t = 0,
      p = 0;
    for (let i = 1; i < r.length; i++) {
      t += c.seconds[r[i - 1]][r[i]];
      if (r[i]) p += c.points[r[i] - 1];
    }
    return {
      time: t,
      net: t > c.limit + c.late ? -Infinity : p - Math.ceil(Math.max(0, t - c.limit) / 60) * c.rate,
      route: r,
    };
  }
  // Greedy marginal points per incremental second. Continue beyond
  // locally unattractive moves and retain the best feasible prefix.
  function build(insert) {
    let a = score([0, 0]),
      best = a;
    for (let k = 0; k < ids.length; k++) {
      let pick,
        ratio = -Infinity;
      for (const j of ids)
        if (!a.route.includes(j)) {
          for (let pos = insert ? 1 : a.route.length - 1; pos < a.route.length; pos++) {
            const r = a.route.slice();
            r.splice(pos, 0, j);
            const b = score(r);
            const gain = (b.net - a.net) / Math.max(1, b.time - a.time);
            if (gain > ratio || (pick && gain === ratio && better(b, pick))) {
              pick = b;
              ratio = gain;
            }
          }
        }
      if (!pick) break;
      a = pick;
      if (better(a, best)) best = a;
    }
    return best;
  }
  function improve(a) {
    // Best improvement by reversal, removal, relocation, substitution or insertion.
    for (;;) {
      let b = a;
      const tryRoute = (r) => {
        const t = score(r);
        if (better(t, b)) b = t;
      };
      const r = a.route;
      for (let i = 1; i < r.length; i++) {
        for (let j = i + 1; j < r.length - 1; j++)
          tryRoute([...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]);
        const s = r.slice();
        if (i < r.length - 1) {
          s.splice(i, 1);
          tryRoute(s);
        }
        for (let j = 1; j < s.length; j++)
          for (const v of ids)
            if (!s.includes(v)) {
              const q = s.slice();
              q.splice(j, 0, v);
              tryRoute(q);
            }
      }
      if (b === a) return a;
      a = b;
    }
  }
  return { build, improve };
}
const timed = (fn) => {
  const t = performance.now(),
    result = fn(),
    ms = performance.now() - t;
  assert(ms < 5000);
  return { ...result, ms };
};
function compare(c) {
  const { build, improve } = baselines(c);
  const exact = timed(() => solve(c).best),
    greedy = timed(() => build(false));
  const insertion = timed(() => build(true));
  const local = timed(() => {
    const a = improve(build(false)),
      b = improve(build(true));
    return better(a, b) ? a : b;
  });
  for (const x of [greedy, insertion, local]) assert(!better(x, exact));
  return { exact, greedy, insertion, local };
}
const city = compare(examples.city),
  cases = [],
  failures = [];
for (let i = 0; i < 220; i++) {
  const input = generate(10 + rand(3)),
    r = compare(input);
  cases.push(r);
  if (better(r.exact, r.local) && failures.length < 6) failures.push({ i, input });
}
const quantile = (values, p) => [...values].sort((a, b) => a - b)[Math.ceil(p * values.length) - 1];
const measures = {};
for (const name of ["exact", "greedy", "insertion", "local"]) {
  const ties = cases.filter((x) => !better(x.exact, x[name])).length;
  const loss = cases.map((x) => x.exact.net - x[name].net);
  measures[name] = {
    ties,
    scoreLosses: loss.filter((v) => v > 0).length,
    meanLoss: loss.reduce((a, b) => a + b) / cases.length,
    maxLoss: Math.max(...loss),
    medianMs: quantile(
      cases.map((x) => x[name].ms),
      0.5,
    ),
  };
}
const stress = [];
for (let i = 0; i < 8; i++) {
  const c = generate(19);
  // Include full dense state spaces, even when every visit is affordable.
  if (i % 2 === 0) c.limit = 40000;
  const res = timed(() => solve(c).best);
  stress.push({ i, ...res });
  if (!i) assert.equal(challenge(c).original.net, res.net);
}
const dense = {
  points: Array(19).fill(1),
  limit: 20,
  late: 0,
  rate: 0,
  xy: Array(20).fill([0, 0]),
  seconds: Array.from({ length: 20 }, (_, i) => Array.from({ length: 20 }, (_, j) => +(i !== j))),
};
const ties = timed(() => solve(dense).best);
assert.equal(ties.orders, "121645100408832000");
// Exclude all ascending consecutive adjacencies. By inclusion-exclusion
// their j-fold intersections have (19-j)! orders. This result is odd and
// beyond the safe integer range.
for (let i = 1; i < 19; i++) dense.seconds[i][i + 1] = 2;
const odd = timed(() => solve(dense).best);
assert.equal(odd.orders, "47106033220679059");
const summary = {
  seed,
  cpu: os.cpus()[0].model,
  platform: process.platform,
  node: process.version,
  cases: cases.length,
  measures,
  p95Ms: quantile(
    stress.map((r) => r.ms),
    0.95,
  ),
  peakMiB: process.resourceUsage().maxRSS / 1024,
};
writeFileSync(
  "dist/bench.json",
  JSON.stringify({ summary, city, cases, failures, stress, ties, odd }) + "\n",
);
console.log(JSON.stringify(summary));
assert(summary.p95Ms < 5000 && summary.peakMiB < 500);
assert(failures.length);
