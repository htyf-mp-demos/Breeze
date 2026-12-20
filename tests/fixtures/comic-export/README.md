# 漫画导出格式测试样本

这两个 ZIP 是 `generate.py` 按 Breeze 当前源码构造的**合成样本**，不是从 Breeze 应用采集的导出包。生成方式：`python3 tests/fixtures/comic-export/generate.py`。

- `lib/page/comic_info/method/export_comic.dart`：v2 原始和处理后元数据、章节目录、编号图片、封面；`multi.zip` 模拟目录快照改变章节顺序和已标记跳过的 404 页。
- `rust/src/compressed/compressed.rs`：ZIP 根目录下的 `comic_info.json`、`processed_comic_info.json` 和图片；条目使用 Stored、Unix 0644，不显式创建目录项。
- `jm.zip` 使用内置 JM 图源 ID 和一张普通合成 PNG，代表源码中经下载处理后打包的图片；它不验证 JM 像素反混淆。

`comicImportExportZip.test.js` 用系统 `unzip` 解压并执行目标的规划、实际文件复制、事务提交和离线记录读取。它不覆盖移动宿主的原生解压器、文件选择器、图片显示或真实应用导出包。
