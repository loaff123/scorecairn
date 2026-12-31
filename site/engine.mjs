// Integer scores, integer seconds, exact order counts. The base is vertex zero.
const insist = (b, why) => {
  if (!b) throw Error(why);
};
const int = (x, l, h) => Number.isInteger(x) && l <= x && x <= h;
const row = (r, n) => Array.isArray(r) && r.length === n;
export function validate(x) {
  insist(
    x &&
      typeof x === "object" &&
      Object.keys(x).sort().join("|") === "late|limit|points|rate|seconds|xy" &&
      Object.keys(x).length === 6,
    "Expected limit, late, rate, points, xy and seconds",
  );
  const { limit, late, rate, points, xy, seconds } = x;
  insist(
    int(limit, 1, 86400) && int(late, 0, 1800) && int(rate, 0, 1000),
    "Check time limit, late allowance and penalty rate",
  );
  insist(Array.isArray(points) && int(points.length, 1, 19), "Use 1 to 19 controls");
  const m = points.length + 1;
  insist(row(xy, m) && row(seconds, m), "Include the base at index zero in xy and seconds");
  for (let i = 0; i < m; i++) {
    if (i) insist(int(points[i - 1], 0, 10000), "Invalid points for control " + i);
    insist(
      row(xy[i], 2) && int(xy[i][0], 0, 1000) && int(xy[i][1], 0, 1000),
      "Invalid coordinates at " + i,
    );
    insist(row(seconds[i], m), "Invalid travel row " + i);
    for (let j = 0; j < m; j++)
      insist(
        i === j ? seconds[i][j] === 0 : int(seconds[i][j], 1, 200000),
        "Invalid leg " + i + " to " + j,
      );
  }
  return x;
}
export function parseInput(text) {
  insist(
    typeof text === "string" && text.length <= 262144 && new TextEncoder().encode(text).length <= 262144,
    "Input exceeds 256 KiB",
  );
  const tokens = /"(?:[^"\\]|\\.)*"/g;
  insist(!/[.eE]/.test(text.replace(tokens, "")), "Use integers without exponents");
  const x = validate(JSON.parse(text));
  insist(text.match(tokens)?.length === 6, "Duplicate key or unexpected string");
  return x;
}

const index = (b) => 31 - Math.clz32(b);
const bit = (m) => m & -m;

