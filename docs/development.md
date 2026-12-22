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
