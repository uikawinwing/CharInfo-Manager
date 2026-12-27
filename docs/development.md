# 本地开发

[返回首页](../README.md) · [DX Lab](dx-lab.md) · [术语对照](terminology-keymap.md)

使用 Node.js 24 或更高版本。项目通过 `../../Toolchain` 共享依赖。首次配置在仓库根目录运行 `npm run bootstrap`，脚本会检查或准备共享工具链并安装依赖。已有工具链时先确认路径和本地修改。

| 任务 | 命令 |
| --- | --- |
| 测试 | `npm run test` |
| 静态检查 | `npm run lint` |
| 本地调试构建 | `npm run build:dev` |
| 酒馆实时监听 | `npm run watch` |
| 生产构建 | `npm run build` |
| 独立预览角色卡 | `npm run build:dx-lab` |

调试地址见 [VS Code 启动配置](../.vscode/launch.json)。在酒馆助手里开启实时监听，用聊天消息测试角色卡，或用 [DX Lab](dx-lab.md) 单独检查排版。

## 从哪里看代码

- [常驻脚本](../src/char_info_viewer_runtime/index.ts)负责消息挂载、角色资料库、设置和编辑器调用。酒馆入口为 `dist/char_info_viewer_runtime/index.js`。
- [角色查看器](../src/char_info_viewer/App.vue)解析消息并选择普通角色卡或立绘角色卡。立绘版式内部标记是 `special_npc`，需要匹配档案及可展示图片。参见[立绘架构](architecture/illustrated-platform.md)。
- [角色档案编辑器](../src/char_info_profile_editor/App.vue)按需挂载。关闭时卸载 Vue、样式与 iframe。数据约定见[消息与档案格式](profile-format.md)。
- 图库对接见 [ImgBed 上传协议](imgbed-upload-protocol.md)和[旧版弹窗协议](imgbed-bridge.md)。

独立改动从 `origin/dev` 建分支，提交源码并通过 PR 合入 `dev`。正式版由 `dev → main` PR 发布，构建产物由发布流程生成。详见[正式版更新](self-updater.md)和[仓库约定](../AGENTS.md)。

## 酒馆资源与缓存

`npm run build`、`npm run build:dev` 和 `npm run watch` 只编译酒馆运行入口。正式发布只收录 `dist/char_info_viewer_runtime/` 目录，酒馆入口仍是其中的 `index.js`。DX Lab 使用独立命令 `npm run build:dx-lab`，继续内嵌本地字体和愚者牌图片。

酒馆版用固定提交的 jsDelivr 地址加载 5 个 WOFF2 字体和露弥的愚者牌。普通角色卡、默认立绘和专属主题分别按需注册字体，同一页面的同组角色卡共用注册。最后一张相关卡卸载时解除注册，不清除浏览器缓存。切换主题不需要重启酒馆。清理缓存或开启开发工具的「停用缓存」后会重新下载。首次请求失败时尝试备用 CDN，字体全部不可用时沿用系统后备字体。

- 修改字体或露弥图片时，先确认公开仓库的提交已经包含对应原文件，再修改 `scripts/runtime.webpack.config.mjs` 的 `assetRevision`。只更新脚本时保留该值。不要使用浮动分支地址。
- 维纳丝登神背景在 `src/char_info_viewer/components/illustrated/dx/venusAssets.ts` 的 `venusDivinityBackgroundUrl` 填写 HTTPS 图片直链，然后重新构建。留空或加载失败时保留舞台渐变和装饰。
