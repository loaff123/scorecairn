# What it takes to change the winning controls

On the Melbourne example, a 10-point increase at control 6 erases its score deficit. The fastest route through it still takes 13 seconds longer. An 11-point increase changes the winner. If multiple values can change, a different combination can win with just four points of change per control.

## Setting and scope

[NSW Rogaining’s course-setting guidance](https://nswrogaining.org/Resources/CourseSetting/CourseSetting.htm) asks setters to design fair and interesting courses. [WA rules R29–30](https://wa.rogaine.asn.au/information/competitor-info/rules-of-rogaining) specify a charge for each started minute late, ineligibility after 30 minutes and earlier finish as tiebreaker. The [Woronora event instructions](https://nswrogaining.org/AboutEvents/Events/20NB/FINAL_INSTRUCTIONS.pdf) illustrate ten points per started minute. Check event-specific rules. Shorter allowances, different values and an empty route are modelling options here.

A track viewer such as [RouteGadget](https://routegadget.net/) helps compare actual choices. This tool asks a pre-event question under explicit hypothetical travel times. Would rewarding a control differently change the best attainable score and who has to go there? The orienteering problem and subset tour dynamic programming are established. The contribution here is a reproducible audit that combines full route counts, conditional alternatives and a simultaneous change test. Its utility to setters is a hypothesis. No field trials or participant behaviour data were collected.

## Architecture and proof

The pure JavaScript engine is shared by the CLI and a disposable browser worker. Each recomputation builds one catalogue. The UI discards superseded responses. Travel times are positive integers, may be asymmetric and need not obey the triangle inequality. A leg represents an entire allowed move. The solver never adds intermediate locations to a supplied leg. It cannot express forbidden combinations, time windows or changes of pace.

For set S and last control i, store the earliest arrival T(S,i), its count and one predecessor. A singleton costs the outbound leg. For larger sets, minimize T(S minus i,j) plus the directed leg j to i over all j in S other than i. Add counts on equal minima. Ignore arrivals at or after the inclusive cutoff because a positive return leg is still needed. A slow direct return does not rule out an extension.

For each set, minimize arrival plus the return leg, retaining all tied orders. This reduction preserves every winner. A slower order through the same set has identical gross points, a weakly higher penalty and a strictly worse time. With cap C = limit + late, time t ≤ C and rate r, the fee is r × ceil(max(0,t−limit)/60). Compare net scores first and then smaller t. The empty set has one order and zero time. Counts for an endpoint are at most 18!, within the exact integer range of binary64. Each set fits in an unsigned 64-bit integer since its count is at most 19!. Sums across tied sets use BigInt and serialize as decimal strings. A stable first witness does not resolve ties in the count.

The catalogue takes O(n² 2ⁿ) time and O(n 2ⁿ) space. A final O(n 2ⁿ) scan aggregates the unrestricted optimum and the best routes with and without each control. Keeping parents enables route reconstruction without retaining full paths. The 19-control limit bounds memory. Large courses may still exhaust memory on small devices. The runtime has no third-party dependencies or telemetry.

### One value

At current value p let A and B be the best net scores with and without a control. Every route in the first group gains the same delta when p changes. Their fastest winners within each group stay fixed. At price e = p + B − A their scores match. The first mandatory integer is e if the visiting route is faster, otherwise e+1, with a floor of zero. Values above 10,000 return null. A true tie requires equal time and e in range. Unreachable means no eligible route visits this control. Excluded means an eligible visit loses. Optional means either choice can win. Required means all winners visit. For an unreachable control both thresholds are null.

### Several values

Fix the set S of one original winning order. Find the least integer d for which some other set can tie or win when each value changes by at most d, respecting 0–10,000. For any rival U, only controls in U minus S or S minus U influence the difference. Raising all controls outside S and lowering all inside S to their permitted extremes maximizes every rival’s advantage simultaneously. The advantage cannot decrease as d grows. Binary search therefore needs at most 14 repricings, each O(2ⁿ) using the stored times and subset sums. A tie between sets gives radius zero. Another ordering of the same set does not count. Null means no alternate winning set is possible. The radius limits each change, with no cap on total changes or requirement to conserve the point budget.

The challenge returns one adverse vector, the original route at the initial and revised prices, and a winning rival at the revised prices. Counts here refer to the displayed **set** only. Normal reports aggregate all tied sets satisfying the selected constraint. On the city example the old set drops from 510 to 478 and the rival drops from 500 to 480. No set can close its deficit at radius three, even granting three points per differing control.

## Reproduction and results

Run the commands in the README from the source root. The checked-in evidence is one run. CPU times vary.

* [City traversal](evidence/city.json). Python regenerated the matrix and enumerated 5,748,659 eligible orders across 16,131 sets without subset DP. Pruning a partial route by its direct return is valid here only after checking the return triangle inequalities. The winner, all 28 conditional results and joint radius passed. This separate traversal also bounds every rival at radius three.
* [Exhaustive tests](evidence/oracle.json), seed 710148. Python checked 885,233 partial permutations in 200 generated and 16 constructed cases up to eight controls, 799 conditional pairs, 6,910,691 individual price checks and 2,981 fresh solves. Zero discrepancies after fixing a reversed reconstruction that produced [1,0,0] for a one-control trip. Tests retain this failure, displaced values, duplicate fields and hidden decimals. Cutoff tests distinguish 60 from 61 seconds late and 1,800 from 1,801.
* [Joint tests](evidence/boxes.json), seed 71117. Enumerated all integer vectors through the candidate radius on 120 finite small boxes, plus unreachable and endpoint checks. No alternative at smaller radii. A 19-control counting fixture gives 19! orders. Making each directed i to i+1 leg between controls one second longer under a tight cutoff leaves exactly 47,106,033,220,679,059 orders. Inclusion-exclusion gives the alternating sum of C(18,j) × (19−j)! for j from 0 to 18. Ordinary floating-point accumulation cannot represent that odd result.

### Comparison on identical inputs

[Timings, results, stress cases and six counterexamples](evidence/bench.json). Seed 7101489, Linux, AMD EPYC 9V74, Node 24.22.3, Python 3.12.14. One sequential CPU run per method with the same five-second per-solve acceptance limit. No network, separate tuning or restarts. The 220 synthetic courses have 10–12 controls, Euclidean distances with directed integer perturbations and varying allowances. They are not a representative sample of events.

| Method | Matched score and time | Lost points | Mean points lost | Median ms |
|---|---:|---:|---:|---:|
| Append greedily | 4 | 211 | 76.96 | 0.012 |
| Insert greedily | 43 | 143 | 19.48 | 0.040 |
| Local improvement from both | 172 | 37 | 3.86 | 0.842 |
| Exact including conditional audits | 220 | 0 | 0 | 1.511 |

Both constructions rank marginal net gain per added second with a one-second floor and retain the best feasible prefix. Local search takes the best strict improvement by reversal, removal, relocation, substitution or insertion until stable, then keeps the better start’s result. It tied the exact score but finished later in 11 cases. The exact algorithm costs more and can be impractical beyond the supported size. On Melbourne, append scored 460, insertion and local search 500, and the exact route 510. The [KU Leuven collection](https://www.mech.kuleuven.be/en/mim/op) lists standard instances. The selected archive returned HTTP 503 during this run. No external leaderboard comparison is claimed.

Eight full 19-control solves, four with a generous limit, gave nearest-rank p95 of 1.383 s (the maximum of eight). Process peak RSS was 198.51 MiB against 500 MiB. Separate dense counting fixtures also completed under five seconds. Chromium 156.0.8078.79 at widths 1280, 390 and 320 passed refresh, keyboard, both languages, reprice, joint experiment, cutoff, invalid JSON, coincident coordinates, resource comparison, console and 18 report replays. No axe violations across 27 scans. Mobile viewports were emulated. Physical phones, other browser engines and screen readers remain untested.

## Sources and rights

The [City of Melbourne Outdoor artworks register](https://data.melbourne.vic.gov.au/explore/assets/outdoor-artworks/) was marked CC BY 4.0, modified 3 September 2026. [Frozen numeric extract](evidence/sites.json) lists asset ID, longitude and latitude from geo_point_2d rounded to six decimals. From the first 100 records, locations within about 1,550 m on each axis around (144.963, −37.814) were considered. The nearest was chosen as base, then successive farthest points from the selected set. The API order can change. Use the extract for reproduction.

The local projection uses 88,000 and 111,000 metres per degree, rounded to a 3.2 m grid. Travel takes the ceiling of 1.6 seconds per grid unit of straight-line distance plus 20 seconds per non-base arrival. These are teaching assumptions. Lines can cross water, buildings or closed ground. No images, owner records or descriptions are included. See [licence](LICENSE) for credit. The test-only npm lock includes Playwright and core (Apache-2.0), axe-core (MPL-2.0) and optional fsevents (MIT). None ship in the static site.
