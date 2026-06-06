#!/usr/bin/env node
import {
  PROFILE_PATH,
  wrap,
  readJson,
  calcTargets,
  getTodayPlan,
  todayStr,
} from "./fitness-lib.mjs";

const profile = readJson(PROFILE_PATH, null);
const today = todayStr();
const t = calcTargets(profile);
const { isWorkoutDay, plan } = getTodayPlan(profile);

const lines = [wrap(`【今日计划 ${today}】`)];

lines.push(
  `吃：目标 ${t.calories} kcal（蛋白${t.proteinG}g 优先）`,
  "· 早餐 400：鸡蛋2+全麦面包/燕麦",
  "· 午餐 550：一掌蛋白+一拳主食+两拳蔬菜",
  "· 晚餐 450：一掌蛋白+大量蔬菜，主食减半",
  "· 加餐可选：无糖酸奶/水果（饿才吃）",
  "",
);

if (isWorkoutDay && plan) {
  lines.push(`练：${plan.name} · ${plan.focus} · 约 ${plan.minutes} 分钟`);
  plan.exercises.forEach((e, i) => lines.push(`${i + 1}. ${e}`));
  lines.push("", "练完发：健身 练了");
} else {
  lines.push(
    "练：休息日",
    "· 快走 30 分钟 或 拉伸 15 分钟",
    "· 不要报复性加餐",
  );
}

lines.push(
  "",
  "晚上：健身 记体重 + 记饮食",
  "不适就停，头晕乏力去看医生。",
);

console.log(lines.join("\n"));
