# AGENTS.md

本仓库开发 SillyTavern / Tavern Helper 角色管理库，包含角色查看器、角色资料库和角色档案编辑器。
实现以当前分支源码为准，命令以 `package.json` 为准，CI 与发布流程以 `.github/workflows/` 为准。

## 回复与协作

- 面向 Master 使用自然、清晰的中文，优先说明结论、重要发现和必要依据。
- 人类术语遵循 `docs/terminology-keymap.md`。玩家看到的界面称“角色卡”，Library 称“角色资料库”，编辑器称“角色档案编辑器 / Profile Editor”，Creator 表示内容创作者。
- 需求明确时直接推进到完成。只有缺失信息会实质影响结果、授权或重要决策时才询问。
- 采用满足请求的最小改动，保留其他人的修改。解释和审查任务保持只读，实施范围以 Master 的请求为准。

## 开始任务

1. 检查当前分支、工作目录和相关 diff。涉及多工作目录时，使用 `git worktree list` 确认分支所在位置。
2. 读取适用的局部 `AGENTS.md`、README 相关段落，以及任务涉及的实现、类型和规范。文档与 Git 操作按实际需要查阅文件。
3. 修改运行时代码前，读取对应 Skill，并追踪正常入口和数据流。定位文件优先使用 FastCtx，或使用 `rg --files` 与关键词搜索。
4. 修复前先复现问题，或追踪到具体出错位置。明确区分观察结果与推测。

主要源码职责如下。

| 目录 | 职责 |
| --- | --- |
| `src/char_info_viewer_runtime/` | 常驻脚本入口、消息挂载、角色资料库、设置与编辑器调用 |
| `src/char_info_viewer/` | 角色资料解析、角色卡渲染、图片与远程图库解析 |
| `src/char_info_profile_editor/` | 档案草稿、预览、保存，以及编辑器 iframe 的挂载和卸载 |
| `src/char_info_shared/` | 角色档案格式、世界书条目与其他共享逻辑 |

## Skill 路由

仓库内的领域 Skill 位于 `.agents/skills/`，涉及对应实现时先读取其 `SKILL.md`。

| 任务领域 | Skill |
| --- | --- |
| 消息楼层界面、Vue、HTML、CSS、响应式布局 | `tavern-helper-frontend` |
| 后台脚本、事件、脚本按钮、宿主 DOM 与组件挂载 | `tavern-helper-script` |
| MVU 框架、`stat_data`、MVU 事件与变量解析 | `mvu-variable-framework` |
| 整张 MVU 角色卡、schema、初始化变量、脚本与世界书 | `mvu-character-card` |

跨领域任务组合读取对应 Skill。MVU Skill 用于实际涉及 MVU 的任务，整卡任务同时读取两项 MVU Skill。
当前分支提供 `docs/architecture/illustrated-platform.md` 时，修改 `components/illustrated/` 下的文件前先读取该文档。
涉及 ImgBed 对接时，读取当前分支中的 `docs/imgbed-bridge.md`、`docs/imgbed-upload-protocol.md` 及对应实现。

## 实现与数据边界

- 新增运行时代码使用 TypeScript，遵循相邻实现。运行时代码在浏览器中执行，Node.js API 用于构建、测试和仓库工具。
- 优先复用 `../../Toolchain/util/`、`../../Toolchain/@types/`、模板及已有依赖。依赖、抽象、兼容处理和错误恢复应有当前需求或真实可达的失败场景作为依据。
- 外部输入在接收边界校验，必需条件缺失时明确报错。只在能够恢复或需要补充定位信息时捕获异常。
- 常驻入口为 `src/char_info_viewer_runtime/index.ts`。编辑器由运行时按需挂载，关闭时清理 Vue、样式、iframe、监听和计时器。
- 角色展示档案存于聊天级 `char_info.profiles[姓名]`。当前聊天角色库读取最新消息 MVU 的 `stat_data.关系列表`，界面偏好存于脚本变量。
- 状态栏头像和相簿通过现有保存流程投影到 `status.externalAvatars` 与 `status.externalGalleries`。修改世界书时保留受管理区块以外的正文和参数。
- **普通角色卡**使用无图版式。**立绘角色卡**使用内部 `special_npc` 版式，按完整姓名、归一化姓名、创作者指定的别名依次匹配档案。多个候选时提示冲突，不自动选择。匹配的档案须由本地图库或成功解析的远程图库提供至少一个可展示图片来源。Metadata 和配色属于可选展示资料。
- 远程图库在档案中保存一个 URL，由运行时解析图片。持久化字段 `gallery_pack_url` 与协议标记 `char-info-gallery-pack` 保持现有兼容格式。
- DX、角色专属主题和其他实验功能按所在分支的架构约定开发，发布到 `main` 以 Master 明确批准的范围为准。

