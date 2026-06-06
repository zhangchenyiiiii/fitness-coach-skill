# 龙虾 / OpenClaw 接入

## 1. 微信指令路由（最高优先级，与 actai 并列）

用户消息以 **`健身`** 开头 → 执行：

```powershell
cd D:\fitness-coach-skill
node scripts/fitness-inbox.mjs "用户原话"
```

把 **stdout 原样** 发微信。不要走 Bridge ops-pm-log。

## 2. 定时推送（注册一次）

```powershell
# 早 8:00
openclaw cron add --name "fitness-nudge-morning" --cron "0 8 * * *" --tz "Asia/Shanghai" --session isolated --tools "exec,message" --announce --channel openclaw-weixin --to "o9cq802E1_qdCAK7qKaKhDznobxY@im.wechat" --message "在 D:\\fitness-coach-skill 执行 node scripts/fitness-nudge.mjs morning --cron。stdout 非空则原样 announce。"

# 晚 20:00
openclaw cron add --name "fitness-nudge-evening" --cron "0 20 * * *" --tz "Asia/Shanghai" --session isolated --tools "exec,message" --announce --channel openclaw-weixin --to "o9cq802E1_qdCAK7qKaKhDznobxY@im.wechat" --message "在 D:\\fitness-coach-skill 执行 node scripts/fitness-nudge.mjs evening --cron。stdout 非空则原样 announce。"

# 周日 21:00 周报
openclaw cron add --name "fitness-weekly" --cron "0 21 * * 0" --tz "Asia/Shanghai" --session isolated --tools "exec,message" --announce --channel openclaw-weixin --to "o9cq802E1_qdCAK7qKaKhDznobxY@im.wechat" --message "在 D:\\fitness-coach-skill 执行 node scripts/fitness-nudge.mjs weekly。stdout 原样 announce。"
```

## 3. exec 白名单

在 `~/.openclaw/openclaw.json` 或 act-prep-hub `relay/config.json` 的 `execAllowlist` 加入：

```text
D:\fitness-coach-skill
```

## 4. 与 actai / Bridge 分工

| 前缀 | 项目 |
|------|------|
| `actai` | 学习 |
| `健身` | 本教练 |
| `Bridge` / 其他 | bridgee 小程序 |
