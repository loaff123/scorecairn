import { readFileSync, statSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { solve, parseInput, challenge } from "./site/engine.mjs";
import { examples } from "./site/examples.mjs";
function read(path, parser = parseInput) {
  const stat = statSync(path);
  if (!stat.isFile() || stat.size > 262144) throw Error("Expected a regular file up to 256 KiB");
  return parser(new TextDecoder("utf8", { fatal: true }).decode(readFileSync(path)));
}
function decodeReport(text) {
  const tokens = /"(?:[^"\\]|\\.)*"/g;
  if (/[.eE]/.test(text.replace(tokens, ""))) throw Error("Use integer tokens");
  const report = JSON.parse(text);
  if (text.match(tokens)?.length !== JSON.stringify(report).match(tokens)?.length)
    throw Error("Duplicate report key");
  return report;
}
function run(args) {
  const [command, file] = args;
  const print = (x) => console.log(JSON.stringify(x, null, 2));
  if (!args.length) return print(solve(examples.city));
  if (args.length === 1 && !command.startsWith("--")) return print(solve(read(command)));
  if (args.length === 2) {
    if (command === "--example" && Object.hasOwn(examples, file)) return print(examples[file]);
    if (command === "--challenge") return print(challenge(read(file)));
    if (command === "--verify") {
      const report = read(file, decodeReport);
      if (!isDeepStrictEqual(report, solve(report.input))) throw Error("Report differs from replay");
      return console.log("Verified");
    }
  }
  throw Error(
    "Usage: node cli.mjs [input.json | --example city|tie|cutoff | --challenge input.json | --verify report.json]",
  );
}
try {
  run(process.argv.slice(2));
} catch (e) {
  console.error(e instanceof SyntaxError ? "Invalid JSON" : e.message);
  process.exitCode = 1;
}