// For each visited set and last vertex store a shortest prefix. Any slower
// prefix loses with every continuation, even when the late charge is flat.
function catalogue(input) {
  const { points, seconds, limit, late, rate } = validate(input);
  const n = points.length,
    size = 1 << n,
    cap = limit + late;
  const times = new Int32Array(size * n),
    parent = new Int8Array(size * n);
  // At most 18! prefixes end at a fixed last control, exactly representable.
  const ways = new Float64Array(size * n);
  const finish = new Int32Array(size),
    last = new Int8Array(size),
    orders = new BigUint64Array(size);
  const fees = new Int32Array(size);
  orders[0] = 1n;
  for (let mask = 1; mask < size; mask++) {
    let fastest = cap + 1,
      count = 0n;
    for (let bits = mask; bits; bits ^= bit(bits)) {
      const b = bit(bits),
        i = index(b),
        rest = mask ^ b,
        slot = mask * n + i;
      let best = rest ? cap : seconds[0][i + 1],
        total = rest ? 0 : 1;
      for (let r = rest; r; r ^= bit(r)) {
        const j = index(bit(r)),
          prev = rest * n + j;
        if (!times[prev]) continue;
        const t = times[prev] + seconds[j + 1][i + 1];
        if (t < best) {
          best = t;
          total = ways[prev];
          parent[slot] = j;
        } else if (t === best) total += ways[prev];
      }
      if (best >= cap) continue;
      times[slot] = best;
      ways[slot] = total;
      const back = best + seconds[i + 1][0];
      if (back < fastest) {
        fastest = back;
        count = BigInt(total);
        last[mask] = i;
      } else if (back === fastest) count += BigInt(total);
    }
    if (fastest <= cap) {
      finish[mask] = fastest;
      orders[mask] = count;
      fees[mask] = rate * Math.ceil(Math.max(0, fastest - limit) / 60);
    }
  }
  function route(mask) {
    const path = [0];
    let i = last[mask];
    while (mask) {
      path.push(i + 1);
      const j = parent[mask * n + i];
      mask ^= 1 << i;
      i = j;
    }
    return [0, ...path.reverse()];
  }
  function describe(mask, net, count = orders[mask]) {
    return {
      net,
      gross: net + fees[mask],
      time: finish[mask],
      penalty: fees[mask],
      orders: String(count),
      route: route(mask),
    };
  }
  const nets = new Int32Array(size);
  function price(values) {
    for (let m = 1; m < size; m++) {
      const p = m ^ bit(m);
      nets[m] = nets[p] + fees[p] + values[index(bit(m))] - fees[m];
    }
  }
  price(points);
  return { size, finish, nets, orders, describe, price };
}
function rank(a, b) {
  return a.net - b.net || b.time - a.time;
}
export function solve(input) {
  const { size, finish, nets, orders, describe } = catalogue(input),
    n = input.points.length;
  // Buckets 0..n-1 include a control, n..2n-1 exclude it. The last is unrestricted.
  const winner = new Int32Array(2 * n + 1).fill(-1),
    counts = Array(2 * n + 1).fill(0n);
  function consider(k, m) {
    const a = winner[k];
    if (a < 0 || nets[m] > nets[a] || (nets[m] === nets[a] && finish[m] < finish[a])) {
      winner[k] = m;
      counts[k] = orders[m];
    } else if (nets[m] === nets[a] && finish[m] === finish[a]) counts[k] += orders[m];
  }
  for (let m = 0; m < size; m++)
    if (!m || finish[m]) {
      consider(2 * n, m);
      for (let i = 0; i < n; i++) consider((m >> i) & 1 ? i : i + n, m);
    }
  const get = (k) => (winner[k] < 0 ? null : describe(winner[k], nets[winner[k]], counts[k]));
  const controls = input.points.map((p, i) => {
    const yes = get(i),
      no = get(i + n);
    const diff = yes ? rank(yes, no) : 0;
    const state = !yes ? "unreachable" : diff > 0 ? "required" : diff === 0 ? "optional" : "excluded";
    let tie = null,
      force = null;
    if (yes) {
      const equal = p + no.net - yes.net;
      if (yes.time === no.time && int(equal, 0, 10000)) tie = equal;
      const first = Math.max(0, equal + Number(yes.time >= no.time));
      if (first <= 10000) force = first;
    }
    return { id: i + 1, with: yes, without: no, state, tie, force };
  });
  return { input, best: get(2 * n), controls };
}

// Every rival simultaneously gains its greatest possible advantage when
// original controls get cheaper and all others get dearer. One pass per radius.
export function challenge(input) {
  const { nets, finish, size, price, describe } = catalogue(input);
  function top(skip) {
    let a = -1;
    for (let m = 0; m < size; m++)
      if (
        m !== skip &&
        (!m || finish[m]) &&
        (a < 0 || nets[m] > nets[a] || (nets[m] === nets[a] && finish[m] < finish[a]))
      )
        a = m;
    return a;
  }
  const m = top(-1),
    original = describe(m, nets[m]);
  function trial(radius) {
    const points = input.points.map((p, i) =>
      m & (1 << i) ? Math.max(0, p - radius) : Math.min(10000, p + radius),
    );
    price(points);
    const a = top(m);
    return a >= 0 && (nets[a] > nets[m] || (nets[a] === nets[m] && finish[a] <= finish[m]))
      ? { radius, points, original, repricedOriginal: describe(m, nets[m]), rival: describe(a, nets[a]) }
      : null;
  }
  let lo = -1,
    hi = 10001,
    hit = null;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1,
      result = trial(mid);
    if (result) {
      hit = result;
      hi = mid;
    } else lo = mid;
  }
  return hit ?? { radius: null, points: null, original, repricedOriginal: null, rival: null };
}
