# 蒸馏来源与采纳原则

本 skill 参考并精简了以下开源健身/减脂 skill 的**可执行部分**（非照搬文案）：

| 来源 | 采纳了什么 |
|------|------------|
| [NanoRhino/weight-loss-skill](https://github.com/NanoRhino/weight-loss-skill) | 体重打卡、饮食记录、周报、定时提醒结构；情绪低谷时先共情再建议 |
| [coachmanjeet/agilefitness](https://github.com/coachmanjeet/agilefitness) | Mifflin-St Jeor + TDEE + 宏量营养素；居家三分化训练；减脂赤字约 300–500 kcal |
| [googlarz/health-skill](https://github.com/googlarz/health-skill) | 自然语言记餐、本地 JSON 日志、不依赖云端；`+` 分隔更稳 |
| Claude Cookbook（custom skills） | `SKILL.md` 前置元数据 + 指令表 + 示例；脚本与文档分离 |

## 本项目的取舍（姐姐版）

**保留**

- 微信前缀 `健身`，一条命令一个动作
- 本地 `data/`，隐私不出机
- 手量尺 + 中国食物成分表常见项
- 周一三五居家 A/B/C 轮换
- 每周 `健身 周报` 复盘

**不做（v0.1）**

- 拍照识菜 / 视觉 API
- 复杂 onboarding 对话流（用 `profile.json` 一次建档）
- 情绪支持独立 skill（只在周报/超摄入时一句提醒）
- 绑定特定龙虾账号（见 `WECHAT-ASSISTANT.md` 通用接入）

## 教练话术原则（蒸馏）

1. **直接**：先数字、再动作，少鸡汤
2. **可执行**：每条建议对应一条微信指令
3. **安全**：BMI 偏低、头晕乏力 → 停减、就医
4. **不羞耻**：超摄入不说「你又失败了」，说「明天换无糖饮，别连续」
5. **计划先于记录**：鼓励早上 `健身 计划`，晚上 `记体重` + `记饮食`
