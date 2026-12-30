# Flutter → HTYF 增量核对

原版 breeze-project-org/Breeze main 1d49d2a702b59d2d22c4f3bfd622c42920b122e2，3.1.5+2228。旧差异记录提到 e978fe13，但仓库未保留原验收状态。见 [27 个提交、396 项文件变化](delta.md)。原版归档 1,518 个文件逐一按 Git blob ID 验证，无差异，见 [清单](source-files.txt)。复用 htyf-mp-demos/Breeze 9cc82fb 的 app.json 和 React Native app 模板，保留独立目标目录。

## 本轮对照
- [ ] more → src/ui/MorePage.tsx，品牌、分组、徽标、导航
- [ ] about → 项目、贡献者、联系、反馈、声明
- [ ] change_log_page.dart → 更新日志、分页、刷新、附件、错误
- [ ] webdav_sync → src/sync，FAQ、配置与同步
- [ ] i18n → 原版 zh_CN / en_US，宿主语言与偏好
- [ ] 双端宿主、三语文档、二维码及已知原生差异见 docs/htyf-migration-gaps.md

## 全量目录检查（按源功能归组，尚未逐项验收）

- [ ] .agents (37)
- [ ] .config (1)
- [ ] .editorconfig (1)
- [ ] .env.proxy (1)
- [ ] .fvmrc (1)
- [ ] .gitattributes (1)
- [ ] .githooks (1)
- [ ] .github (11)
- [ ] .gitignore (1)
- [ ] .metadata (1)
- [ ] .puro.json (1)
- [ ] .signpath (1)
- [ ] .vscode (1)
- [ ] AGENTS.md (1)
- [ ] aidoku-upscale-cli (12)
- [ ] analysis_options.yaml (1)
- [ ] android (39)
- [ ] asset (15)
- [ ] build.yaml (1)
- [ ] CHANGELOG.md (1)
- [ ] check_doh.sh (1)
- [ ] devtools_options.yaml (1)
- [ ] docs (9)
- [ ] flatpak (2)
- [ ] flutter_rust_bridge.yaml (1)
- [ ] GIT_EOL_SETUP.md (1)
- [ ] hook (1)
- [ ] integration_test (2)
- [ ] ios (52)
- [ ] lib/config/bika (3)
- [ ] lib/config/client_mode (1)
- [ ] lib/config/global (6)
- [ ] lib/config/jm (3)
- [ ] lib/config/router (2)
- [ ] lib/database/app_database.dart (1)
- [ ] lib/database/backup_restore.dart (1)
- [ ] lib/database/database_errors.dart (1)
- [ ] lib/database/database_opener_io.dart (1)
- [ ] lib/database/database_opener_web.dart (1)
- [ ] lib/database/database_opener.dart (1)
- [ ] lib/database/database.dart (1)
- [ ] lib/database/db.dart (1)
- [ ] lib/database/migration (1)
- [ ] lib/database/plugin_config.dart (1)
- [ ] lib/database/repo_json.dart (1)
- [ ] lib/database/repositories (21)
- [ ] lib/database/sqlite_database.dart (1)
- [ ] lib/debug/coreml_upscale_debug_page.dart (1)
- [ ] lib/debug/memory (4)
- [ ] lib/debug/qjs_runtime_debug_page.dart (1)
- [ ] lib/debug/show_color.dart (1)
- [ ] lib/i18n/en_US.i18n.json (1)
- [ ] lib/i18n/i18n_helper.dart (1)
- [ ] lib/i18n/strings_en_US.g.dart (1)
- [ ] lib/i18n/strings_zh_CN.g.dart (1)
- [ ] lib/i18n/strings.g.dart (1)
- [ ] lib/i18n/system_locale_service.dart (1)
- [ ] lib/i18n/zh_CN.i18n.json (1)
- [ ] lib/main_ui_demo.dart (1)
- [ ] lib/main.dart (1)
- [ ] lib/model/comic_info_meta.dart (1)
- [ ] lib/model/comic_info_meta.freezed.dart (1)
- [ ] lib/model/comic_info_meta.g.dart (1)
- [ ] lib/network/http (14)
- [ ] lib/network/server (11)
- [ ] lib/network/sync (7)
- [ ] lib/network/utils (1)
- [ ] lib/network/webdav.dart (1)
- [ ] lib/object_box/migration (13)
- [ ] lib/object_box/model_json_codec.dart (1)
- [ ] lib/object_box/model.dart (1)
- [ ] lib/object_box/model.g.dart (1)
- [ ] lib/page/about (4)
- [ ] lib/page/app_bootstrap_page.dart (1)
- [ ] lib/page/bookshelf (39)
- [ ] lib/page/change_log_page.dart (1)
- [ ] lib/page/comic_edit (8)
- [ ] lib/page/comic_follow (12)
- [ ] lib/page/comic_info (41)
- [ ] lib/page/comic_list (19)
- [ ] lib/page/comic_read (81)
- [ ] lib/page/comments (15)
- [ ] lib/page/discover (11)
- [ ] lib/page/donwload_task (6)
- [ ] lib/page/download (4)
- [ ] lib/page/font_setting (1)
- [ ] lib/page/login (1)
- [ ] lib/page/login_page.dart (1)
- [ ] lib/page/mobile_nav_metrics.dart (1)
- [ ] lib/page/mobile_nav_strip.dart (1)
- [ ] lib/page/mobile_tab_scaffold.dart (1)
- [ ] lib/page/more (8)
- [ ] lib/page/navigation_bar.dart (1)
- [ ] lib/page/plugin_function (6)
- [ ] lib/page/plugin_home (10)
- [ ] lib/page/plugin_settings (13)
- [ ] lib/page/plugin_store (7)
- [ ] lib/page/search (17)
- [ ] lib/page/search_aggregate (5)
- [ ] lib/page/search_bookmark (4)
- [ ] lib/page/search_result (17)
- [ ] lib/page/setting (31)
- [ ] lib/page/theme_color (7)
- [ ] lib/page/webdav_sync (5)
- [ ] lib/page/webview_page.dart (1)
- [ ] lib/platform/desktop (5)
- [ ] lib/platform/eink (2)
- [ ] lib/plugin/bridge (1)
- [ ] lib/plugin/local_comic_plugin.dart (1)
- [ ] lib/plugin/models (2)
- [ ] lib/plugin/plugin_bytecode_cache.dart (1)
- [ ] lib/plugin/plugin_cloud_update_service.dart (1)
- [ ] lib/plugin/plugin_install_service.dart (1)
- [ ] lib/plugin/plugin_registry_service.dart (1)
- [ ] lib/plugin/plugin_runtime_bridge_factory_io.dart (1)
- [ ] lib/plugin/plugin_runtime_bridge_factory_stub.dart (1)
- [ ] lib/plugin/plugin_runtime_bridge_frb.dart (1)
- [ ] lib/plugin/plugin_runtime_bridge_server.dart (1)
- [ ] lib/plugin/plugin_runtime_bridge.dart (1)
- [ ] lib/plugin/plugin_runtime_loader.dart (1)
- [ ] lib/plugin/plugin_runtime_manager.dart (1)
- [ ] lib/plugin/utils (5)
- [ ] lib/provider/app_bootstrap_status_provider.dart (1)
- [ ] lib/provider/app_bootstrap_status_provider.g.dart (1)
- [ ] lib/provider/comic_follow_provider.dart (1)
- [ ] lib/provider/comic_follow_provider.g.dart (1)
- [ ] lib/provider/comic_read_preference_provider.dart (1)
- [ ] lib/provider/comic_read_preference_provider.g.dart (1)
- [ ] lib/provider/favorite_keys_provider.dart (1)
- [ ] lib/provider/favorite_keys_provider.g.dart (1)
- [ ] lib/provider/global_setting_provider.dart (1)
- [ ] lib/provider/global_setting_provider.g.dart (1)
- [ ] lib/provider/local_preference_provider.dart (1)
- [ ] lib/provider/local_preference_provider.freezed.dart (1)
- [ ] lib/provider/local_preference_provider.g.dart (1)
- [ ] lib/provider/picture_provider.dart (1)
- [ ] lib/provider/picture_provider.g.dart (1)
- [ ] lib/provider/plugin_registry_provider.dart (1)
- [ ] lib/provider/plugin_registry_provider.g.dart (1)
- [ ] lib/provider/search_subscription_provider.dart (1)
- [ ] lib/provider/search_subscription_provider.g.dart (1)
- [ ] lib/service/comic_follow (1)
- [ ] lib/service/download (20)
- [ ] lib/service/lifecycle (5)
- [ ] lib/service/reader (5)
- [ ] lib/service/search_subscription (1)
- [ ] lib/service/startup_database_snapshot_service.dart (1)
- [ ] lib/service/update (4)
- [ ] lib/src/rust (20)
- [ ] lib/type/enum.dart (1)
- [ ] lib/type/pipe.dart (1)
- [ ] lib/ui/components (12)
- [ ] lib/ui/README.md (1)
- [ ] lib/ui/theme (1)
- [ ] lib/ui/ui.dart (1)
- [ ] lib/util/async (2)
- [ ] lib/util/context (1)
- [ ] lib/util/coreml (2)
- [ ] lib/util/device (1)
- [ ] lib/util/error (2)
- [ ] lib/util/event (2)
- [ ] lib/util/file (3)
- [ ] lib/util/font (1)
- [ ] lib/util/io (3)
- [ ] lib/util/ios (1)
- [ ] lib/util/json (5)
- [ ] lib/util/memory (4)
- [ ] lib/util/network (3)
- [ ] lib/util/ohos (8)
- [ ] lib/util/platform (3)
- [ ] lib/util/rust (3)
- [ ] lib/util/storage (3)
- [ ] lib/util/system (11)
- [ ] lib/util/text (1)
- [ ] lib/widgets/comic_cover_transition.dart (1)
- [ ] lib/widgets/comic_entry (6)
- [ ] lib/widgets/comic_simplify_entry (9)
- [ ] lib/widgets/creator_link_card.dart (1)
- [ ] lib/widgets/database_incompatible_app.dart (1)
- [ ] lib/widgets/desktop (2)
- [ ] lib/widgets/dialog.dart (1)
- [ ] lib/widgets/error_view.dart (1)
- [ ] lib/widgets/fluent_dropdown.dart (1)
- [ ] lib/widgets/full_screen_image_view.dart (1)
- [ ] lib/widgets/gesture_lock.dart (1)
- [ ] lib/widgets/memory (1)
- [ ] lib/widgets/memory_monitor_widget.dart (1)
- [ ] lib/widgets/multi_choice_list_dialog.dart (1)
- [ ] lib/widgets/picture_bloc (5)
- [ ] lib/widgets/plugin_icon.dart (1)
- [ ] lib/widgets/section_header.dart (1)
- [ ] lib/widgets/server_setup_app.dart (1)
- [ ] lib/widgets/startup_failure_app.dart (1)
- [ ] lib/widgets/toast.dart (1)
- [ ] LICENSE (1)
- [ ] linux (10)
- [ ] macos (30)
- [ ] ohos (36)
- [ ] packages (24)
- [ ] pubspec.lock (1)
- [ ] pubspec.yaml (1)
- [ ] README.en.md (1)
- [ ] README.md (1)
- [ ] rust (235)
- [ ] script (16)
- [ ] slang.yaml (1)
- [ ] symbols (1)
- [ ] test (181)
- [ ] third_party (28)
- [ ] tool (8)
- [ ] update-tag-version (4)
- [ ] web (7)
- [ ] windows (18)
- [ ] windows-installer (1)

