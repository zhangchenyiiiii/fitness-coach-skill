import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lookupMeal } from "./fitness-food.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const PREFIX = "健身";
export const PROFILE_PATH = join(ROOT, "data", "profile.json");
export const PROGRESS_PATH = join(ROOT, "data", "progress.json");
export const LOG_DIR = join(ROOT, "data", "log");

export function wrap(text) {
  const t = text.trim();
  return t.startsWith(PREFIX) ? t : `${PREFIX} ${t}`;
}

export function readJson(path, fallback) {
  try {
    return JSON.parse(readFileSync(path, "utf-8"));
  } catch {
    return fallback;
  }
}

export function writeJson(path, data) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2), "utf-8");
}

export function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function weekStartStr(d = new Date()) {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const mon = new Date(d);
  mon.setDate(d.getDate() + diff);
  return mon.toISOString().slice(0, 10);
}

export function calcBmr(profile) {
  const w = profile.weightKg;
  const h = profile.heightCm;
  const a = profile.age;
  if (profile.gender === "male") {
    return 10 * w + 6.25 * h - 5 * a + 5;
  }
  return 10 * w + 6.25 * h - 5 * a - 161;
}

export function activityFactor(level) {
  const map = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
  };
  return map[level] ?? 1.375;
}

export function calcTdee(profile) {
  const bmr = calcBmr(profile);
  const factor = activityFactor(profile.activityLevel ?? "light");
  return Math.round(bmr * factor);
}

export function calcTargets(profile) {
  const tdee = calcTdee(profile);
  let calories = tdee;
  if (profile.goal === "cut") calories = tdee - 400;
  if (profile.goal === "muscle") calories = tdee + 300;
  const proteinG = Math.round(profile.weightKg * 1.6);
  const fatG = Math.round((calories * 0.25) / 9);
  const carbG = Math.round((calories - proteinG * 4 - fatG * 9) / 4);
  const bmi = profile.weightKg / (profile.heightCm / 100) ** 2;
  return {
    bmr: Math.round(calcBmr(profile)),
    tdee,
    calories,
    proteinG,
    fatG,
    carbG: Math.max(carbG, 80),
    bmi: Math.round(bmi * 10) / 10,
  };
}

const HOME_PLANS = [
  {
    name: "全身燃脂 A",
    focus: "心肺 + 核心",
    minutes: 35,
    exercises: [
      "热身 5 分钟：开合跳 30s × 3 组，组间走 30s",
      "深蹲 15×3（慢下快起，膝盖对齐脚尖）",
      "俯卧撑（可跪姿）10×3",
      "平板支撑 30s×3",
      "高抬腿 30s×3",
      "拉伸 5 分钟",
    ],
  },
  {
    name: "臀腿塑形 B",
    focus: "臀腿 + 有氧",
    minutes: 40,
    exercises: [
      "热身 5 分钟：原地快走 + 髋部绕环",
      "臀桥 15×4（顶峰夹臀 1 秒）",
      "弓步蹲 每侧 10×3",
      "侧抬腿 每侧 15×3",
      "波比跳（或退阶：深蹲+举手）8×3",
      "拉伸：大腿前侧、臀部各 30s",
    ],
  },
  {
    name: "上肢紧致 C",
    focus: "上肢 + 拉伸",
    minutes: 35,
    exercises: [
      "热身 5 分钟：手臂绕环 + 肩胛激活",
      "俯卧撑（跪姿可）12×3",
      "反向划船（毛巾挂门/桌下）10×3",
      "侧平举（水瓶）15×3",
      "三头撑（凳沿）10×3",
      "全身拉伸 8 分钟",
    ],
  },
];

export function getTodayPlan(profile, date = new Date()) {
  const dow = date.getDay();
  const schedule = profile.workoutSchedule ?? [1, 3, 5];
  const isWorkoutDay = schedule.includes(dow);
  const planIndex = schedule.indexOf(dow);
  const plan = planIndex >= 0 ? HOME_PLANS[planIndex % HOME_PLANS.length] : null;
  return { isWorkoutDay, plan, schedule };
}