## 本地开发与页面调试

- 使用 Node.js 24 或以上版本，构建与测试复用共享 `../../Toolchain`。首次配置按 `npm run bootstrap` 的现有流程处理。
- 常用命令为 `npm run test`、`npm run lint`、`npm run build:dev`、`npm run build` 和 `npm run watch`。检查时优先运行相关测试或针对目标文件的 lint。
- 当前分支提供 DX Lab 时，`npm run watch:dx-lab` 生成并监听 `dist/char_info_dx_lab/charinfo-dx-lab.html`，可用 VS Code Live Preview 查看。
- SillyTavern 地址读取 `.vscode/launch.json`。Chrome DevTools MCP 使用 `http://127.0.0.1:9222`，连接 Master 已打开并操作到当前状态的页面。
- 检查 `#extensions_settings` 中“酒馆助手-实时监听-允许监听”。实时监听启用时优先通过热重载验证。
- 页面问题结合实际 DOM、Console 和交互结果判断。源码测试、模拟消息测试与真实页面验证分别如实报告。

## 验证

- 先验证目标行为，再选择与改动相称的检查。每次扩大或重跑检查，应有具体失败、新改动或未解决疑点作为依据。
- 复用已有测试。仅在现有检查无法确认关键行为，或 Master 明确要求时新增测试。
- 纯文档修改核对内容、路径和 diff 即可。检查通过后停止，按仓库 CI 执行合入和发布所需验证。
- 与任务无关且不会导致构建失败的第三方 Bluetooth 类型诊断可忽略。
- 完成前检查 diff、资源清理和行为变化。交付时说明实际验证结果及影响使用的未验证事项。

## 分支整合与提交历史

- `dev` 是日常开发、功能整合和上游同步的基准。开始独立功能时，从最新 `origin/dev` 建立功能分支，每个 PR 聚焦一项完整改动。
- 功能分支通过 PR 合入 `dev`，默认使用 **Squash merge**。提交标题概括最终结果，可使用 `feat`、`fix`、`refactor`、`docs`、`test` 或 `chore` 类型。PR 说明交代行为、必要取舍和验证结果，详细开发提交保留在 PR 中。
- 合并前读取最新 base/head 和 CI 状态。多个分支整合时，结合提交关系与源码差异确认各自独有改动，按功能内容判断取舍。
- 已经 squash 合入的分支，结合 PR 合并记录与实际差异判断是否完成整合。`git branch --merged` 只反映提交祖先关系。
- 切换、同步或合并前保存相关工作目录中的修改。使用提交或带清晰名称的 stash，并在完成时说明保存位置和恢复状态。
- 清理分支与 worktree 时，先确认 Master 授权的目标、绝对路径、未提交文件和待保留内容。已共享历史的重写以 Master 明确授权为前提。
- 查看主线记录可用 `git log dev --first-parent --oneline --decorate`。

## CI 与发布

- `.github/workflows/verify.yaml` 在 `dev` push、目标为 `dev` 或 `main` 的 PR，以及手动触发时执行完整 test、lint、build。该工作流只有读取权限，负责验证源码。
- `main` 是稳定发布分支，通过本仓库的 `dev -> main` PR 发布。发布 PR 使用普通 merge commit 保留分支间的提交关系，合并前确认 `verify` 和 `only-dev` 通过。
- `.github/workflows/main-source-guard.yaml` 检查目标为 `main` 的 PR 是否来自本仓库 `dev`。GitHub 端的分支保护与规则集通过远端查询确认实际配置。
- `main` 更新后，`.github/workflows/bundle.yaml` 使用全新安装的共享工具链依次运行 test、lint、build，将构建结果冻结到仅用于发布的提交，再创建下一个 `vX.Y.Z` 标签。发布提交通过标签保存。
- 源码提交聚焦源文件。`dist/` 由构建生成，测试预览按需本地构建，正式产物由发布流程保存。切换、整合分支时，以源码和未保存工作的状态判断是否可以继续。
- 已发布标签保持不可变。手动创建或推送发布标签以 Master 的明确要求为准。