## 代码映射与剩余验收

当前输入为 GitHub 提交归档。未修改原版，未将新提交标成已验收基线。沿用目标 9cc82fb 的 app 模板，无需重新 init。项目已迁至 D:\CODE\Breeze。原版文件位于临时目录 Breeze-original-1d49d2a-extract 下，可由 delta.md 中的完整提交号重建。

| 范围 | 已接入与证据 | 待处理 |
| --- | --- | --- |
| 更多、关于、日志 | src/ui/MorePage、InfoPages、breezeInfo，原图标 Git blob 相同。镜像失败回退、分页、外链、贡献者、八段声明。测试见 breezeInfo 和 infoPages | 复杂 Markdown、更新通道完整回退、订阅合并计数、双端实测 |
| 全局设置、外观、行为 | SettingsScreens、mainTabs、language、MainNavigation、TabRoutes 实现开屏页、隐藏首页和云收藏、按原序号回退。原版中英文目录提取，手动切换优先 | 全局旧页面翻译、动态取色、旧页面固定颜色、字体真机验证、滚动条、应用锁、服务端模式、备份与缓存实机验证 |
| 墨水屏 | einkRefresh、useEinkFlash 与全局设置共用偏好和延迟。开启时打开阅读无动画与优化。测试见 einkRefresh | 实机残影、检测、返回过渡和滚动 |
| 详情、书架 | DetailOperationCards、detailActions、FavoriteFolderPicker、FolderChoices。四个显示项、按宽度重排，追更独立，根目录默认勾选及右侧新建。收藏与下载目录支持手动排序、恢复默认和同步快照。localComicEntry 将本地漫画从收藏与历史直达离线详情，返回原页 | 顶栏真机验收、排序弹窗的封面与拖动实测、本地导入全流程、批处理和同步后的刷新 |
| 下载 | downloadQueue、downloadGroups、DownloadTaskScreen。按源和漫画分组，搜索、排序、组取消和全部取消。详情 ChapterSelectionBar 按选中章节取消排队和下载中的任务。取消先持久化再中断，防止取消同名新任务。阅读期每章图片并发降为 1，拖动或惯性滚动时最多等待 280ms，退出恢复并发。逐图进度不刷新阅读页。测试见 readerActivity、downloadQueue 和 downloadGroups | 完成记录、通知、服务端队列、真机大队列性能 |
| 同步 | SyncConfigScreen、readerSyncEvents、AutoReaderSync、InfoDialog。FAQ、连接成功保存后触发一次同步 | 仅隔离测试，未连接真实用户服务，跨设备兼容性见已知差异 |
| 图源设置 | PluginSettingsView、StandalonePluginSettings。开关状态图标与副标题跟随提交结果。PluginWarmup 并行初始化已启用图源，切换接管实例，换包和停用释放。插件接口版本更新到 3.1.5 | 真机多源预热、商店安装实测、调试脚本切换、删除清理、真实登录及停用图源回归 |
| 阅读、发现、搜索、列表 | 条漫使用 FlatList 原生位置保持和 ColumnViewport 页键映射，布局期间暂缓写历史。ReaderChrome 处理标题、工具栏、进场延迟和墨水屏即时切换。ReaderHistorySampler 每 500 ms 采样，退出补存。参见 docs/ui-parity.md | 异步图片变高、惯性滚动和跨章真机验收、双端转场和系统栏、跨设备历史与订阅同步、列表翻页和真实插件比对 |
| 宿主 | 复用 React Navigation、MMKV、safe-area-context、Bottom Sheet、SVG、device-info、localize 和 HTYF SDK。移除 AsyncStorage 直接依赖与 SDK 同伴依赖，锁文件离线冻结校验通过。未修改 ios/ 或 android/ | 无 Flutter、adb 或 iOS 宿主实测，不能据此判定视觉一致。原生差异见 docs/htyf-migration-gaps.md |

