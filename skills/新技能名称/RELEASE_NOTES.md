# 中文插件管家 v0.1.0

首个公开测试版本。

## 已实现

- 使用中文识别任务场景。
- 每次只推荐一个主要插件。
- 保留插件原始英文名称，并提供中文用途说明。
- 根据当前会话可见能力判断“可用”或“未检测到”。
- 调用或查看安装步骤前询问确认。
- 覆盖文档、PPT、表格、数据分析、网页、协作、设计和视频等 20 个名称或场景别名。
- 按能力检测并安全降级，减少 Codex 后续版本变化带来的影响。

## 已知限制

- 无法读取完整安装列表。
- 无法保证每条普通提示词都会自动触发本 Skill。
- 不直接调用、安装或授权其他插件。
- Canva 与 Adobe 仅在当前会话明确可见时确认可用。

## 安装

```powershell
codex plugin marketplace add <owner>/chinese-plugin-manager
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

安装后开启新的 Codex 任务。
