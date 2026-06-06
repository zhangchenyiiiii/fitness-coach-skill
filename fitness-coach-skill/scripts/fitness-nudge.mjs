#!/usr/bin/env node
/**
 * 推送：morning | evening | weekly
 * 用法: node scripts/fitness-nudge.mjs morning [--cron]
 */
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PROFILE_PATH,
  wrap,
  readJson,
  getTodayPlan,
  readDayLog,
  todayStr,
} from "./fitness-lib.mjs";

const mode = process.argv[2] || "morning";
const cron = process.argv.includes("--cron");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const profile = readJson(PROFILE_PATH, null);
const today = todayStr();
const dayLog = readDayLog(today);
const { isWorkoutDay, plan } = getTodayPlan(profile);

if (!profile) process.exit(0);

if (mode === "morning") {
  const lines = [
    wrap(`【早 ${today}】`),
    isWorkoutDay
      ? `今天练日：${plan?.name ?? "全身"}。先喝水，早饭别跳过。`
      : "今天休息。控饮食，晚饭主食减半。",
    "空腹称体重 → 健身 记体重 __",
    "看计划 → 健身 计划",
  ];
  console.log(lines.join("\n"));
  process.exit(0);
}

if (mode === "evening") {
  if (cron && dayLog.weightKg && dayLog.meals.length >= 2 && dayLog.workoutDone) {
    process.exit(0);
  }
  const missing = [];
  if (!dayLog.weightKg) missing.push("体重");
  if (dayLog.meals.length < 2) missing.push("饮食");
  if (isWorkoutDay && !dayLog.workoutDone) missing.push("运动打卡");
  const lines = [
    wrap(`【晚 ${today}】`),
    missing.length
      ? `还差：${missing.join("、")}。现在补。`
      : "今日打卡齐。明早继续。",
    "健身 记体重 · 健身 记饮食 · 健身 练了",
  ];
  console.log(lines.join("\n"));
  process.exit(0);
}

if (mode === "weekly") {
  const out = execFileSync("node", ["scripts/fitness-weekly.mjs"], {
    cwd: ROOT,
    encoding: "utf-8",
    shell: true,
  });
  console.log(out.trim());
  process.exit(0);
}

process.exit(1);