## 搜索订阅与已读章节

- searchSubscription、searchSubscriptionStore 和 subscriptionClient 对齐查询标识、首本变化与增章判定、已读、软删除、过期回调隔离、屏蔽词和三次重试。Node 24 转译执行 12 项测试通过。
- SearchSubscriptionReminder 使用树内浮层，中英文首次提醒倒计时 5 秒，仅确认后记录完成。Jest 已验证关闭和再次进入行为。单源结果菜单与外观入口已接入。追更页可搜索、筛选、排序、单项或批量刷新、全部已读、打开原查询和退订。
- startupChecks 在启动一分钟后依次检查追更和搜索订阅。当前提供应用内更新提示，未接系统通知。禁用或卸载的图源跳过。
- readerSyncExtras、readChapter 与 DetailChapterRow 对应原版搜索订阅、已读章节同步和详情底色。Jest 组件与导航测试为模拟环境，跨图源往返、线上服务、真机触控和 Flutter 数据互通待验收。

## 字体设置

- 对照 font_setting_page.dart 和 font_profile.dart。FontSettingsScreen 显示九档字重与示例，支持分别选取、清除和全部清空。htyfFonts 使用已有文件选择器、RNFS 和 Expo Font，在本机文档目录保存字体，MMKV 记录文件标识。AppText 使用对应字重、400 或系统字体，保留明确指定的阅读器字体。
- 组件测试覆盖回退、重新加载、替换失败、取消、路径限制及正文和输入框更新。文件头检查已通过类型检查，仍需真机测试文档选择、字体注册、TTC 兼容和系统字重显示。选择器可能留下空的 UUID 缓存目录。

