![Uploading exec-2d84407a-df86-406e-996c-dfbbaddd2d2b.png…]()


# 中文插件管家

让 Codex 更懂插件，更懂 Skills。

这是一个面向中文用户的开源 Codex 纯 Skill 插件。用户只需要描述想完成的任务，它会识别场景、推荐一个最合适的插件，用中文说明用途，并在交接或安装前询问确认。

> 非 OpenAI 官方项目。它负责推荐与安全交接，不会绕过 Codex 主机直接调用、安装或授权其他插件。

## 实际运行效果

![中文插件管家真实运行截图](plugins/chinese-plugin-manager/assets/demo.png)

用户说“我准备做个 PPT”时，它会推荐 `Presentations｜制作 PPT`。只有用户确认后，Codex 主机才会继续使用当前会话中可见的目标 Skill 或工具。

## 它解决什么问题

- 英文插件名称难以理解，不知道分别适合什么任务。
- 插件很多，但普通用户不想逐个比较。
- 不想依赖斜杠菜单查找插件。
- 不希望插件未经确认就安装、授权或执行操作。

## 核心规则

1. 识别用户真正想完成的任务。
2. 每次只推荐一个主要插件。
3. 保留插件原始英文名称，并给出简短中文场景说明。
4. 仅根据当前会话公开暴露的 Skills、工具或插件来源判断可用性。
5. 检测到目标能力时说“当前会话可用”，不扩大为“已经安装”。
6. 未检测到时只提供候选名称和安装指引，不虚构市场搜索结果。
7. 调用、安装、授权、发送、删除或发布前必须确认。

## 第一版覆盖范围

| 场景 | 推荐能力 |
|---|---|
| 文档与文件 | Documents、PDF、Spreadsheets、Presentations、Template Creator |
| 网站与操作 | Sites、Chrome、Computer Use、Netlify |
| 数据与图表 | Visualize、Data Analytics |
| 协作与开发 | GitHub、Gmail、Slack、Google Calendar |
| 设计与视频 | Canva、Adobe、HyperFrames、Remotion |

`Default templates` 作为模板场景别名映射到 `Template Creator`，不作为独立插件推荐。`Canva` 和 `Adobe` 只有在当前会话明确可见时才会被描述为可用。

## 安装

### 从公开 GitHub 仓库安装

仓库上传后，将 `<owner>` 替换为实际 GitHub 用户名或组织名：

```powershell
codex plugin marketplace add <owner>/chinese-plugin-manager
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

安装后开启一个新的 Codex 任务，让宿主重新加载插件。

### 从下载的 ZIP 安装

解压安装包，在解压后的仓库根目录运行：

```powershell
codex plugin marketplace add .
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

本项目运行时不会执行这些命令；它们只用于使用者主动安装。

## 使用

在 Codex 中选择“中文插件管家”，然后直接描述任务：

```text
我准备做个 PPT。
```

```text
分析这个 Excel 应该使用哪个插件？
```

```text
帮我修一下图片。
```

```text
我想做一个宣传视频。
```

图片设计或视频形式会明显影响插件选择时，管家只会追问一个必要问题。

## 真实能力边界

- 不能读取用户完整的插件安装列表。
- 不能保证拦截每一条普通提示词；是否隐式触发由 Codex 主机决定。
- 没有插件之间直接调用的公开接口；确认后由 Codex 主机完成能力交接。
- 没有面向 Skill 的通用插件市场搜索或自动安装接口。
- 当前会话能力清单可能不完整，因此“未检测到”不等同于“未安装”。

## 兼容与更新

项目按能力检测，不按 Codex 版本号写死分支。宿主能力变化时，插件会安全降级为“推荐名称 + 未检测到 + 安装指引”，不会伪造状态或自动执行。

版本升级遵循 SemVer：

- 补丁版：文案、路由修正，不改变兼容接口。
- 次版本：新增插件目录或兼容能力。
- 主版本：公开结构或交互规则发生不兼容变化。

完整策略见 [COMPATIBILITY.md](COMPATIBILITY.md)。

## 仓库结构

```text
.
├─ .agents/plugins/marketplace.json
├─ .codex-plugin（位于插件目录内）
├─ plugins/chinese-plugin-manager/
│  ├─ .codex-plugin/plugin.json
│  ├─ assets/
│  ├─ skills/chinese-plugin-manager/
│  └─ tests/acceptance-cases.md
├─ scripts/
├─ COMPATIBILITY.md
└─ LICENSE
```

## 验证

```powershell
python scripts/validate_repo.py
```

仓库包含 5 个正向案例和 3 个负向案例，覆盖单一推荐、模糊任务、状态表述和未经确认不得执行等规则。

## 发布

手工上传步骤见 [UPLOAD_TO_GITHUB.md](UPLOAD_TO_GITHUB.md)，首版更新说明见 [RELEASE_NOTES.md](RELEASE_NOTES.md)。



