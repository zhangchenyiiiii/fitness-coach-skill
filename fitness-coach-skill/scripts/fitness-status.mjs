#!/usr/bin/env node
import {
  PREFIX,
  PROFILE_PATH,
  PROGRESS_PATH,
  wrap,
  readJson,
  calcTargets,
  getTodayPlan,
  readDayLog,
  todayStr,
} from "./fitness-lib.mjs";

const profile = readJson(PROFILE_PATH, null);
const progress = readJson(PROGRESS_PATH, {});
const today = todayStr();
const dayLog = readDayLog(today);

if (!profile) {
  console.log(wrap("档案缺失，请联系管理员检查 data/profile.json"));
  process.exit(1);
}

const t = calcTargets(profile);
const { isWorkoutDay, plan } = getTodayPlan(profile);
const mealKcal = dayLog.meals.reduce((s, m) => s + m.kcal, 0);

const lines = [
  wrap(`【状态 ${today}】`),
  `${profile.displayName} · ${profile.weightKg}kg（${profile.weightJin}斤）→ 目标 ${profile.targetJin}斤`,
  `BMI ${t.bmi} · 每日摄入目标 ${t.calories} kcal`,
  `蛋白 ${t.proteinG}g · 碳水 ${t.carbG}g · 脂肪 ${t.fatG}g`,
  "",
  isWorkoutDay
    ? `今天练：${plan.name}（${plan.minutes}分钟）→ 发「健身 计划」看动作`
    : "今天休息。散步 6000 步或拉伸 15 分钟。",
  "",
  `今日：体重${dayLog.weightKg ? ` ${dayLog.weightKg}kg ✓` : " 未称"} · 饮食约 ${mealKcal || 0} kcal · 运动${dayLog.workoutDone ? " ✓" : " 未打卡"}`,
  `本周运动 ${progress.workoutsThisWeek ?? 0}/${profile.workoutDaysPerWeek} 次 · 连续打卡 ${progress.streak ?? 0} 天`,
];

if (profile.safetyNotes?.length) {
  lines.push("", "⚠️ " + profile.safetyNotes[0]);
}

console.log(lines.join("\n"));