## 主题颜色和纯黑模式

- 对照 theme_color_page.dart、color_theme_types.dart、calm_theme.dart 和 main.dart。ThemeColorScreen 使用已有 react-native-svg 绘制色环和饱和度、明度选区。themeColor.ts 保留原版 HSL 限幅和亮色前景判断。运行 node scripts/test-theme-color.cjs <原版目录>，用上游 Dart 常量逐一核对 6 套预设在两种亮度下的 48 项颜色，以及 RGB 与 HSV 抽样往返。
- useCalm 通过同一份 MMKV 刷新已挂载组件。globalBackup 支持 seedColor 和 isAMOLED，恢复后刷新。覆盖 25 项色卡、拖动、纯黑切换、关闭后还原深色预设、重载与非法值。手动颜色以不透明 ARGB 整数存储。
- 未完成系统动态取色、旧页面固定色替换、原版色盘圆角与选中动效、实机手势和视觉验收。未引入原生依赖。

## 下载书架与外部漫画

- ShelfSpeedDial、ShelfFolderMenu 对照 folder_shelf_page.dart 与 calm_overlay_actions.dart。左右手位置、隐藏目录、帮助说明、更多按钮、菜单卡片和 160 / 110 毫秒动画。下载书架分开提供外部漫画与 Breeze 导入。模拟测试核对菜单位置、时长、取消和分支入口。
- localArchivePlan、htyfExternalComic、scanChapterArchive、comicTar 对照 local_comic_import.dart、LocalComicScanner、comic_archive.rs。普通图片包每次新建 zephyr_local_comic 漫画，以独立 ID 关联下载根目录，保留分卷与本地页身份。最浅层命名封面优先，否则复用首张图片。对不同原名但归一化相同的文件附加数字，防止目标冲突。
- Python tarfile 和 zipfile 生成 PAX CBT、嵌套 CBZ、长中文路径及重名图片。用隔离文件系统替代 RNFS、系统选择和 ZIP 解压，实际调用 importExternalComic 与下载导入事务。回读 4 章、7 张图片、封面及根链接，按字节核对，第二次导入保留两本。暂存区无图片，选择器留下空目录。TAR 另测校验、穿越、软硬链接、截断、GNU 和 PAX 路径。未验证设备选择器。