export function readDayLog(date = todayStr()) {
  const path = join(LOG_DIR, `${date}.json`);
  return readJson(path, {
    date,
    weightKg: null,
    meals: [],
    workoutDone: false,
    workoutNote: "",
    waterCups: 0,
  });
}

export function writeDayLog(log) {
  writeJson(join(LOG_DIR, `${log.date}.json`), log);
}

export function addCheckin(progress, type, value, note = "") {
  const entry = { date: todayStr(), type, value, note, at: new Date().toISOString() };
  progress.checkins = progress.checkins ?? [];
  progress.checkins.push(entry);
  if (progress.checkins.length > 120) {
    progress.checkins = progress.checkins.slice(-120);
  }
  progress.lastActiveDate = todayStr();
  writeJson(PROGRESS_PATH, progress);
  return entry;
}

export function estimateMealCalories(text) {
  const db = lookupMeal(text);
  if (db.items.length > 0) {
    const detail = db.items.map((i) => `${i.name}${i.grams}g`).join("+");
    return {
      kcal: db.totalKcal,
      protein: db.totalProtein,
      note: `成分表匹配：${detail}`,
      items: db.items,
      unmatched: db.unmatched,
      source: "china-food-common",
    };
  }
  const t = text.toLowerCase();
  if (/面|粉|饺子|包子/.test(t)) return { kcal: 500, note: "关键词兜底·主食中等份" };
  if (/奶茶|饮料|可乐/.test(t)) return { kcal: 350, note: "关键词兜底·含糖饮料" };
  if (/沙拉|轻食/.test(t)) return { kcal: 350, note: "关键词兜底·轻食" };
  if (/鸡|鱼|虾|牛肉|瘦肉/.test(t) && /饭|面/.test(t)) return { kcal: 550, note: "关键词兜底·荤素主食" };
  if (/水果|酸奶/.test(t)) return { kcal: 150, note: "关键词兜底·加餐" };
  if (/早餐|早饭/.test(t)) return { kcal: 400, note: "关键词兜底·早餐" };
  if (/午饭|午餐/.test(t)) return { kcal: 550, note: "关键词兜底·午餐" };
  if (/晚饭|晚餐/.test(t)) return { kcal: 450, note: "关键词兜底·晚餐" };
  return { kcal: 400, note: "未识别具体食物，写菜名更准确，如：健身 查热量 鸡胸肉+米饭" };
}

export function buildMealAdvice(profile, dayLog, lastMealKcal) {
  const t = calcTargets(profile);
  const eaten = dayLog.meals.reduce((s, m) => s + m.kcal, 0);
  const left = t.calories - eaten;
  const proteinEaten = dayLog.meals.reduce((s, m) => s + (m.protein ?? 0), 0);
  const proteinLeft = Math.max(0, t.proteinG - proteinEaten);

  const lines = ["", "── 摄入后建议 ──", `今日目标 ${t.calories} kcal · 已摄入约 ${eaten} · 还剩 ${left} kcal`];

  if (left < 0) {
    lines.push("超了。晚饭跳过主食，只做蔬菜汤或散步 30 分钟。");
    return lines.join("\n");
  }
  if (left < 400) {
    lines.push(`晚饭：蔬菜为主，蛋白 ${Math.min(80, proteinLeft)}g 左右（鸡胸/虾/豆腐），别再加主食。`);
  } else if (left < 700) {
    lines.push(`晚饭：一掌蛋白 + 半碗饭或红薯 + 蔬菜。蛋白还差约 ${proteinLeft}g。`);
  } else {
    lines.push(`下一餐：蛋白优先（鸡胸/蛋/豆腐），主食一拳，蔬菜两拳。蛋白还差约 ${proteinLeft}g。`);
  }
  if (/奶茶|可乐|炸|火锅/.test(dayLog.meals.map((m) => m.desc).join(""))) {
    lines.push("直说：今天有高热量项，明天换无糖饮，别连续。");
  }
  return lines.join("\n");
}
