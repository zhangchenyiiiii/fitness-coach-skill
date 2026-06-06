# 推送到 GitHub（维护者）

账号：**zhangchenyiiiii**

本地已 `git commit`。若 `gh repo create` 报 `createRepository` 权限不足：

1. 浏览器打开 https://github.com/new  
2. 仓库名 `fitness-coach-skill`，Public，**不要**勾选 README  
3. 创建后在本机执行：

```powershell
cd D:\fitness-coach-skill
$env:HTTPS_PROXY='http://127.0.0.1:7890'
git push -u origin main
```

或重新生成 PAT，勾选 **repo** 全权限后 `gh auth login`。