## 下载详情、编辑漫画

- 对照 comic_info.dart、comic_edit_page.dart、comic_edit_document.dart、comic_edit_provider.dart 和 comic_edit_service.dart。DetailTools 复用 Header 的胶囊测量与 InTreeOverlay。在线和离线都有首页、追更与菜单，离线使用记录的图源身份并增加编辑和单本 ZIP。ComicEdit 为独立 React Navigation 路由。
- ComicEditScreen 三个标签页。OfflineLibrary.edit 核对当前记录、下载清理与导入状态，serialOffline 串行化同一漫画的修改。标题、分卷、章名、章节与图片顺序按操作保存。comicCoverEdit 先复制后更新索引，提交失败清理新封面。只回收该漫画以前由本地编辑生成的规范封面。已接入新增、导入、删除与图片多选移动。
- comicPageEdit、htyfComicPageEdit、scanChapterArchive 对照原版 LocalComicScanner、prepareLocalComicScan 和 ComicEditService。按目录与分卷导入 ZIP / CBZ / TAR / CBT，单章以文件名命名，支持嵌套。图片跨章保留顺序，同名避让，先复制后提交。删除最后一章保留空漫画，备份恢复保留空章，阅读跳过空章。Android 目录选择与 RAR、7z 系列压缩格式尚待迁移。
- 模拟组件验证新增、导入目标、长按全选、移动、取消删除和确认。Node 磁盘夹具用真实 PNG 与嵌套 ZIP、CBZ，替换宿主选择器、文件桥和解压器，调用 savePageEdit 验证复制不完整、提交冲突、目标重名、移动、ZIP 逐字节回读和最后一章清理。offlineLibrary 和 downloadQueue 共 46 项通过。未验证设备相册、原生解压器或目录授权。
- __tests__/comicEdit.test.js 使用模拟组件及文件适配器检查在线和离线菜单、空标题、编辑锁、旧快照、重排后 ZIP、封面更换及失败清理。临时磁盘夹具使用两张 PNG 先后更换封面，强制提交冲突后确认目录和数据未变。两次 ZIP 回读均逐字节核对封面、原始页，最终只留一份封面和一个页面文件。系统相册、真机触控、菜单布局和导航仍需验收。

