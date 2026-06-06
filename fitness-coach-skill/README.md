# 健身教练 Skill

个人减脂教练：微信发 `健身` 指令，电脑本地打卡与热量估算。

## 姐姐用手机

请看 **[docs/姐姐手机使用说明.md](docs/姐姐手机使用说明.md)**（无代码，纯操作说明）。

## 安装（姐姐电脑）

1. 安装 [Node.js 20+](https://nodejs.org/)
2. `git clone https://github.com/zhangchenyiiiii/fitness-coach-skill.git`
3. 进入目录后运行：`powershell -ExecutionPolicy Bypass -File scripts/setup-sister.ps1`
4. 编辑 `data/profile.json`（身高、体重、目标）
5. 本机验收：`node scripts/fitness-inbox.mjs "健身 帮助"`
6. 按 [docs/WECHAT-ASSISTANT.md](docs/WECHAT-ASSISTANT.md) 在姐姐电脑上装 OpenClaw + 微信通道

## 指令一览

```text
健身 帮助 | 状态 | 计划 | 分量尺
健身 查热量 一掌鸡胸+半碗饭
健身 记饮食 午饭一掌鸡胸+米饭
健身 记体重 59.5 | 练了 | 周报
```

## 项目结构

| 路径 | 说明 |
|------|------|
| `scripts/fitness-inbox.mjs` | 微信入站路由 |
| `scripts/fitness-food.mjs` | 食物热量解析 |
| `data/profile.json` | 个人档案（本地，不进 git） |
| `data/foods-common.json` | 中国食物成分表常见项 |
| `docs/DISTILLED.md` | 参考了哪些开源 skill |
| `docs/WECHAT-ASSISTANT.md` | 微信助手接入契约 |

## 本地试跑

```powershell
cd fitness-coach-skill
node scripts/fitness-food.mjs "午饭一掌鸡胸半碗饭"
node scripts/fitness-inbox.mjs "健身 状态"
```

## 安全

178cm + 120 斤 BMI 已偏低；目标 110 斤需每周复盘，不适即停。AI 建议不替代医生/营养师。
