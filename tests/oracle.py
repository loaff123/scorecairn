"""Independent exhaustive scoring and price sweep for small courses."""
from collections import Counter
from copy import deepcopy
from itertools import permutations
import json
from pathlib import Path
from random import Random
import subprocess

SEED = 710148
MAX_POINTS = 10_000


def course(points, seconds, limit, late=0, rate=10):
    xy = [[37 * i, 31 * i] for i in range(len(points) + 1)]
    return dict(points=points, seconds=seconds, xy=xy, limit=limit, late=late, rate=rate)


def edges():
    for delta in [0, 1, 60, 61, 1800, 1801]:
        yield course([500], [[0, 10], [10 + delta, 0]], 20, late=1800)
    # Equal net and equal time on two exclusive routes, including a price
    # precisely at the upper end where becoming required is impossible.
    for p in (65, MAX_POINTS):
        yield course([p, p], [[0, 10, 10], [10, 0, 10], [10, 10, 0]], 20)
    # A tie on net alone. The earlier finish wins even at a price of 10000.
    yield course([9999, 9999], [[0, 10, 11], [10, 0, 10], [10, 10, 0]], 21)
    # The only way back in time goes through an otherwise useless control.
    yield course([100, 0], [[0, 1, 99], [99, 0, 1], [1, 99, 0]], 3)
    # At zero points the detour can also be optional, or already required.
    for back in (2, 3):
        yield course([100, 0], [[0, 1, 9], [back, 0, 1], [1, 9, 0]], 4)
    yield course([0, 0], [[0, 1, 1], [1, 0, 1], [1, 1, 0]], 1, 1800, 1000)
    yield course([1] * 8, [[int(i != j) for i in range(9)] for j in range(9)], 9)
    yield course([1] * 8, [[int(i != j) for i in range(9)] for j in range(9)], 5)
    yield course([0, 50], [[0, 200000, 300], [100, 0, 160], [200, 10, 0]], 10, 500, 0)


def generated():
    rng = Random(SEED)
    for k in range(200):
        n = 8 if k < 4 else 7 if k < 16 else rng.randint(1, 6)
        step = rng.choice([1, 7, 30, 60])
        seconds = [[0 if i == j else step * rng.randint(1, 12)
                    for j in range(n + 1)] for i in range(n + 1)]
        points = [rng.choice([0, 5, 10, 20, 50, 150, 10000]) for _ in range(n)]
        yield course(points, seconds, step * rng.randint(1, 6 * (n + 1)),
                     rng.choice([0, 1, 60, 120, 300, 1800]), rng.choice([0, 1, 10, 50, 1000]))


# Each slot stores the best (net, negative elapsed) and its multiplicity.
def compete(slot, rank, count=1):
    if slot is None or rank > slot[0]:
        return rank, count
    if rank == slot[0]:
        return rank, slot[1] + count
    return slot


def score(data, route):
    t = sum(data['seconds'][a][b] for a, b in zip(route, route[1:]))
    if t > data['limit'] + data['late']:
        return None
    gross = sum(data['points'][i - 1] for i in route[1:-1])
    minutes, extra = divmod(max(t - data['limit'], 0), 60)
    penalty = data['rate'] * (minutes + bool(extra))
    return gross - penalty, -t, gross, penalty


def enumerate_orders(data, stats):
    n = len(data['points'])
    controls = range(1, n + 1)
    best = None
    pairs = [[None, None] for _ in controls]
    for size in range(n + 1):
        for path in permutations(controls, size):
            stats['ordersChecked'] += 1
            row = score(data, (0, *path, 0))
            if row is None:
                continue
            stats['eligibleOrders'] += 1
            key = row[:2]
            best = compete(best, key)
            for i, pair in enumerate(pairs, 1):
                side = int(i in path)
                pair[side] = compete(pair[side], key)
    return best, pairs


def check_witness(data, obj, expected, control=None, visit=None):
    if expected is None:
        assert obj is None
        return
    key, count = expected
    assert obj['orders'] == str(count)
    route = obj['route']
    assert len(route) >= 2 and route[0] == route[-1] == 0
    assert len(set(route[1:-1])) == len(route) - 2
    assert all(type(i) is int and 1 <= i <= len(data['points']) for i in route[1:-1])
    if control is not None:
        assert (control in route) == visit
    row = score(data, route)
    assert row and row[:2] == key
    assert (obj['net'], -obj['time'], obj['gross'], obj['penalty']) == row


