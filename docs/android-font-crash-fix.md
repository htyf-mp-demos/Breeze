# 漫画盒子 Android 启动闪退修复（1.0.416）

2026-12-06，本地源码 `~/code/htyf-miniapps/apps/Breeze`。应用 ID 为 `htyfapp382645b6364f650dc1f5b85e47c7e0f6`。

## 根因与修复

原小程序 1.0.415 在未加固的正式签名宿主 2.3.2 / 909 中连续两次启动即崩溃：`JavascriptException: Error: Value is undefined, expected an Object`。

原生断点定位到 `expo::makeCodedError`。启动时直接把 Re.Pack 生成的内嵌字体 `data:font/ttf;base64,...` 交给 `Font.loadAsync`，ExpoAsset Android 下载器报错；其原生错误回调又因真实全局对象缺少 `ExpoModulesCore_CodedError` 构造函数而终止宿主。临时诊断恢复该构造函数后确认原始错误来自 `ExpoAsset.downloadAsync`，之后已撤掉该诊断代码。

本次在漫画源码修正触发路径：先把内嵌字体写入缓存中的真实 TTF 文件，再以 `file://` 地址注册。启动字体 Pacifico、阅读页 JetBrains Mono 和 Material Icons 均使用同一加载器；并发加载合并，文件写入失败可以被原 UI 捕获并回退系统字体，失败后可重试。没有修改宿主全局对象，也没有升级依赖版本。

对应文件：`src/reader/bundledFontLoader.ts`、`src/reader/readerFonts.ts`、`src/index.tsx`。版本升为 1.0.416。原来失效的临时 node_modules 软链接已恢复为项目内依赖目录。

## 验证

环境：专用 Android 16 / API 36、ARM64、4 KB 页大小模拟器。宿主分别为此前交付的未加固正式包及 dpt-shell 加固正式包，均为 2.3.2 / 909。不是重新编译宿主后绕过问题。

- `npm run test:fonts`：6 / 6 通过。覆盖真实字体字节还原、数字资源 ID、并发与重复调用、写入失败重试、普通 URI 和无效内嵌资源。
- 两个新增 TypeScript 模块的定向类型检查通过，入口 Babel 编译通过。
- Android 小程序完整构建通过。构建仍提示两个依赖警告：Reanimated 动态 require，以及未使用的 BottomSheetFlashList 可选依赖 `@shopify/flash-list`。
- 未加固正式包：冷启动观察超过 60 秒、首页、书架、更多、详情、章节图片显示、翻页、关闭后重开通过。宿主 PID 4082 保持不变，测试期间崩溃日志为空。
- 加固正式包：冷启动观察超过 60 秒、详情、继续阅读和翻页通过。宿主 PID 4874 保持不变，测试期间崩溃日志为空。
- 设备中三套字体文件与源码逐字节一致。测试范围为本次启动与阅读字体相关回归，不代表所有业务及所有手机型号均已验证。

[首页截图](assets/android-font-fix-416/unhardened-home.png)、[未加固阅读截图](assets/android-font-fix-416/unhardened-reader.png)、[加固阅读截图](assets/android-font-fix-416/hardened-reader.png)、[测试与产物指纹](assets/android-font-fix-416/verification.json)。

## 构建与交付

```bash
cd ~/code/htyf-miniapps/apps/Breeze
npm run test:fonts
./node_modules/.bin/htyf build --non-interactive --project "$PWD" --version 1.0.416 --platform android
```

交付文件为 `dist/dist.dgz`（3,006,968 字节，约 3.01 MB）和 `dist/app.json`。包 SHA-256：`c5b27a5107b58842c535ab4354e74632da86932243090a69a5022a349d728f59`。

**仅完成本地修复、构建和模拟器验证，尚未发布远端。** 本地测试通过 ADB 映射的本机服务加载修复包；交付文件仍使用正式线上地址。要让普通用户获得修复，需要先发布新的 `dist.dgz`，再更新线上 `app.json` 为 1.0.416。这个修复更新小程序包即可，已安装的这两种 APK 不需要重新打包。
