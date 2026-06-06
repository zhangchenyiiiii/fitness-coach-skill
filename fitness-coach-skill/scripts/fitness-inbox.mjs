#!/usr/bin/env node
/**
 * 健身 微信入站路由
 * 用法: node scripts/fitness-inbox.mjs "健身 状态"
 */
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PREFIX,
  PROFILE_PATH,
  PROGRESS_PATH,
  wrap,
  readJson,
  writeJson,
  addCheckin,
  readDayLog,
  writeDayLog,
  estimateMealCalories,
  buildMealAdvice,
  todayStr,
} from "./fitness-lib.mjs";
import { lookupMeal } from "./fitness-food.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const raw = process.argv.slice(2).join(" ").trim();

function runScript(name) {
  return execFileSync("node", [`scripts/${name}`], {
    cwd: ROOT,
    encoding: "utf-8",
    shell: true,
  }).trim();
}

if (!raw) {
  console.log(wrap("请输入指令。发「健身 帮助」看列表。"));
  process.exit(0);
}

if (!raw.startsWith(PREFIX)) {
  console.log(wrap("消息须以「健身」开头"));
  process.exit(1);
}

const body = raw.replace(/^健身\s*/, "").trim();
const profile = readJson(PROFILE_PATH, null);
const progress = readJson(PROGRESS_PATH, { checkins: [] });
const today = todayStr();
const dayLog = readDayLog(today);

function help() {
  return [
    wrap("【指令】"),
    "健身 状态 — 今日目标与进度",
    "健身 计划 — 今天练什么、吃多少",
    "健身 记体重 59.5 — 打卡体重(kg)",
    "健身 分量尺 — 用手估克数对照表",
    "健身 查热量 一掌鸡胸+半碗饭 — 用手量词",
    "健身 记饮食 午饭鸡胸肉沙拉 — 记一餐并给建议",
    "健身 练了 — 标记今天运动完成",
    "健身 周报 — 本周总结",
    "健身 帮助 — 本列表",
  ].join("\n");
}

if (!body || /^帮助|help$/i.test(body)) {
  console.log(help());
  process.exit(0);
}

if (/^状态|进度$/.test(body)) {
  console.log(runScript("fitness-status.mjs"));
  process.exit(0);
}

if (/^计划|今日计划|今日$/.test(body)) {
  console.log(runScript("fitness-plan.mjs"));
  process.exit(0);
}

if (/^分量尺|标准尺|怎么估|手量$/.test(body)) {
  console.log(runScript("fitness-ruler.mjs"));
  process.exit(0);
}

if (/^周报|本周$/.test(body)) {
  console.log(runScript("fitness-weekly.mjs"));
  process.exit(0);
}

const weightMatch = body.match(/^记体重\s+([\d.]+)/);
if (weightMatch) {
  const kg = parseFloat(weightMatch[1]);
  if (Number.isNaN(kg) || kg < 35 || kg > 150) {
    console.log(wrap("体重数字不合理，示例：健身 记体重 59.5"));
    process.exit(1);
  }
  dayLog.weightKg = kg;
  writeDayLog(dayLog);
  profile.weightKg = kg;
  profile.weightJin = Math.round(kg * 2 * 10) / 10;
  writeJson(PROFILE_PATH, profile);
  progress.currentWeightKg = kg;
  const sameDay = progress.lastActiveDate === today;
  progress.streak = sameDay ? progress.streak : (progress.lastActiveDate ? (progress.streak ?? 0) + 1 : 1);
  writeJson(PROGRESS_PATH, progress);
  addCheckin(progress, "weight", kg);
  const left = (kg - profile.targetKg).toFixed(1);
  console.log(
    wrap(
      `已记录 ${kg}kg（${profile.weightJin}斤）。距目标 ${profile.targetJin}斤还差 ${left}kg。固定时间每天称。`,
    ),
  );
  process.exit(0);
}

const calorieMatch = body.match(/^查热量\s+(.+)/);
if (calorieMatch) {
  const desc = calorieMatch[1].trim();
  const db = lookupMeal(desc);
  if (!db.items.length) {
    console.log(wrap(`没认出「${desc}」。写具体菜名，如：鸡胸肉+米饭+西兰花`));
    process.exit(0);
  }
  const lines = db.items.map(
    (i) => `${i.name} ${i.grams}g ≈ ${i.kcal} kcal（${i.portionMethod}）`,
  );
  lines.push(`合计 ${db.totalKcal} kcal · 蛋白 ${db.totalProtein}g`);
  if (db.unmatched.length) lines.push(`未识别：${db.unmatched.join("、")}`);
  lines.push("数据来源：中国食物成分表常见项（本地库）");
  console.log(wrap(lines.join("\n")));
  process.exit(0);
}

function normalizeMealDesc(desc) {
  return desc.replace(/\s+/g, "").replace(/^健身/, "").toLowerCase();
}

const mealMatch = body.match(/^记饮食\s+(.+)/);
if (mealMatch) {
  const desc = mealMatch[1].trim();
  const est = estimateMealCalories(desc);
  const mealEntry = {
    desc,
    kcal: est.kcal,
    protein: est.protein ?? 0,
    note: est.note,
    at: new Date().toISOString(),
  };
  const norm = normalizeMealDesc(desc);
  const existingIdx = dayLog.meals.findIndex((m) => normalizeMealDesc(m.desc) === norm);
  const updated = existingIdx >= 0;
  if (updated) {
    dayLog.meals[existingIdx] = mealEntry;
  } else {
    dayLog.meals.push(mealEntry);
    addCheckin(progress, "meal", desc, `${est.kcal}kcal`);
  }
  writeDayLog(dayLog);
  const total = dayLog.meals.reduce((s, m) => s + m.kcal, 0);
  const advice = buildMealAdvice(profile, dayLog, est.kcal);
  const action = updated ? "已更新（同餐不重复记）" : "已记";
  console.log(
    wrap(
      `${action}：${desc}\n${est.kcal} kcal（${est.note}）\n${est.items?.map((i) => `· ${i.name} ${i.grams}g：${i.portionMethod}`).join("\n") || ""}\n今日合计约 ${total} kcal${advice}\n拿不准先发：健身 分量尺`,
    ),
  );
  process.exit(0);
}

if (/^练了|运动完成|打卡运动/.test(body)) {
  dayLog.workoutDone = true;
  dayLog.workoutNote = body.replace(/^(练了|运动完成|打卡运动)\s*/, "") || "完成";
  writeDayLog(dayLog);
  progress.workoutsThisWeek = (progress.workoutsThisWeek ?? 0) + 1;
  writeJson(PROGRESS_PATH, progress);
  addCheckin(progress, "workout", true, dayLog.workoutNote);
  console.log(wrap("✓ 今日运动已打卡。拉伸 5 分钟，明早空腹称重。"));
  process.exit(0);
}

console.log(wrap(`未识别：「${body}」\n\n${help()}`));
