# Codex 兼容策略

## 目标

让插件在 Codex 更新后优先继续工作；当宿主能力变化时安全降级，不误报、不安装、不执行副作用。

## 稳定边界

本插件只依赖 OpenAI 公开的 Plugin manifest 和 Skill 文件结构：

- `.codex-plugin/plugin.json`
- `skills/<name>/SKILL.md`
- repo marketplace：`.agents/plugins/marketplace.json`

不依赖 MCP、Hook、私有 API、隐藏提示词、固定安装路径、运行时 shell 或 `codex plugin list` 输出。

## 能力检测优先

- 不按 Codex 版本号决定行为。
- 只使用当前会话明确暴露的 Skill、工具名称和插件来源。
- 能力可见：推荐后等待确认，再交给 Codex 主机使用。
- 能力不可见或清单可能截断：降级为“建议搜索 + 未检测到 + 安装指引”。
- 宿主不再支持 Plugin/Skill：停止执行并说明当前环境不支持，不尝试绕过。

## 版本规则

- Patch：文案、目录和路由修正，不改变交互契约。
- Minor：新增插件场景或兼容新的公开 Codex 能力，保持旧行为可用。
- Major：OpenAI 公共插件契约变化，或必须改变确认与交接行为。

发布版本使用 Git tag，并同步更新 `plugin.json` 的 SemVer。

## 每次发布前

1. 运行 `python scripts/validate_repo.py`。
2. 使用当前官方 `plugin-creator` validator 验证插件目录。
3. 使用当前官方 `skill-creator` validator 验证 Skill。
4. 在最新 Codex 桌面端和 CLI 中本地安装，开启新任务。
5. 执行五个正向案例和三个负向案例。
6. 检查 OpenAI 官方插件与 Skill 文档是否修改了 manifest 或加载规则。

## 已知基线

| 插件版本 | 开发环境 | 状态 |
|---|---|---|
| 0.1.0 | Codex CLI 0.145.0 | 结构与规则开发基线；等待本地安装验收 |

该版本号不是最低支持版本。只有完成实际安装测试后，才记录为“已验证”。
