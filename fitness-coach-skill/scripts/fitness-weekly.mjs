#!/usr/bin/env node
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
  PROFILE_PATH,
  PROGRESS_PATH,
  LOG_DIR,
  wrap,
  readJson,
  calcTargets,
  weekStartStr,
  todayStr,
} from "./fitness-lib.mjs";

const profile = readJson(PROFILE_PATH, null);
const progress = readJson(PROGRESS_PATH, {});
const weekStart = weekStartStr();
const today = todayStr();

let weightLogs = [];
try {
  for (const f of readdirSync(LOG_DIR)) {
    if (!f.endsWith(".json")) continue;
    const date = f.replace(".json", "");
    if (date < weekStart || date > today) continue;
    const log = readJson(join(LOG_DIR, f), null);
    if (log?.weightKg) weightLogs.push({ date, kg: log.weightKg });
  }
} catch {
  weightLogs = [];
}

weightLogs.sort((a, b) => a.date.localeCompare(b.date));
const startKg = progress.startWeightKg ?? profile.weightKg;
const currentKg = progress.currentWeightKg ?? profile.weightKg;
const delta = Math.round((currentKg - startKg) * 10) / 10;
const t = calcTargets(profile);

const lines = [
  wrap(`【周报 ${weekStart} ~ ${today}】`),
  `体重：${startKg} → ${currentKg} kg（${delta >= 0 ? "+" : ""}${delta}）`,
  `目标：${profile.targetJin}斤（${profile.targetKg}kg），还剩 ${(currentKg - profile.targetKg).toFixed(1)} kg`,
  `本周运动：${progress.workoutsThisWeek ?? 0} / ${profile.workoutDaysPerWeek} 次`,
  `打卡：${weightLogs.length} 天有体重记录`,
  "",
];

if (delta > -0.2 && profile.goal === "cut") {
  lines.push("直说：这周几乎没瘦。下周三条：");
  lines.push("1. 每天饮食记全，别漏奶茶零食");
  lines.push("2. 运动日必须练完再打卡");
  lines.push("3. 睡够 7 小时");
} else if (delta <= -0.5) {
  lines.push(`不错，本周 -${Math.abs(delta)}kg。保持 ${t.calories} kcal，别猛减。`);
} else {
  lines.push("正常波动。看趋势不看一天，继续执行。");
}

if (profile.targetKg && currentKg <= profile.targetKg + 0.5) {
  lines.push("", "⚠️ 已接近目标体重。若继续掉秤且乏力，改「维持」别硬减。");
}

lines.push("", "下周发「健身 计划」按周一三五练。");
console.log(lines.join("\n"));