## 下载漫画导出与旧文件兼容

- 对照 batch_export_comics.dart、export_comic.dart、import_comic.dart 和 storage_setting_page.dart。DownloadShelfView 支持多选逐本导出和结果统计。comicExport 生成 v2 双元数据与编号图片，中文文件名使用 UTF-8，按块计算校验值后写入 Stored 文件头，按原版导入器的下标规则对齐跳图后的清单。导出使用本地图片，未联网补封面。
- Android 使用文档选择器保存目录提示，只存本机 MMKV。系统可能忽略 initialUri，仍需逐本确认。下载详情更多菜单支持单本 ZIP。当前没有文件夹直写和原生端互导验收。整库备份保留独立系统保存流程。
- backupAssetPaths 为旧图片和封面生成受限候选路径，新版优先，备份恢复只落到规范文件名。磁盘夹具验证六种旧图片布局、旧封面、重复与损坏。漫画包由 adm-zip 读取并通过 planComicImport，验证跳图、封面、中文目录、逻辑 ID、请求 ID 和存储 ID。独立 Python zipfile 核对 16,807,923 字节样本，双章节共 20 页，逐张比对数据、前导零页码、UTF-8 路径和 CRC。模拟界面验证多选导出、目录保存、取消、异常与清除。

## 存储与缓存

- GlobalSettingsScreen → StorageSettings → CacheSettings。StorageSettingsScreen 和 SettingIcon 复用移动端圆角图标、768 点内容列、明暗配色和中英文文案，标题栏独立测量宿主胶囊区域。容量统计在存储页重新获得焦点时更新。
- CacheManager、htyfCache 与 useCacheStartup 对应原版 manageCacheSize 和 needCleanCache。只扫描应用的图片与评论头像目录。使用同一 MMKV 保存设置，不清理下载和导入暂存。详见 docs/htyf-migration-gaps.md。
- cacheManager.test.js 与 cacheStartup.test.js 共 12 项，覆盖目录范围、文件队列、阈值、取消与确认、失败提示、启动顺序和卸载取消。settingsScreens.test.js 同时检查从全局设置进入存储。tests/cacheFiles.test.ts 在隔离磁盘夹具中清理 25 个图片及头像文件，另有 6 个受保护文件逐字节保持不变。未清理任何真实用户缓存。

