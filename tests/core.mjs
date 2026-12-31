import { examples } from "../site/examples.mjs";
import { solve, parseInput } from "../site/engine.mjs";
import { writeFileSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const report = readFileSync("dist/report.json", "utf8"),
  raw = readFileSync("dist/input.json", "utf8");
assert.deepEqual(parseInput(raw), examples.city);
for (const x of [
  "",
  raw.replace("3600", "3600.00000000000001"),
  raw.replace("3600", "36e2"),
  raw.replace("{", '{"limit":1,'),
  raw + " ".repeat(262144),
])
  assert.throws(() => parseInput(x));
const bad = JSON.parse(report);
// Regression for the very first route reconstruction error.
bad.best.route.shift();
bad.best.route.push(0);
for (const [name, data] of [
  ["damaged", JSON.stringify(bad)],
  ["rounded", report.replace('"net": 510', '"net": 510.000000000000001')],
  ["duplicate", report.replace('"net": 510', '"net": 0,"net": 510')],
]) {
  const file = "dist/" + name + ".json";
  writeFileSync(file, data);
  const run = spawnSync(process.execPath, ["cli.mjs", "--verify", file]);
  assert.equal(run.status, 1);
  assert.match(run.stderr.toString(), /Report differs|integer tokens|Duplicate/);
}
const c = solve(examples.cutoff);
assert.equal(c.controls[0].with.penalty, 10);
assert.equal(c.controls[1].with.penalty, 20);
assert.equal(c.controls[2].with.penalty, 300);
assert.equal(c.controls[3].with, null);
assert.equal(solve(examples.tie).best.orders, "4");
console.log("Rejected displaced base, duplicate key and hidden decimal. Checked 60/61 and 1800/1801.");
