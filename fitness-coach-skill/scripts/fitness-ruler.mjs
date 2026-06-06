#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { wrap } from "./fitness-lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const ruler = JSON.parse(
  readFileSync(join(ROOT, "data", "portion-ruler.json"), "utf-8"),
);

const lines = [
  wrap(`【${ruler.title}】`),
  ruler.note,
  "",
  "── 记的时候这样写 ──",
  ...ruler.howToLog.map((h) => `· ${h.replace(/^健身 /, "")}`),
  "",
  "── 对照表 ──",
];

for (const r of ruler.rules) {
  if (r.multiplier) {
    lines.push(`${r.keyword[0]}：${r.tip}`);
    continue;
  }
  lines.push(
    `${r.keyword[0]} ≈ ${r.grams}g（${r.category}）— ${r.tip}`,
  );
}

lines.push("", `碗参照：${ruler.bowlRef.homeBowl}`, `面汤碗：${ruler.bowlRef.soupBowl}`);
lines.push("", "没有照片也能用。误差正常，坚持记比精确更重要。");

console.log(lines.join("\n"));
