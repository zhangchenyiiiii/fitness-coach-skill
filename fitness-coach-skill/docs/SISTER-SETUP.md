# 姐姐用自己的微信 — 扫码接入

## 能做什么

| 能力 | 指令 | 说明 |
|------|------|------|
| 查热量 | `健身 查热量 鸡胸肉+米饭` | 本地中国食物成分表常见项，**输入完即出** |
| 记饮食+建议 | `健身 记饮食 午饭…` | 记完后自动算「还剩多少卡、晚饭怎么吃」 |
| 今日计划 | `健身 计划` | 吃练安排 |
| 打卡 | `健身 记体重 59.5` / `健身 练了` | |

**暂不支持**：拍照识菜（要接视觉 API，以后可加）。

## 姐姐操作（3 步）

### 1. 加龙虾微信

- 打开微信 → 扫 **OpenClaw 龙虾机器人** 二维码（和你加的是同一个号，或单独给姐姐开一个 bot）
- 加好友后先发：`健身 帮助`

### 2. 白名单（你做一次）

姐姐第一次发消息后，把她的微信 ID 加进 OpenClaw 允许列表：

```bash
# 查看 ~/.openclaw/openclaw.json
# commands.ownerAllowFrom 加入姐姐的 wxid
```

或让姐姐直接用**已在你 allowlist 里的号**测试。

### 3. 龙虾路由（你做一次）

微信消息以 **`健身`** 开头 → 执行：

```powershell
cd D:\fitness-coach-skill
node scripts/fitness-inbox.mjs "用户原话"
```

stdout **原样** 回复发消息的人（姐姐发就回姐姐）。

## 定时推送发给谁

当前 cron 的 `--to` 是你的微信。要让姐姐也收到早/晚提醒：

- **方案 A**：改成姐姐的 `wxid@im.wechat`（只服务她）
- **方案 B**：注册第二套 cron，`--to` 填姐姐微信（你和她都收不到对方的，各收各的）

## 重新部署 checklist

```powershell
# 1. 白名单
# ~/.openclaw/openclaw.json → execAllowlist 含 D:\fitness-coach-skill

# 2. 确认 gateway
openclaw gateway restart

# 3. 试跑
cd D:\fitness-coach-skill
node scripts/fitness-inbox.mjs "健身 查热量 鸡蛋+燕麦"

# 4. 姐姐微信发
健身 帮助
```

## 热量数据从哪来

- 本地 `data/foods-common.json`（36 种常见食物，基于**中国食物成分表**每 100g 热量）
- 可扩展：GitHub `Sanotsu/china-food-composition-data` 全量 JSON
- 在线备选：天聚数行营养 API（需 ApiKey，未接入）
