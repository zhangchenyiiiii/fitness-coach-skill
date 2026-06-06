#!/usr/bin/env node
/**
 * 食物热量查询（中国食物成分表常见项 + 本地库）
 * 用法: node scripts/fitness-food.mjs "鸡胸肉+米饭"
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FOODS = JSON.parse(
  readFileSync(join(ROOT, "data", "foods-common.json"), "utf-8"),
);
const RULER = JSON.parse(
  readFileSync(join(ROOT, "data", "portion-ruler.json"), "utf-8"),
);

const MEAL_PREFIX = /^(早饭|早餐|午饭|午餐|晚饭|晚餐|宵夜|夜宵)/;
const SEGMENT_PATTERNS = [
  /^(一掌鸡胸|一掌鸡肉|一掌瘦肉|一掌牛肉|一掌虾仁|一掌豆腐|一掌肉|一掌蛋白)/,
  /^(半掌鸡胸|半掌肉)/,
  /^(半碗饭|半碗米饭|半碗)/,
  /^(一碗饭|一碗米饭|一碗面|一碗)/,
  /^(一拳饭|一拳主食|一拳)/,
  /^(两把[\u4e00-\u9fff]{1,4}|两捧[\u4e00-\u9fff]{1,4})/,
  /^(一把[\u4e00-\u9fff]{1,4}|一捧[\u4e00-\u9fff]{1,4})/,
  /^(一杯奶|一杯牛奶|一杯奶茶|一杯)/,
  /^(一个鸡蛋|一个蛋|一颗蛋)/,
];

const ALIAS_INDEX = FOODS.flatMap((food) => {
  const entries = [{ alias: food.name, food, priority: food.name.length + 10 }];
  for (const alias of food.aliases || []) {
    entries.push({ alias, food, priority: alias.length });
  }
  return entries;
}).sort((a, b) => b.priority - a.priority);

function normalize(s) {
  return s.replace(/\s+/g, "").toLowerCase();
}

function stripMealPrefix(text) {
  return text.trim().replace(MEAL_PREFIX, "").trim();
}

function stripPortionPrefix(token) {
  return token
    .replace(/^(早饭|早餐|午饭|午餐|晚饭|晚餐)/, "")
    .replace(/^(小份|大份)/, "")
    .trim();
}

function findFood(token) {
  const t = normalize(stripPortionPrefix(token));
  if (!t || t.length < 1) return null;

  if (/半碗?饭|米饭|白饭/.test(t)) {
    const rice = FOODS.find((f) => f.name === "米饭");
    if (rice) return { ...rice, matched: "米饭", confidence: "exact" };
  }
  if (/一碗?饭/.test(t) && !/半碗/.test(t)) {
    const rice = FOODS.find((f) => f.name === "米饭");
    if (rice) return { ...rice, matched: "米饭", confidence: "exact" };
  }

  for (const { alias, food } of ALIAS_INDEX) {
    const a = normalize(alias);
    if (!a) continue;
    if (t === a || t.includes(a) || a.includes(t)) {
      return { ...food, matched: food.name, confidence: "alias" };
    }
  }

  return null;
}

function matchRulerRule(text) {
  const t = text;
  let grams = null;
  let hint = null;
  let mult = 1;
  for (const r of RULER.rules) {
    for (const kw of r.keyword) {
      if (t.includes(kw)) {
        if (r.multiplier) {
          mult *= r.multiplier;
          hint = r.tip;
        } else {
          grams = r.grams;
          hint = `${kw}→${r.grams}g`;
        }
      }
    }
  }
  return { grams, mult, hint };
}

function parsePortion(text, food) {
  const ruler = matchRulerRule(text);
  const m = text.match(/(\d+(?:\.\d+)?)\s*(克|g|斤|碗|个|杯)/i);
  if (m) {
    const n = parseFloat(m[1]);
    const unit = m[2];
    let g = n;
    if (unit === "斤") g = n * 500;
    else if (unit === "碗") g = n * (food.defaultG ?? 150);
    else if (unit === "个" && /蛋/.test(food.name)) g = n * 50;
    else if (unit === "杯" && /奶|奶茶/.test(food.name)) g = n * 250;
    return { grams: Math.round(g * ruler.mult), method: `你写的 ${m[0]}` };
  }

  if (ruler.grams != null) {
    return { grams: Math.round(ruler.grams * ruler.mult), method: ruler.hint || "手量对照" };
  }

  const isCarb = /饭|面|馒|面包|燕麦|红薯|土豆|饺子|包子|炒饭/.test(food.name);
  const isProtein = /鸡|肉|鱼|虾|蛋|豆腐|牛肉|猪/.test(food.name);
  const isVeg = /菜|西兰|番茄|黄瓜|沙拉/.test(food.name);
  const isDrink = /奶|茶|可乐/.test(food.name);

  if (/半碗/.test(text)) return { grams: Math.round(75 * ruler.mult), method: "半碗默认" };
  if (/一碗/.test(text)) return { grams: Math.round(150 * ruler.mult), method: "一碗默认" };
  if (/一掌/.test(text) && isProtein) return { grams: Math.round(100 * ruler.mult), method: "一掌肉默认" };
  if (/一拳/.test(text) && isCarb) return { grams: Math.round(120 * ruler.mult), method: "一拳主食默认" };
  if (/两把|两捧/.test(text) && isVeg) return { grams: Math.round(200 * ruler.mult), method: "两把蔬菜默认" };
  if (/一杯/.test(text) && isDrink) {
    const g = /奶茶/.test(food.name) ? 500 : 250;
    return { grams: Math.round(g * ruler.mult), method: "一杯默认" };
  }

  const def = food.defaultG ?? 100;
  let method = `默认一份${def}g`;
  if (isProtein) method = `未写份量，按一掌肉 ${def}g 估`;
  if (isCarb) method = `未写份量，按家常一碗 ${def}g 估`;
  return { grams: Math.round(def * ruler.mult), method };
}

function segmentMealText(text) {
  const raw = stripMealPrefix(text);
  if (!raw) return [];

  if (/[+＋、,，]/.test(raw)) {
    return raw
      .split(/[+＋、,，]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const segments = [];
  let work = raw;

  while (work.length > 0) {
    let matched = false;

    for (const pat of SEGMENT_PATTERNS) {
      const portionMatch = work.match(pat);
      if (portionMatch) {
        segments.push(portionMatch[1]);
        work = work.slice(portionMatch[1].length);
        matched = true;
        break;
      }
    }

    if (!matched) {
      for (const { alias } of ALIAS_INDEX) {
        if (work.startsWith(alias)) {
          segments.push(alias);
          work = work.slice(alias.length);
          matched = true;
          break;
        }
      }
    }

    if (!matched) {
      const qtyMatch = work.match(/^(\d+(?:\.\d+)?\s*(?:克|g|斤|碗|个|杯))/i);
      if (qtyMatch) {
        const foodTail = work.slice(qtyMatch[1].length);
        let foodPart = "";
        for (const { alias } of ALIAS_INDEX) {
          if (foodTail.startsWith(alias)) {
            foodPart = alias;
            break;
          }
        }
        const chunk = qtyMatch[1] + foodPart;
        segments.push(chunk);
        work = work.slice(chunk.length);
        matched = true;
      }
    }

    if (!matched) {
      segments.push(work);
      break;
    }
  }

  return segments.filter(Boolean);
}

export function lookupMeal(text) {
  const tokens = segmentMealText(text);

  const items = [];
  const seen = new Set();
  let totalKcal = 0;
  let totalProtein = 0;
  const unmatched = [];

  for (const part of tokens) {
    if (/^(健身|查热量|记饮食)$/.test(part)) continue;
    const food = findFood(part);
    if (!food) {
      unmatched.push(part);
      continue;
    }

    const key = food.name;
    if (seen.has(key)) continue;
    seen.add(key);

    const portion = parsePortion(part, food);
    const grams = portion.grams;
    const kcal = Math.round((food.kcalPer100g * grams) / 100);
    const protein = Math.round(((food.protein * grams) / 100) * 10) / 10;
    totalKcal += kcal;
    totalProtein += protein;
    items.push({
      name: food.matched,
      grams,
      kcal,
      protein,
      per100g: food.kcalPer100g,
      portionMethod: portion.method,
      source: food.confidence === "alias" ? "成分表+手量尺" : "成分表+手量尺",
    });
  }

  return {
    items,
    totalKcal,
    totalProtein: Math.round(totalProtein * 10) / 10,
    unmatched,
    source: "local-db",
  };
}

// CLI（仅直接运行本脚本时）
const isMain =
  !!process.argv[1] &&
  resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);

const q = process.argv.slice(2).join(" ").trim();
if (isMain && q) {
  const r = lookupMeal(q);
  if (!r.items.length) {
    console.log(`未匹配到：${q}\n库内 ${FOODS.length} 种常见食物，试试：鸡胸肉、米饭、奶茶、饺子`);
    process.exit(1);
  }
  const lines = r.items.map(
    (i) => `${i.name} ${i.grams}g ≈ ${i.kcal} kcal（蛋白${i.protein}g）`,
  );
  lines.push(`合计约 ${r.totalKcal} kcal · 蛋白 ${Math.round(r.totalProtein * 10) / 10}g`);
  if (r.unmatched.length) lines.push(`未识别：${r.unmatched.join("、")}（已忽略）`);
  lines.push(`数据来源：${r.items[0].source}`);
  console.log(lines.join("\n"));
}