## 发现与插件管理

- DiscoverHeader 与 DiscoverPage 对照 discover_page.dart、plugin_card.dart，保留胶囊避让，按搜索、排序顺序展示顶栏入口，宽度上限 880。插件卡片展示版本与状态，停用时收起功能区，信息获取失败可重试。
- PluginManagement、pluginDebug、pluginRegistry 对应 plugin_settings_content.dart、plugin_install_service.dart 和 plugin_registry_service.dart。支持两种重装方式、UUID 校验、调试地址、拉取回退与重载。启用及停用图源均可进入设置。
- removeInstalledPlugin、DownloadQueue、FolderShelfStore 对应插件删除流程。独立数据测试覆盖确认与取消、同 ID 跨来源隔离、活动下载写入、删除锁、失败恢复日志和同步删除标记。保留差异见 docs/htyf-migration-gaps.md。
- 管理和删除组件及数据测试 12 项，发现页与顶栏测试 11 项。Node 单独验证 downloadQueue、folderShelfStore、cloudCatalog、pluginRegistry、offlineLibrary 共 74 项。插件运行时套件 75 项通过。

## 插件商店与详情

- plugin_store_page.dart、cloud_plugin_card.dart、cloud_plugin_item.dart 对应 PluginStore 和 cloudCatalog。搜索名称、作者和仓库，区分初次失败、刷新失败、空列表和无匹配，提供安装、更新、主页与仓库入口。目录刷新和安装各自维护状态。
- plugin_detail_page.dart、plugin_detail.dart 对应 PluginDetailPage、pluginDetail、PluginSettingsView 和独立设置路由。按能力展示详情，使用设置页持有的图源实例，展示图标、版本、来源、UUID、作者和简介。离开设置页释放引用。
- cloudCatalog、pluginSettings 的 Node 测试共 10 项通过。新增商店和详情组件测试覆盖筛选、重试、链接、安装分支、能力和会话。详见 docs/htyf-migration-gaps.md。

## 图源运行时与设置

- PluginSettingsView 和 StandalonePluginSettings 对应 plugin_settings_content.dart。单选即时提交，多选与文本保留草稿，密码遮罩。PluginAccountCard 对应 plugin_user_info_card.dart，按能力读取账号信息，支持加载失败重试。SettingsLoginSessions 将设置页运行时与阅读图源隔离。
- node scripts/test-plugin-runtime.cjs <原版目录> 运行 75 项图源测试。node scripts/test-quickjs-bindings.cjs <原版目录> <外部 QuickJS 项目目录> 使用独立安装的 quickjs-emscripten 0.31.0，加载 22 段脚本，原版 regex.rs、xml.rs 各 6 段 JavaScript 返回值与 Node 一致。未执行 Rust 测试程序，未验证可选 Crypto 或真实宿主。运行时限制见 docs/htyf-migration-gaps.md。

## 检查

