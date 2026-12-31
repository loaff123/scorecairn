import { parseInput } from "./engine.mjs";
import { examples } from "./examples.mjs";

const $ = (id) => document.getElementById(id);
const put = (id, text) => {
  $(id).textContent = text;
};
const dictionary = {
  download: ["Save report", "保存报告"],
  title: ["What is a control worth?", "检查点该设多少分？"],
  subtitle: [
    "Compare the best routes through and around each control. Adjust its points to see when the winning route changes.",
    "比较经过与跳过某个检查点的最优路线。调整分值，观察最优路线何时发生变化。",
  ],
  course: ["Course", "路线示例"],
  city: ["Melbourne · Outdoor artworks", "墨尔本 · 户外艺术品"],
  tieCase: ["Practice · Tied routes", "练习 · 路线并列"],
  cutoff: ["Practice · Late finish", "练习 · 延迟完赛"],
  custom: ["Edited course", "自定义路线"],
  compare: ["Route comparison", "路线对比"],
  schematic: ["Schematic only", "示意图"],
  best: ["Overall best", "全局最优"],
  base: ["Base", "起终点"],
  visited: ["Visited", "已到访"],
  selected: ["Selected", "选中点"],
  net: ["Net score", "净得分"],
  elapsed: ["Time", "用时"],
  orders: ["Tied orders", "并列顺序数"],
  control: ["Inspect a control", "检查点分析"],
  visit: ["Constraint", "限制条件"],
  include: ["Visit", "经过"],
  skip: ["Skip", "跳过"],
  force: ["Required from", "必经最低分值"],
  tie: ["Tie at", "并列分值"],
  required: ["Required", "必经"],
  optional: ["Optional", "可选"],
  excluded: ["Excluded", "不经过"],
  unreachable: ["Unreachable", "无法到达"],
  requiredText: ["Every winning route visits this control.", "所有最优路线都经过此点。"],
  optionalText: [
    "Winning routes exist both with and without this control.",
    "经过或跳过此点都有最优路线。",
  ],
  excludedText: ["Every winning route skips this control.", "所有最优路线都跳过此点。"],
  unreachableText: [
    "No route can visit this control and return before or at the final cutoff.",
    "没有任何路线可以经过此点并在最晚期限内返回。",
  ],
  apply: ["Apply points", "应用分值"],
  timing: ["Course rules & data", "规则与数据"],
  citySource: [
    "City of Melbourne, Outdoor artworks (CC BY 4.0). Coordinates are rescaled. Points and travel times are simulated.",
    "数据来自墨尔本市 Outdoor artworks（CC BY 4.0）。坐标已缩放，分值与用时均为模拟值。",
  ],
  synthetic: [
    "Synthetic course, times and points for practice.",
    "练习用的路线、用时和分值均为模拟值。",
  ],
  customSource: [
    "Custom input. Check point values, times and coordinate units.",
    "自定义数据，请核对分值、用时和坐标单位。",
  ],
  guide: ["How to read the results", "如何解读结果"],
  guide1: [
    "Start and finish at B. Visit each numbered control at most once. Staying at base is allowed. The highest score after late penalties wins. Among equal scores, the earlier finish wins.",
    "从 B 点出发并回到 B 点。每个编号点最多到访一次，也可以留在起点。扣除迟到罚分后，净得分最高者胜出。同分时先完赛者优先。",
  ],
  guide2: [
    "Select a marker or use the control list. Each view shows one optimal order under that constraint. The count includes all orders tied on both net score and time, including reversals when tied. Lines connect stops in sequence. Nearby markers may shift for clarity. The time matrix determines travel times.",
    "点击图中标记或使用下拉列表选择检查点。每种视图显示相应条件下的一条最优路线。并列数包含净分与用时均相同的所有最优顺序，反向顺序若并列也单独计数。线段按顺序连接各站，过近的标记会错开。用时取自时间矩阵。",
  ],
  guide3: [
    "Thresholds vary one point value at a time from 0 to 10,000. The tie value gives equal net score and finish time for the best visit and skip alternatives. From the required threshold upward every winning route visits the control. A dash means no such value in range. The preview changes only that control. Apply to recompute all routes and thresholds.",
    "每次仅调整一个检查点的分值，范围为 0 到 10000。并列分值表示经过和跳过的最优路线得分及用时均相同。达到必经最低分值后，所有最优路线都经过该点。横线表示范围内无此分值。预览只针对当前点，应用后会重新计算所有路线和阈值。",
  ],
  edit: ["Import or edit course JSON", "导入或编辑路线 JSON"],
  json: ["Course JSON", "路线 JSON"],
  spec: [
    "Use integer tokens without exponents, up to 256 KiB. Set limit to 1–86,400 seconds, late to 0–1,800 extra seconds and rate to 0–1,000 points per started minute. Set points for 1–19 controls, each worth 0–10,000. In xy, list [east, north] pairs from 0 to 1,000, starting with base 0. In seconds, give the square travel matrix in that same order, row to column. Use 0 on the diagonal and 1–200,000 seconds elsewhere, including time at the destination.",
    "使用无指数形式的整数，最大 256 KiB。limit 为 1 至 86400 秒，late 为额外 0 至 1800 秒，rate 为迟到每分钟扣 0 至 1000 分，不足一分钟按一分钟计。points 对应 1 至 19 个检查点，每个 0 至 10000 分。xy 从起点 0 开始，依次填写 [东向, 北向] 坐标，范围均为 0 至 1000。seconds 按同一顺序填写从行到列的时间方阵，对角线为 0，其他位置为 1 至 200000 秒，含到站停留时间。",
  ],
  spec2: [
    "Reports contain the last applied data. Loading JSON, applying points or switching courses replaces drafts. Calculations run locally.",
    "报告包含已应用的数据。载入 JSON、应用分值或切换示例会替换草稿。计算在浏览器内进行。",
  ],
  load: ["Load JSON", "载入 JSON"],
  reset: ["Restore current data", "恢复当前数据"],
  note: [
    "For course setting only. Do not use for navigation or in competition.",
    "仅供设计赛道，请勿用于导航或比赛。",
  ],
  license: ["Licence & data credits", "许可与数据来源"],
  joint: ["Change several point values at once", "同时调整多个分值"],
  jointIntro: [
    "How far must point values move before a different set of visits can tie or beat the current winner? The test lowers visited values and raises skipped ones by the same amount, within 0–10,000. A zero means another set already ties. A different order alone does not count. Apply the changes to update the course and report.",
    "各点分值最多要调整多少，才能使另一组检查点追平或超过当前赢家？测试以相同幅度降低到访点的分值、提高跳过点的分值，限制在 0 至 10000 以内。若结果为零，说明已存在另一组并列最优的点。仅改变顺序不算。应用调整后，路线和报告会更新。",
  ],
  run: ["Find smallest change", "寻找最小调整幅度"],
  radius: ["Change per control", "每点调整幅度"],
  applyJoint: ["Apply these points", "应用这些分值"],
  busy: ["Comparing route orders…", "正在比较路线顺序…"],
  invalid: ["Enter a whole number from 0 to 10,000.", "请输入 0 至 10000 的整数。"],
  workerError: [
    "Calculation failed. Serve these files over HTTP and try again.",
    "计算失败。请通过 HTTP 提供网页文件后重试。",
  ],
};

