# 微信助手接入（通用，不绑龙虾版本）

任何能在本机 **exec 一条命令并把 stdout 发回微信** 的助手，都可以接本 skill。

## 唯一契约

```
收到消息 text
若 text 以「健身」开头：
  在 fitness-coach-skill 目录执行：
    node scripts/fitness-inbox.mjs "<text>"
  将 stdout 原样作为微信回复
否则：
  忽略（交给别的 bot）
```

PowerShell 示例：

```powershell
cd D:\fitness-coach-skill   # 姐姐电脑上的实际路径
node scripts/fitness-inbox.mjs "健身 状态"
```

## 常见接法

| 助手类型 | 做法 |
|----------|------|
| OpenClaw / 龙虾 | 在 agent 规则里写上述 exec；**在姐姐电脑上**单独装 gateway + 微信通道 |
| 企业微信 / 自建 webhook | HTTP 收到消息后 `child_process.exec` 跑 inbox，返回 JSON text |
| 定时提醒 | 系统计划任务 / cron 跑 `node scripts/fitness-nudge.mjs morning`，有输出再转发到微信 |

## 姐姐电脑 checklist

1. 安装 [Node.js 20+](https://nodejs.org/)
2. `git clone <你的仓库>` 到例如 `D:\fitness-coach-skill`
3. 运行 `powershell -File scripts/setup-sister.ps1`
4. 编辑 `data/profile.json`（身高体重目标）
5. 本机试：`node scripts/fitness-inbox.mjs "健身 帮助"`
6. 按你选的微信助手，配置「`健身` 前缀 → 上述命令」
7. 微信发 `健身 帮助` 验收

## 定时推送（可选）

```powershell
# 早 8 点（任务计划程序）
node D:\fitness-coach-skill\scripts\fitness-nudge.mjs morning

# 晚 8 点
node D:\fitness-coach-skill\scripts\fitness-nudge.mjs evening

# 周日 21 点周报
node D:\fitness-coach-skill\scripts\fitness-nudge.mjs weekly
```

有输出再通过微信助手发给姐姐；无输出可跳过。

## 安全

- `data/` 含体重与饮食，勿提交 git（已在 `.gitignore`）
- 微信助手 exec 白名单只开本项目目录