def sweep(old, skip, take):
    # Every route containing this control gets exactly the same score shift.
    # Scan every allowed integer price instead of solving for an intersection.
    if take is None:
        return None, None
    tie = force = None
    for price in range(MAX_POINTS + 1):
        key = take[0][0] - old + price, take[0][1]
        if key == skip[0]:
            assert tie is None
            tie = price
        if key > skip[0] and force is None:
            force = price
    return tie, force


def check_control(data, obj, i, skip, take, tie, force):
    assert obj['id'] == i
    check_witness(data, obj['without'], skip, i, False)
    check_witness(data, obj['with'], take, i, True)
    state = 'unreachable' if take is None else (
        'required' if take[0] > skip[0] else 'optional' if take[0] == skip[0] else 'excluded')
    assert obj['state'] == state
    assert obj['tie'] == tie and obj['force'] == force


NODE = """
import { solve } from './site/engine.mjs';
let text = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) text += chunk;
const {cases, samples, invalid} = JSON.parse(text);
const answers = cases.map((x, k) => {
  const report = solve(x);
  const trials = samples[k].map(([id, price]) => {
    const points = x.points.slice();
    points[id-1] = price;
    const r = solve({...x, points});
    return [r.best, r.controls[id-1]];
  });
  return [report, trials];
});
for (const x of invalid) {
  let rejected = false;
  try { solve(x); } catch { rejected = true; }
  if (!rejected) throw Error('Malformed course accepted');
}
console.log(JSON.stringify(answers));
"""


def test_corruption(data, report, expected):
    for field, bad in [('orders', '0'), ('route', [0, 1, 1, 0]), ('route', [0, 0]),
                       ('penalty', 1), ('time', 19), ('net', 501)]:
        witness = deepcopy(report['best'])
        witness[field] = bad
        try:
            check_witness(data, witness, expected)
        except AssertionError:
            continue
        raise AssertionError(f'Corrupted {field} survived')


def main():
    if not __debug__:
        raise RuntimeError('Python assertions must be enabled')
    stats = Counter()
    cases = [*edges(), *generated()]
    samples, expected = [], []
    for data in cases:
        best, pairs = enumerate_orders(data, stats)
        conditions, trials = [], []
        for i, (skip, take) in enumerate(pairs, 1):
            tie, force = sweep(data['points'][i - 1], skip, take)
            if take:
                stats['priceChecks'] += MAX_POINTS + 1
            conditions.append((skip, take, tie, force))
            prices = {0, MAX_POINTS}
            for threshold in (tie, force):
                if threshold is not None:
                    prices.update((threshold - 1, threshold, threshold + 1))
            trials.extend((i, value) for value in sorted(prices) if 0 <= value <= MAX_POINTS)
        samples.append(trials)
        expected.append((best, conditions))

    invalid = [dict(cases[0], **patch) for patch in [
        dict(points=[-1]), dict(seconds=[[0, 0], [10, 0]]), dict(late=1801), dict(limit=0)]]
    batch = subprocess.run(['node', '--input-type=module', '-e', NODE], check=True,
                           input=json.dumps(dict(cases=cases, samples=samples, invalid=invalid)),
                           stdout=subprocess.PIPE, text=True, cwd=Path(__file__).resolve().parents[1])
    answers = json.loads(batch.stdout)
    for k, (data, (best, conditions), (report, trials)) in enumerate(
            zip(cases, expected, answers, strict=True)):
        try:
            assert report['input'] == data
            check_witness(data, report['best'], best)
            for i, (obj, condition) in enumerate(zip(report['controls'], conditions, strict=True), 1):
                check_control(data, obj, i, *condition)
                stats[obj['state']] += 1
            for (i, price), (winner, obj) in zip(samples[k], trials, strict=True):
                edited = deepcopy(data)
                delta = price - edited['points'][i - 1]
                edited['points'][i - 1] = price
                skip, take, tie, force = conditions[i - 1]
                optimum = skip
                if take:
                    take = ((take[0][0] + delta, take[0][1]), take[1])
                    optimum = compete(skip, *take)
                check_witness(edited, winner, optimum)
                check_control(edited, obj, i, skip, take, tie, force)
                stats['repriced'] += 1
        except Exception as exc:
            raise AssertionError(f'Case {k} {json.dumps(data)}') from exc
    test_corruption(cases[0], answers[0][0], expected[0][0])
    print(json.dumps(dict(seed=SEED, cases=len(cases), generated=200, **stats,
                          malformed=len(invalid), corruptions=6, mismatches=0)))


if __name__ == '__main__':
    main()