let experiment = null;
let zh = false,
  report,
  mode = "best",
  id = 1,
  worker,
  source = "city",
  origin = "city",
  busy = false;
const tr = (key) => dictionary[key][Number(zh)];
const text = (en, cn) => (zh ? cn : en);
const selected = () => report.controls[id - 1];
const clock = (t) =>
  [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
const routeText = (r) => r.route.map((v) => v || "B").join(" → ");
function translate() {
  document.documentElement.lang = zh ? "zh-Hans" : "en";
  document.title = "Scorecairn · " + tr("title");
  $("language").lang = zh ? "en" : "zh-Hans";
  put("language", text("简体中文", "English"));
  for (const el of document.querySelectorAll("[data-i]")) el.textContent = tr(el.dataset.i);
  for (const el of document.querySelectorAll("[data-label]"))
    el.setAttribute("aria-label", tr(el.dataset.label));
  if (busy) put("status", tr("busy"));
}

// Place coincident and neighbouring controls in the nearest clear space.
// The travel matrix, never the schematic, defines every leg.
function positions(points, w, h, r) {
  const margin = r + 11,
    result = [];
  const step = 2 * r + 7;
  for (const [x, y] of points) {
    const tx = margin + (x * (w - 2 * margin)) / 1000,
      ty = margin + ((1000 - y) * (h - 2 * margin)) / 1000;
    function fits(a, b) {
      return result.every(([u, v]) => Math.hypot(a - u, b - v) >= step);
    }
    let pos = [tx, ty];
    if (!fits(tx, ty)) {
      let cost = Infinity;
      for (let a = margin; a <= w - margin; a += 6)
        for (let b = margin; b <= h - margin; b += 6) {
          const d = (a - tx) ** 2 + (b - ty) ** 2;
          if (d < cost && fits(a, b)) {
            cost = d;
            pos = [a, b];
          }
        }
    }
    result.push(pos);
  }
  return result;
}

function draw() {
  const rec = mode === "best" ? report.best : selected()[mode];
  const { time, gross, penalty, orders, route, net } = rec;
  const narrow = $("chart").clientWidth < 465;
  const [w, h, r] = narrow ? [374, 340, 15] : [600, 432, 17];
  $("chart").setAttribute("viewBox", "0 0 " + w + " " + h);
  const pos = positions(report.input.xy, w, h, r);
  let svg =
    '<title id="mapTitle">' + tr("compare") + '</title><desc id="mapDesc">' + routeText(rec) + "</desc>";
  svg +=
    '<defs><pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M0 36V0H36" fill="none" stroke="#d5dfe6" stroke-width="1.3"/><circle r="2" fill="#c4cfd9"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/>';
  const path = route.map((i) => pos[i].join(",")).join(" ");
  svg +=
    '<polyline points="' +
    path +
    '" fill="none" stroke="#fff" stroke-width="8"/><polyline points="' +
    path +
    '" fill="none" stroke="#244bc9" stroke-width="3.5"/>';
  for (let i = 1; i < route.length; i++) {
    const [a, b] = pos[route[i - 1]],
      [x, y] = pos[route[i]];
    const ang = (Math.atan2(y - b, x - a) * 180) / Math.PI;
    if (Math.hypot(x - a, y - b) > 2 * r + 17 && route.length > 3)
      svg +=
        '<path d="M-5 -6 7 0 -5 6Z" fill="#244bc9" transform="translate(' +
        (a + x) / 2 +
        " " +
        (b + y) / 2 +
        ") rotate(" +
        ang +
        ')"/>';
  }
  for (const [i, [x, y]] of pos.entries()) {
    const isSelected = i === id,
      visited = route.includes(i);
    const bg = isSelected ? "#ffe152" : visited ? "#244bc9" : "#fff";
    const fg = visited && !isSelected ? "#fff" : "#162336";
    svg += '<g transform="translate(' + x + " " + y + ')"' + (i ? ' data-id="' + i + '"' : "") + ">";
    if (i === 0)
      svg += '<rect x="-14" y="-14" width="28" height="28" transform="rotate(45)" fill="#162336"/>';
    else {
      svg += "<title>" + i + " · " + report.input.points[i - 1] + text(" pts", " 分") + "</title>";
      if (isSelected)
        svg += '<circle r="' + (r + 4) + '" fill="white" stroke="#162336" stroke-width="1.5"/>';
      svg +=
        '<circle r="' +
        r +
        '" stroke="' +
        (visited ? "#244bc9" : "#566678") +
        '" stroke-width="2" fill="' +
        bg +
        '"/>';
    }
    svg +=
      '<text text-anchor="middle" y="5.5" font-size="15" fill="' +
      fg +
      '">' +
      (i || "B") +
      "</text></g>";
  }
  $("chart").innerHTML = svg;
  put("route", routeText(rec));
  put("elapsed", clock(time));
  put("orders", orders);
  put("net", net);
  $("orders").classList.toggle("long", String(orders).length > 8);
  const late = Math.max(0, time - report.input.limit);
  put(
    "breakdown",
    text(
      gross + " points − " + penalty + " penalty · " + (late ? clock(late) + " late" : "On time"),
      gross + " 分 − 罚分 " + penalty + " · " + (late ? "迟到 " + clock(late) : "按时完赛"),
    ),
  );
}
function proposed() {
  return /^[0-9]+$/.test($("price").value) ? $("price").valueAsNumber : NaN;
}
function preview() {
  const n = proposed();
  if (!Number.isInteger(n) || n < 0 || n > 10000) return put("preview", tr("invalid"));
  const { tie, force, state } = selected();
  const prediction =
    state === "unreachable"
      ? state
      : n === tie
        ? "optional"
        : force !== null && n >= force
          ? "required"
          : "excluded";
  put("preview", text("At " + n + " points · ", "设为 " + n + " 分 · ") + tr(prediction));
}

function render() {
  if (!report) return;
  displayExperiment();
  const c = selected();
  const { limit, late, rate, points } = report.input;
  if (!c.with && mode === "with") mode = "best";
  $("with").disabled = !c.with;
  put("with", text("Visit ", "经过 ") + id);
  put("without", text("Skip ", "跳过 ") + id);
  for (const k of ["best", "with", "without"]) $(k).setAttribute("aria-pressed", k === mode);
  put("state", tr(c.state));
  $("state").dataset.kind = c.state;
  put("worth", points[id - 1] + text(" points", " 分"));
  put("meaning", tr(c.state + "Text"));
  for (const [key, r] of [
    ["visit", c.with],
    ["skip", c.without],
  ]) {
    put(key + "Net", r ? r.net : "—");
    put(key + "Time", r ? clock(r.time) : "—");
  }
  put("tie", c.tie ?? "—");
  put("force", c.force ?? "—");
  let line =
    c.force === null
      ? text(
          "No allowed point value makes this visit mandatory.",
          "允许范围内没有分值能让此点成为必经点。",
        )
      : text(
          "At " + c.force + " points or more every winner visits " + id + ".",
          "设为 " + c.force + " 分或更高时，所有最优路线都经过 " + id + " 号点。",
        );
  if (c.tie !== null)
    line +=
      " " + text("Both choices win at " + c.tie + ".", "设为 " + c.tie + " 分时，两种选择并列最优。");
  if (c.with && c.tie === null && c.with.time !== c.without.time)
    line += " " + text("Equal scores favour the faster finish.", "净得分相同时用时较短的路线胜出。");
  put("result", line);
  put("priceLabel", text("Points for control " + id, id + " 号点分值"));
  put(
    "rules",
    text(
      "Time limit " +
        clock(limit) +
        " · Lose " +
        rate +
        " points per started minute late · Final cutoff " +
        clock(limit + late) +
        " inclusive.",
      "时限 " +
        clock(limit) +
        " · 迟到每分钟扣 " +
        rate +
        " 分，不足一分钟按一分钟计 · 最晚完赛时间 " +
        clock(limit + late) +
        "（含）。",
    ),
  );
  put(
    "source",
    tr(source === "city" ? "citySource" : source === "custom" ? "customSource" : "synthetic"),
  );
  draw();
  preview();
}

function choose(i) {
  id = i;
  $("control").value = String(i);
  mode = "best";
  $("price").value = report.input.points[i - 1];
  render();
}

function restore() {
  $("json").value = JSON.stringify(report.input, null, 2).replace(
    /\[\s+([\d,\s]+)\s+\]/g,
    (_, row) => "[" + row.replace(/\s/g, "").replaceAll(",", ", ") + "]",
  );
  put("error", "");
}

function state(value, msg = "") {
  busy = value === "busy";
  $("workspace").setAttribute("aria-busy", busy);
  $("workspace").inert = busy;
  $("status").dataset.state = value;
  put("status", msg);
  $("preset").disabled = busy;
  for (const k of [
    "challenge",
    "applyChallenge",
    "apply",
    "download",
    "load",
    "reset",
    "control",
    "price",
    "json",
  ])
    $(k).disabled = busy || !report;
}
function displayExperiment() {
  $("comparison").hidden = !experiment?.rival;
  put("radius", !experiment ? "—" : (experiment.radius ?? text("None", "无")));
  if (!experiment?.rival) return;
  const { points, repricedOriginal, rival } = experiment;
  put("changes", text("New points in control order · ", "按编号排列的新分值 · ") + points.join(", "));
  const summary = (x) => x.net + text(" net", " 净分") + " · " + clock(x.time) + " · " + routeText(x);
  put("oldSet", text("Original visits · ", "原组合 · ") + summary(repricedOriginal));
  put("newSet", text("Rival visits · ", "竞争组合 · ") + summary(rival));
}
function update(input, choice, attribution, focus = 1, joint = false) {
  worker?.terminate();
  state("busy", tr("busy"));

  $("preset").value = choice;
  put("error", "");
  function failed(reason) {
    worker?.terminate();
    $("preset").value = origin;
    $("workspace").hidden = !report;
    state("error", reason);
  }
  try {
    worker = new Worker(new URL("./worker.mjs", import.meta.url), { type: "module" });
    const pending = worker;
    worker.onerror = () => {
      if (worker === pending) failed(tr("workerError"));
    };
    worker.onmessage = ({ data }) => {
      if (worker !== pending) return;
      if (data.error) return failed(data.error);
      worker.terminate();
      experiment = data.experiment ?? null;
      if (joint) {
        displayExperiment();
        state("ready");
        return;
      }
      report = data.report;
      source = attribution;
      origin = choice;
      $("control").replaceChildren(...report.controls.map((c) => new Option("#" + c.id, c.id)));
      $("workspace").hidden = false;
      restore();
      choose(focus);
      state("ready");
    };
    worker.postMessage({ input, joint });
  } catch {
    failed(tr("workerError"));
  }
}

$("challenge").onclick = () => update(report.input, origin, source, id, true);
$("applyChallenge").onclick = () =>
  update({ ...report.input, points: experiment.points }, "custom", source, id);
$("language").onclick = () => {
  zh = !zh;
  translate();
  render();
};
$("preset").onchange = () => {
  const key = $("preset").value;
  update(examples[key], key, key, key === "city" ? 6 : 1);
};
$("control").onchange = () => choose(Number($("control").value));
$("chart").onclick = (event) => {
  const node = event.target.closest("[data-id]");
  if (node) choose(Number(node.dataset.id));
};
for (const k of ["best", "with", "without"])
  $(k).onclick = () => {
    mode = k;
    render();
  };
$("price").oninput = preview;
$("reprice").onsubmit = (e) => {
  e.preventDefault();
  if (!Number.isInteger(proposed())) return preview();
  const points = report.input.points.slice();
  points[id - 1] = proposed();
  update({ ...report.input, points }, "custom", source, id);
};
$("reset").onclick = restore;
$("json").oninput = () => put("error", "");
$("load").onclick = () => {
  try {
    update(parseInput($("json").value), "custom", "custom");
  } catch (e) {
    put(
      "error",
      e instanceof SyntaxError
        ? text("Invalid JSON syntax.", "JSON 语法有误。")
        : text("", "请检查整数格式、数据范围与矩阵行列。 ") + e.message,
    );
  }
};
$("download").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2) + "\n"], { type: "application/json" }),
  );
  a.download = "scorecairn-report.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
new ResizeObserver(() => {
  if (report && !busy) draw();
}).observe($("chart"));
translate();
update(examples.city, "city", "city", 6);
