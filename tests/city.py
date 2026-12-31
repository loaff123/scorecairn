"""Independent exhaustive traversal on the supplied geometry, without subset DP."""
import json
from math import ceil, hypot
from pathlib import Path

base = Path("evidence")
sites = json.loads((base / 'sites.json').read_text())
data = json.loads((base / 'input.json').read_text())
xy = [[500 + round((lon - 144.963)*88000/3.2), 500 + round((lat + 37.814)*111000/3.2)]
      for _, lon, lat in sites]
assert xy == data['xy']
times = [[0 if i == j else ceil(hypot(a-x,b-y)*1.6)+(20 if j else 0)
          for j,(a,b) in enumerate(xy)] for i,(x,y) in enumerate(xy)]
assert times == data['seconds']
count = 0
winners = {}
caps = data['limit'] + data['late']
# A direct return must be a lower bound before pruning this example.
for i in range(len(times)):
    for j in range(len(times)):
        assert times[i][0] <= times[i][j]+times[j][0]

def visit(i, used, t, p):
    global count
    count += 1
    end = t + times[i][0]
    key = (p-data['rate']*ceil(max(0, end-data['limit'])/60), -end)
    if used not in winners or key > winners[used][0]:
        winners[used] = [key,1]
    elif winners[used][0] == key:
        winners[used][1] += 1
    for j in range(1,len(times)):
        if used & (1 << j):
            continue
        arrival = t + times[i][j]
        if arrival + times[j][0] <= caps:
            visit(j, used | (1 << j), arrival, p+data['points'][j-1])

def check(got, records):
    best = max(k for k,n in records)
    orders = sum(n for k,n in records if k == best)
    assert (got['net'],-got['time']) == best
    assert int(got['orders']) == orders
    route = got['route']
    assert route[0]==route[-1]==0 and 0 not in route[1:-1]
    assert len(set(route[1:-1]))==len(route)-2
    assert sum(times[a][b] for a,b in zip(route,route[1:])) == -best[1]
    assert sum(data['points'][i-1] for i in route[1:-1]) == got['gross']

visit(0,0,0,0)
result = json.loads(Path('dist/report.json').read_text())
check(result['best'], list(winners.values()))
for c in result['controls']:
    for present, label in enumerate(['without','with']):
        check(c[label], [v for m,v in winners.items() if (m>>c['id']) & 1 == present])
        assert (c['id'] in c[label]['route']) == bool(present)
# For the city case a radius below the reported one cannot even
# close any rival's gap, allowing one gain per differing control.
exp = json.loads(Path('dist/challenge.json').read_text())
old = sum(1 << v for v in result['best']['route'][1:-1])
radius = exp['radius']
gains = [new-p for new,p in zip(exp['points'],data['points'],strict=True)]
assert max(map(abs,gains))==radius==4
best = winners[old][0]
revised = {}
for mask, ((net,clock),_) in winners.items():
    if mask != old:
        optimistic = (net+(mask^old).bit_count()*(radius-1),clock)
        assert optimistic < best
    revised[mask] = (net+sum(d for i,d in enumerate(gains,1) if mask>>i & 1),clock)
other = sum(1 << v for v in exp['rival']['route'][1:-1])
assert old != other and revised[other] == max(revised.values())
assert revised[old][0] == exp['repricedOriginal']['net']
assert revised[other][0] == exp['rival']['net']
print(json.dumps(dict(cityRoutes=count,eligibleSets=len(winners),net=result['best']['net'],
                      jointRadius=radius,mismatches=0)))