- Node 24 下 tsc --noEmit 通过，pnpm 10.29.3 冻结锁文件离线校验通过。已有 react-native-nitro-buffer 要求的 react-native-nitro-modules 上限 0.37.1，模板锁定 0.37.2，仍有同伴依赖警告。
- HTYF CLI 0.7.20 的项目补丁处理 Windows 路径和 ZIP 归档。首次默认超时后发现 22 字节空包，已废弃。修正后构建采用单次 30 分钟上限，空依赖报告和缺失入口文件会报错。
- Android 与 iOS 均已构建，保存在本机 .htyf/verified-1.0.620/ 下，依次为 dist.android.dgz（3,196,223 字节）与 dist.ios.dgz（3,193,713 字节）。两个包均已检查条漫前插、上下工具栏、历史采样、搜索订阅、已读章节、启动检查、图源接口、账号卡片、登录会话、插件商店、插件详情、插件管理、调试回退、来源清理、发现页、存储、缓存管理、启动容量检查、阅读、图源、全局设置与离线漫画备份、脚本校验、版本提示、队列清空、下载目录恢复、旧图片路径、漫画 ZIP 导出、自定义路径、详情菜单、漫画编辑、封面保存、章节增删与导入、图片多选移动、外部漫画、书架菜单、TAR 和 CBT 解包、主题颜色、纯黑模式、九档字体设置代码及 ZIP CRC，容器 init 与 get(App) 均通过，入口 bundle 与各自编译输出一致，依赖报告各 148 项，含 react-native，无 AsyncStorage。两个包未发布。README 和构建目录的分享码按分享协议验证，两个包内的下载码均与 zipUrl 一致。
- 阅读备份对照 lib/page/setting/data_backup、rust/src/api/data_backup.rs 及 sync_backup.rs。StorageSettingsScreen 与 htyfBackup 提供保存、选择和确认，readerZip 校验 Stored 目录、文件头与 CRC，readerBackup 隔离重建九张阅读表。RecoverableBatchStorage v2 日志支持删除并重放，继续识别 v1。Python zipfile 生成 19 表夹具，导入书签后再次导出并由 Python 校验 CRC 和锚点。readerBackup 与 cacheManager 用隔离夹具验证，未读取或覆盖用户数据。原版全量双向兼容、原版真实样本和宿主文件操作待验。
- pluginBackup 对照 Rust plugins.rs 与 Flutter plugin_registry_service.dart，图源脚本和配置可随阅读记录恢复。覆盖顺序、调试地址、已停用、重复身份、配置并发变化与旧包保留。scripts/test-quickjs-bindings.cjs 通过真实 QuickJS 调用合成脚本的 getInfo，匹配和不匹配均符合预期。宿主热切换与原版真机导出包仍待验证。
- globalBackup 对照 global_setting.dart、user_settings.rs、sync_backup.rs，使用白名单恢复已支持的偏好，确认前核查版本和覆盖范围。恢复完成后重建主界面状态。Python 生成的 19 表 ZIP 经应用导入再导出，核对主题、英文、书架、阅读方向、字号和排除同步凭据。尚需原版真机文件和宿主重建验证。
- 离线数据对照 sync_backup.rs、download_asset_store.dart、comic_download_task.dart。DownloadQueue 先暂停工作并等待退出，提交后不恢复过期任务。downloadZip、offlineBackup、downloadSwap 与 htyfDownloadBackup 处理图片分块、身份映射、同盘切换和启动恢复。独立 Python 读写 800000 字节夹具，Jest 临时磁盘覆盖 CRC、空间不足、重命名失败、提交失败和中断重放。仍需两端原生文件桥和原版备份验收。
- Jest 全量 167 组、618 项通过。Windows 使用系统 tar 解压本地 ZIP 测试夹具，导入测试在当前盘建立 POSIX 格式临时目录。运行参数为 --runInBand --silent --testTimeout=30000。
- 本地 Node 24 对新建的 breezeInfo、detailActions、downloadGroups、mainTabs 和 language 测试共 11 项通过。通过 TypeScript 转译运行 downloadQueue、autoReaderSync、einkRefresh、offlineLibrary、readerActivity 共 59 项通过。folderShelfStore、folderLinkMerge 共 19 项通过。localComicEntry、pluginWarmup 另有 3 项通过。
- 项目 scripts/test-reader-*.cjs 四组通过，离线 48、同步 128、图片 63、阅读流 70。离线文件夹具将 Windows 分隔符转换为移动端格式。各测试集合有交叉，不能直接累加。
- react-test-renderer 模拟宿主检查了开屏页、语言、详情操作、更多、关于、日志、同步 FAQ、墨水屏、下载分组和收藏夹。模拟组件不覆盖原生布局与真机触控。
- .htyf-migration/verify-share.py 解码 README，匹配本地 1.0.620。线上 1.0.619，两个包与分享页 HTTP 200。此次未发布。
