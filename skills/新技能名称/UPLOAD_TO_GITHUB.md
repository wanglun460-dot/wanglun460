# 手工上传到 GitHub

## 1. 创建仓库

在 GitHub 新建公开仓库：

- Repository name：`chinese-plugin-manager`
- Visibility：`Public`
- 不要勾选自动创建 README、LICENSE 或 `.gitignore`

## 2. 上传仓库文件

解压 `chinese-plugin-manager-0.1.0.zip`，把根目录内的全部内容上传到仓库。必须保留这些以点开头的目录和文件：

- `.agents/`
- `.github/`
- `.gitattributes`
- `.gitignore`
- `plugins/chinese-plugin-manager/.codex-plugin/`

上传后确认仓库首页能正常显示首图和 README。

## 3. 设置 GitHub 首图

进入仓库 `Settings`，找到 `Social preview`，上传：

```text
plugins/chinese-plugin-manager/assets/hero.png
```

README 顶部已经引用同一张首图。

## 4. 创建 v0.1.0 Release

在仓库右侧选择 `Releases` → `Draft a new release`：

- Tag：`v0.1.0`
- Title：`中文插件管家 v0.1.0`
- 内容：复制 `RELEASE_NOTES.md`
- 附件：上传 `chinese-plugin-manager-0.1.0.zip`

## 5. 分享安装方式

把 `<owner>` 替换为你的 GitHub 用户名：

```powershell
codex plugin marketplace add <owner>/chinese-plugin-manager
codex plugin add chinese-plugin-manager@chinese-plugin-manager
```

安装后需要开启新的 Codex 任务。
