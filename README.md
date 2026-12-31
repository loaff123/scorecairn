# Scorecairn

[Open the course explorer · 在线体验](https://loaff123.github.io/scorecairn/)

Control 6 is worth 40 points. Give it 50 and the best route through it ties on score but loses by 13 seconds. Give it 51 and **every winning route has to visit it**.

Scorecairn helps volunteers test small score-orienteering courses before an event. Compare routes that visit and skip a control, see exactly when that choice changes, then check whether small changes across several controls could overturn the result. Each score includes late penalties. Equal scores favour the earlier finish.

## Try the Melbourne example

Use Node 22.18+ in the source directory. No runtime packages or network access are needed.

```sh
node cli.mjs
node cli.mjs --example city > course.json
node cli.mjs course.json > result.json
node cli.mjs --verify result.json
node cli.mjs --challenge course.json
```

The first command produces the [full report](evidence/report.json) for [14 controls](evidence/input.json). One optimal order is `0 → 9 → 11 → 2 → 4 → 8 → 12 → 5 → 7 → 0`. It takes 3,704 seconds, scores 530 and loses 20 for two started minutes late. The reverse ties. The verifier prints `Verified` when a fresh solve reproduces a report from its embedded input. It cannot establish the origin of the data.

For the interactive version, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory site` and open http://127.0.0.1:8000/. Use these checks while drafting a course.

1. Select a marker or use **Inspect a control**. Compare **Visit** and **Skip**. The count covers all optimal orders in the selected view. The line shows one of them.
2. Try 50 then 51 points for control 6. Use **Apply points** to recompute the entire course.
3. Reload the original preset and open **Change several point values at once**. A change of up to four points per control lets another set win. Under those same new points, the old set earns 478 and the rival earns 480. [See the witness](evidence/challenge.json).
4. Try the tied and late-finish presets (`--example tie` and `--example cutoff`). Edit JSON to test your own matrix. Calculations run in a browser worker. A download includes the last applied data. Check it for private information before sharing.

## Write a course

Here is a complete two-control example. Both visits together are too long. Either single visit earns 30 points. The first control wins by one second.

```json
{"limit":600,"late":0,"rate":10,"points":[30,30],"xy":[[500,500],[100,800],[900,200]],"seconds":[[0,200,201],[200,0,500],[200,500,0]]}
```

* Use a UTF-8 JSON object with these six fields, up to 256 KiB. Use integer tokens without exponents. Set 1–19 control values in order, each 0–10,000. The start and finish are the same base, numbered 0. Controls start at 1.
* Include the base first in the coordinate list and travel matrix. Each schematic [east, north] pair uses 0–1,000. The map may move crowded markers for readability. Only the directed matrix determines time. Use 0 on the diagonal and 1–200,000 seconds elsewhere. Include any service time in the incoming leg.
* Set a limit of 1–86,400 seconds, an inclusive late allowance of 0–1,800 seconds, and a penalty of 0–1,000 points per started minute late. Each control may be visited once. Staying at base earns zero.
* The solver assumes fixed additive times. It does not model terrain, safety, team behaviour, access, weather, revisits or intermediate returns. Exactness applies only to the supplied numbers. Use it for course setting. Do not use it for navigation or during competition.

## Evidence

Run `sh tests/run.sh` with Node and Python 3.11+ for offline regression, exhaustive small-course checks and joint-price checks. Leave Python assertions enabled. For the city traversal, benchmarks and browser checks, install Chromium and the locked development packages.

```sh
npm ci --ignore-scripts --no-audit --no-fund
CHROMIUM=/usr/bin/chromium BENCH=1 BROWSER=1 sh tests/run.sh
```

Results and screenshots go to dist/. See the [technical report](REPORT.md) for the algorithm, comparisons and limitations. The [City of Melbourne Outdoor artworks data](https://data.melbourne.vic.gov.au/explore/assets/outdoor-artworks/) supply the example locations under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates were rounded and scaled. Point values and times are simulated. Original code is [MIT licensed](LICENSE).

## 简体中文

墨尔本示例中，6 号检查点原值 40 分。加到 50 分，经过它的最佳路线与跳过它的路线净分相同，却慢了 13 秒。加到 51 分，所有获胜路线都必须经过它。

Scorecairn 帮助定向越野活动的志愿出题人检查小型积分赛道。选择一个点，对比“经过”和“跳过”的最佳路线。修改分值后可以复算，也可展开“同时调整多个分值”，检验获胜检查点组合是否稳定。示例中每点最多调整 4 分就能改变结果，新分值下原组合得 478 分，竞争组合得 480 分。

在源码目录运行 `node cli.mjs` 即可离线体验。示例用时 3704 秒，原始得分 530，迟到 104 秒按两分钟扣 20 分，最终 510 分。运行 `node cli.mjs --challenge evidence/input.json` 查看联合调分方案。用 `node cli.mjs --verify evidence/report.json` 可按报告内的输入复算，不能验证数据来源。

运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory site` 后访问 http://127.0.0.1:8000/，选择“简体中文”。用键盘选择检查点或点击图中标记。结果会列出同分且同时完赛的路线顺序总数，并显示其中一条。报告含已应用的输入。计算在浏览器中完成。

上方 JSON 示例可直接粘贴。支持 1 至 19 个检查点，每点 0 至 10000 分。起终点同为 0 号，坐标和用时矩阵均从 0 号开始。坐标仅用于示意，方向用时以秒为单位，可不对称。时限为 1 至 86400 秒，允许迟到 0 至 1800 秒，超过最晚完赛时间则出局。每迟到一分钟扣 0 至 1000 分，不足一分钟按一分钟计。净分相同则用时短者胜。每点最多访问一次，可留在起点。

运行 `sh tests/run.sh` 可离线验证。完整测试见上方命令和[技术报告](REPORT.md)。示例坐标来自墨尔本市政府 Outdoor artworks 数据集，已按 CC BY 4.0 标注并缩放。分值与耗时为模拟数据。模型不判断地形、通行条件或安全性，不能预测参赛者的实际选择。仅供赛前设计，不用于比赛或导航。