![中文插件管家](plugins/chinese-plugin-manager/assets/hero.png)

# 中文插件管家

让 Codex 更懂插件，更懂 Skills。

这是一个面向中文用户的开源 Codex 纯 Skill 插件。用户只需要描述想完成的任务，它会识别场景、推荐一个最合适的插件，用中文说明用途，并在交接或安装前询问确认。

> 非 OpenAI 官方项目。它负责推荐与安全交接，不会绕过 Codex 主机直接调用、安装或授权其他插件。

## 实际运行效果

![中文插件管家真实运行截图](plugins/chinese-plugin-manager/assets/demo.png)

用户说“我准备做个 PPT”时，它会推荐 `Presentations｜制作 PPT`。只有用户确认后，Codex 主机才会继续使用当前会话中可见的目标 Skill 或工具。

## 它解决什么问题

- 英文插件名称难以理解，不知道分别适合什么任务。
- 插件很多，但普通用户不想逐个比较。
- 不想依赖斜杠菜单查找插件。
- 不希望插件未经确认就安装、授权或执行操作。

## 核心规则

1. 识别用户真正想完成的任务。
2. 每次只推荐一个主要插件。
3. 保留插件原始英文名称，并给出简短中文场景说明。
4. 仅根据当前会话公开暴露的 Skills、工具或插件来源判断可用性。
5. 检测到目标能力时说“当前会话可用”，不扩大为“已经安装”。
6. 未检测到时只提供候选名称和安装指引，不虚构市场搜索结果。
7. 调用、安装、授权、发送、删除或发布前必须确认。

## 第一版覆盖范围

| 场景 | 推荐能力 |
|---|---|
| 文档与文件 | Documents、PDF、Spreadsheets、Presentations、Template Creator |
| 网站与操作 | Sites、Chrome、Computer Use、Netlify |
| 数据与图表 | Visualize、Data Analytics |
| 协作与开发 | GitHub、Gmail、Slack、Google Calendar |
| 设计与视频 | Canva、Adobe、HyperFrames、Remotion |

`Default templates` 作为模板场景别名映射到 `Template Creator`，不作为独立插件推荐。`Canva` 和 `Adobe` 只有在当前会话明确可见时才会被描述为可用。

## 安装

### 从公开 GitHub 仓库安装

仓库上传后，将 `<owner>` 替换为实际 GitHub 用户名或组织名：

```powershell
codex plugin marketplace add <owner>/chinese-plugin-manager
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

安装后开启一个新的 Codex 任务，让宿主重新加载插件。

### 从下载的 ZIP 安装

解压安装包，在解压后的仓库根目录运行：

```powershell
codex plugin marketplace add .
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

本项目运行时不会执行这些命令；它们只用于使用者主动安装。

## 使用

在 Codex 中选择“中文插件管家”，然后直接描述任务：

```text
我准备做个 PPT。
```

```text
分析这个 Excel 应该使用哪个插件？
```

```text
帮我修一下图片。
```

```text
我想做一个宣传视频。
```

图片设计或视频形式会明显影响插件选择时，管家只会追问一个必要问题。

## 真实能力边界

- 不能读取用户完整的插件安装列表。
- 不能保证拦截每一条普通提示词；是否隐式触发由 Codex 主机决定。
- 没有插件之间直接调用的公开接口；确认后由 Codex 主机完成能力交接。
- 没有面向 Skill 的通用插件市场搜索或自动安装接口。
- 当前会话能力清单可能不完整，因此“未检测到”不等同于“未安装”。

## 兼容与更新

项目按能力检测，不按 Codex 版本号写死分支。宿主能力变化时，插件会安全降级为“推荐名称 + 未检测到 + 安装指引”，不会伪造状态或自动执行。

版本升级遵循 SemVer：

- 补丁版：文案、路由修正，不改变兼容接口。
- 次版本：新增插件目录或兼容能力。
- 主版本：公开结构或交互规则发生不兼容变化。

完整策略见 [COMPATIBILITY.md](COMPATIBILITY.md)。

## 仓库结构

```text
.
├─ .agents/plugins/marketplace.json
├─ .codex-plugin（位于插件目录内）
├─ plugins/chinese-plugin-manager/
│  ├─ .codex-plugin/plugin.json
│  ├─ assets/
│  ├─ skills/chinese-plugin-manager/
│  └─ tests/acceptance-cases.md
├─ scripts/
├─ COMPATIBILITY.md
└─ LICENSE
```

## 验证

```powershell
python scripts/validate_repo.py
```

仓库包含 5 个正向案例和 3 个负向案例，覆盖单一推荐、模糊任务、状态表述和未经确认不得执行等规则。

## 发布

手工上传步骤见 [UPLOAD_TO_GITHUB.md](UPLOAD_TO_GITHUB.md)，首版更新说明见 [RELEASE_NOTES.md](RELEASE_NOTES.md)。

## License

[MIT](LICENSE)


## License

[MIT](LICENSE)
