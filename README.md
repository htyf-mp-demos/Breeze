# Breeze 阅读小程序 / Breeze Reader Mini App

Breeze Android/iOS 阅读功能的红糖云服迁移项目，提供 JavaScript 漫画图源、搜索、阅读和下载等功能；完整 1:1 迁移仍在进行中。  
This is the Hongtang Cloud Service migration of Breeze's Android/iOS reader, including JavaScript comic sources, search, reading and downloads. Full 1:1 migration is still in progress.

## 预览、分享与使用 / Preview, Share and Use

**漫画盒子 · 1.0.420**　[分享入口](https://mp.dagouzhi.com/share?data=%7B%22type%22%3A%22app%22%2C%22entry%22%3A%22.%2Fsrc%2Findex.tsx%22%2C%22version%22%3A%221.0.420%22%2C%22name%22%3A%22%E6%BC%AB%E7%94%BB%E7%9B%92%E5%AD%90%22%2C%22appid%22%3A%22htyfapp382645b6364f650dc1f5b85e47c7e0f6%22%2C%22rotate%22%3A%22auto%22%2C%22appUrlConfig%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_breeze%2Flatest%2Fapp.json%22%2C%22zipUrl%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_breeze%2Flatest%2Fdist.%5BPLATFORM%5D.dgz%22%2C%22projectname%22%3A%22Breeze%22%2C%22engines%22%3A%222.0.0%22%7D)  
**Breeze · 1.0.420**　[Share link](https://mp.dagouzhi.com/share?data=%7B%22type%22%3A%22app%22%2C%22entry%22%3A%22.%2Fsrc%2Findex.tsx%22%2C%22version%22%3A%221.0.420%22%2C%22name%22%3A%22%E6%BC%AB%E7%94%BB%E7%9B%92%E5%AD%90%22%2C%22appid%22%3A%22htyfapp382645b6364f650dc1f5b85e47c7e0f6%22%2C%22rotate%22%3A%22auto%22%2C%22appUrlConfig%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_breeze%2Flatest%2Fapp.json%22%2C%22zipUrl%22%3A%22https%3A%2F%2Fraw.githubusercontent.com%2Fhtyf-mp-demos%2Fdemo%2Fmain%2Fv2%2Fplugin_breeze%2Flatest%2Fdist.%5BPLATFORM%5D.dgz%22%2C%22projectname%22%3A%22Breeze%22%2C%22engines%22%3A%222.0.0%22%7D)

应用 ID 为 `htyfapp382645b6364f650dc1f5b85e47c7e0f6`。红糖云服会根据设备系统选择 iOS 或 Android 包。  
App ID is `htyfapp382645b6364f650dc1f5b85e47c7e0f6`. The Hongtang app selects the package for your device.

![漫画盒子分享二维码 / Share QR](docs/assets/htyf-share-qr.png)

1. 从[红糖云服官网](https://mp.dagouzhi.com)的下载入口安装并打开 App。 / Visit the [official site](https://mp.dagouzhi.com), follow its download link and open the app.
2. 点首页搜索框旁的扫码按钮，按提示允许相机权限，扫描上图并点「打开」，等候添加和加载。 / Tap the scanner beside the home search box, allow camera access, scan the QR above, tap Open and wait for installation and loading.
3. 在「书架 → 筛选」试用「不显示文件夹」和「网格列数」。从首页进入漫画详情，点「开始阅读 → 章节目录」切换正序或倒序。 / In Shelf → Filter try hiding folders and changing the phone grid. From Home open a comic, start reading and switch the chapter list between ascending and descending.
4. 将上面的分享链接或二维码发给其他人，他们可按相同步骤添加。 / Send the link or QR to others to follow the same steps.

### 本地预览和发布 / Local preview and deployment

在此目录运行，设备需能访问开发机并使用红糖云服调试宿主。调试服务的地址仅在服务运行时有效。 / Run here with a Hongtang debug host on the same reachable network. The preview address is temporary.

```sh
pnpm exec htyf debug --non-interactive --project "$PWD"
```

按平台单独构建。每次构建均会覆盖 dist，发布前请保留对应平台的包。 / Build separately per platform and save the output before the next build overwrites dist.

```sh
NODE_ENV=production BABEL_ENV=production pnpm exec htyf build --non-interactive --project "$PWD" --platform ios
# Android 端改用 / For Android use --platform android
# ZXING_ROOT 指向已安装的 zxing-wasm 目录 / Set ZXING_ROOT to the installed zxing-wasm directory
node .htyf-migration/verify-share.cjs dist/qrcode.png
cp dist/qrcode.png docs/assets/htyf-share-qr.png
# 更新上方分享链接后复核 / Check again after updating both share links
node .htyf-migration/verify-share.cjs docs/assets/htyf-share-qr.png
```

[demo 配置](https://raw.githubusercontent.com/htyf-mp-demos/demo/main/v2/plugin_breeze/latest/app.json) 使用 `dist.[PLATFORM].dgz`。分别保存为 `dist.ios.dgz` 和 `dist.android.dgz`，并保留 iOS 副本 `dist.dgz` 兼容旧链接。  
The demo config uses `dist.[PLATFORM].dgz`. Save each build as `dist.ios.dgz` or `dist.android.dgz` and keep an iOS copy at `dist.dgz` for older links.

[本轮迁移与验收 / Changes and checks](.htyf-migration/checklist-e978fe13.md) · [已知差异 / Known gaps](docs/htyf-migration-gaps.md)

### 开发环境准备

- **安装依赖**
  在本项目目录执行以下命令。

```bash
pnpm install --frozen-lockfile
```

用于安装 React Native 工程及相关工具依赖。

- **React Native 开发**
  - 按标准 React Native 开发流程进行：
    - 在本目录进行 JS/TS 代码开发。
    - 调试方式与普通 RN 项目一致（Metro、调试工具等）。

### 资源地址配置（app.json）

通过修改 `app.json` 中的字段，让别人可以拉取和更新你的应用资源：

- **appUrlConfig**
  - 指定应用配置 / 元数据地址（如版本号、更新说明等）。
  - 一般为 HTTP(S) 接口或静态 JSON 配置地址。

- **zipUrl**
  - 指定应用静态资源压缩包（zip）的下载地址。
  - 他人只需按约定更新此 zip 包，即可完成分发或在线更新。

> 记忆小贴士：  
> - `appUrlConfig`：从哪儿拿“配置”。  
> - `zipUrl`：从哪儿拿“代码资源包”。

### app.json 字段总览

下面是 `app.json` 的完整结构（示意）以及各字段的含义：

```ts
{
  /**
   * 应用类型
   * 1. app: 小程序（本模版）
   * 2. game: 小游戏
   * 3. web: H5/WebView 小程序
   * 4. plugin: 插件
   */
  type: 'app' | 'game' | 'web' | 'plugin';
  /** appid，小程序在红糖云服中的唯一 ID */
  appid: string;
  /**
   * 横竖屏配置
   * - undefined/null: 默认竖屏
   * - 'auto': 自动随系统竖/横屏
   * - 'landscape': 横屏
   * - 'portrait': 竖屏
   */
  rotate?: 'auto' | 'landscape' | 'portrait';
  /** 应用图标地址 */
  icon?: string;
  /** 应用名称（展示名称） */
  name: string;
  /** 资源地址（静态资源 zip 包） */
  zipUrl: string;
  /** 版本号 */
  version: string;
  /** 线上配置地址（如 app.json 配置接口） */
  appUrlConfig: string;
  /** H5 应用地址（仅 type='web' 时有意义） */
  webUrl?: string;
  /** 引擎版本（如 react-native@0.7x.x） */
  engines: string;
}
```

- 对于 **应用模版**（`type: 'app'`）：
  - 建议必填：`type`、`appid`、`name`、`zipUrl`、`version`、`appUrlConfig`、`engines`。
  - 可选：`rotate`（横竖屏）、`icon`、`webUrl`（一般不用）。
  - 客户端会先访问 `appUrlConfig` 获取最新配置，再根据配置或本地的 `zipUrl` 加载 React Native 资源包。

### 入口文件

当前配置的业务入口是 `src/index.tsx`；项目根目录的 `index.js` 配合模板构建入口使用。

### 在红糖云服 App 上体验 / 真机调试

当你希望在红糖云服 App 内体验或给他人真机测试时，可通过打包命令生成资源包：

使用本页顶部的非交互式 `htyf build` 命令分别构建 iOS 和 Android。

- 会打包当前 React Native 应用小程序资源。
- 生成供红糖云服 App 拉取的分发 / 调试包。

### 推荐工作流

1. 使用 React Native 正常开发、调试应用代码。
2. 在 `app.json` 中配置好 `appUrlConfig`、`zipUrl`，约定给其他人使用和更新的地址。
3. 使用顶部的构建命令生成目标平台资源包，并分别保存构建结果。
4. 将配置和资源包上传到对应地址，再生成并验证项目分享链接和二维码。


