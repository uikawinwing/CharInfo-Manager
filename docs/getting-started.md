# 安装与更新

[返回首页](../README.md) · [常见问题](troubleshooting.md)

打开 SillyTavern 的聊天，找一下「打开角色资料库」悬浮按钮。能打开资料库，就可以直接看[玩家指南](player-guide.md)。如果角色卡已附带管理库，请勿再启用一份独立脚本。

## 独立安装正式版

1. 在 SillyTavern 的扩展中打开酒馆助手，进入「脚本库」。
2. 新建脚本，命名为 `CharInfo Manager`，将下面一行粘贴到脚本内容中。

   ```javascript
   import 'https://testingcf.jsdelivr.net/gh/uikawinwing/CharInfo-Manager@v0.3.9/dist/char_info_viewer_runtime/index.js';
   ```

3. 保存并启用脚本，打开聊天。点击悬浮按钮，确认角色资料库可以打开。

只需这一个脚本入口。支持在线画布的版本在酒馆内提供「快速建立」，「完整编辑」会加载 ImgBed 的网页编辑器。手机上也可以直接从 ImgBed 首页打开编辑器，详见[本机保存与导入](profile-editor.md#在手机或电脑上独立编辑)。旧版的 CharInfo 正则和 `$1` 捕获可以停用。

## 按功能准备扩展

| 想使用的功能 | 需要什么 |
| --- | --- |
| 在消息里显示角色卡 | 酒馆助手，以及包含完整 [`<char_info>` 区块](profile-format.md)的回复 |
| 查看当前聊天角色和导入角色状态 | 对应角色卡的 MVU 设置和关系列表 |
| 通过世界书载入档案、保存后立即应用 | 安装并启用「提示词模板」（ST-Prompt-Template） |
| 在酒馆中生成立绘 | [柏宝绘](portraits.md)及可用的生图渠道 |

## 更新

在「查看器设置 → 更新」查看实际运行版本，点「检查更新」查询正式版。自动更新开启时，每 24 小时检查一次，下次启动时尝试加载新版。v0.3.7 及更早的独立安装需要手动替换一次脚本入口。

这里给出的是正式版入口。`dev` 中的 v3 档案、别名、角色动态和新样式等功能不会随开发分支提交自动发布。版本选择与回退规则见[正式版更新](self-updater.md)。
