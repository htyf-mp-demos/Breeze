# 旧版记录至当前原版的增量

e978fe1311b9875a2e73978c2213b93b9660e212 → 1d49d2a702b59d2d22c4f3bfd622c42920b122e2

## 提交

- d899b4fa perf(download): 优化大量章节下载时的阅读滑动卡顿 (#287)
- f9812fb9 feat(download): 新增批量取消下载功能并修复取消边界问题 (#288)
- 0912ec32 fix(download): 加固下载队列调度与阅读期状态协调边界
- 5019a219 chore(rquickjs_playground): 清理 pnpm_demo 遗留类型与废弃示例
- feb4bd1b refactor(rquickjs_playground): 拆分 06_url.js 中的 Rust URLSearchParams 胶水代码
- 535771d5 feat(rquickjs_playground): 新增 BreezeXml 与 BreezeRegex 运行时 API
- 1df6d15c chore(rust): 更新 Cargo.lock 以包含 ouroboros 与 roxmltree 依赖
- 79752d26 perf(cover): 移除封面标题文字阴影模糊以规避 Impeller 卡顿
- f757f42c fix(comic_info): 本地导入漫画从收藏与历史可正常打开
- 9f916b80 feat(comic_info): 本地收藏长按默认勾选根目录
- 8c95c2c1 feat(bookshelf): 新建文件夹入口移到根目录行右侧
- fec5db36 fix(sync): 修复云同步后空书架不刷新与下载静默跳过
- cf32842e feat(bookshelf): 为收藏和下载文件夹添加手动排序功能
- ae32a44e chore: 更新 v3.1.5 版本号与更新日志
- 06e9f1c1 chore: update latest release to v3.1.5
- cf19b94b chore: update plugin list in README
- 5c036b5d fix(more): 修复关闭搜索书签后更多页残留多余分割线的问题
- 2fe9acdf style(plugin_settings): 为插件设置开关项补充前置图标
- a3eff1d1 fix(ios): 仅在非 iOS 平台开启触控重采样以规避高刷屏滑动速度异常
- 84d2cc19 fix(android): 优化平板屏幕方向判定与全屏横屏适配
- 890390e2 feat(plugin): 启动时并行立即初始化已启用插件
- fbc4997d refactor(comic_read): 迁移阅读器状态管理至 Riverpod 代码生成并优化细粒度监听
- 79970cd2 fix(comic_read): 改用双向滚动消除向上加载上一话时的跳顶回滚
- 9e9b6edc refactor: 全量迁移 Bloc/Cubit 至 Riverpod 3 代码生成并移除 Bloc 依赖
- fccd05f7 fix(comic_list): 修复加载第二页时状态重置为 initial 的问题
- dcd1526c chore(rquickjs): 升级 rquickjs 至 0.15.0 并合并 quickjs-ng 与 Telegram 安全性能补丁
- 1d49d2a7 fix(comic_read): 修复进入阅读页操作栏收起动画、历史同步及状态栏偏移问题

## 文件变更

两版完整树对比，共 396 项。重命名保留删除和新增两条记录。

```text
A  lib/page/bookshelf/provider/bookshelf_search_provider.dart
A  lib/page/bookshelf/provider/bookshelf_search_provider.freezed.dart
A  lib/page/bookshelf/provider/bookshelf_search_provider.g.dart
A  lib/page/bookshelf/provider/folder_shelf_provider.dart
A  lib/page/bookshelf/provider/folder_shelf_provider.freezed.dart
A  lib/page/bookshelf/provider/folder_shelf_provider.g.dart
A  lib/page/bookshelf/widgets/folder_order_dialog.dart
A  lib/page/comic_edit/provider/comic_edit_provider.dart
A  lib/page/comic_edit/provider/comic_edit_provider.freezed.dart
A  lib/page/comic_edit/provider/comic_edit_provider.g.dart
A  lib/page/comic_info/provider/comic_history_summary_provider.dart
A  lib/page/comic_info/provider/comic_history_summary_provider.g.dart
A  lib/page/comic_info/provider/comic_info_provider.dart
A  lib/page/comic_info/provider/comic_info_provider.freezed.dart
A  lib/page/comic_info/provider/comic_info_provider.g.dart
A  lib/page/comic_info/provider/comic_info_providers.dart
A  lib/page/comic_info/provider/comic_preview_provider.dart
A  lib/page/comic_info/provider/comic_preview_provider.freezed.dart
A  lib/page/comic_info/provider/comic_preview_provider.g.dart
A  lib/page/comic_info/provider/episode_download_provider.dart
A  lib/page/comic_info/provider/episode_download_provider.g.dart
A  lib/page/comic_list/provider/comic_list_provider.dart
A  lib/page/comic_list/provider/comic_list_provider.freezed.dart
A  lib/page/comic_list/provider/comic_list_provider.g.dart
A  lib/page/comic_list/provider/plugin_paged_comic_list_provider.dart
A  lib/page/comic_list/provider/plugin_paged_comic_list_provider.freezed.dart
A  lib/page/comic_list/provider/plugin_paged_comic_list_provider.g.dart
A  lib/page/comic_read/controller/reader_column_scroll_handle.dart
A  lib/page/comic_read/domain/reader_chapter_catalog.dart
A  lib/page/comic_read/domain/reader_slot_mapper.dart
A  lib/page/comic_read/model/seamless_chapter.dart
A  lib/page/comic_read/provider/reader_image_size_provider.dart
A  lib/page/comic_read/provider/reader_image_size_provider.g.dart
A  lib/page/comic_read/provider/reader_initial_chapter_provider.dart
A  lib/page/comic_read/provider/reader_initial_chapter_provider.g.dart
A  lib/page/comic_read/provider/reader_interaction_providers.dart
A  lib/page/comic_read/provider/reader_interaction_providers.freezed.dart
A  lib/page/comic_read/provider/reader_interaction_providers.g.dart
A  lib/page/comic_read/provider/reader_providers.dart
A  lib/page/comic_read/provider/reader_seamless_provider.dart
A  lib/page/comic_read/provider/reader_seamless_provider.freezed.dart
A  lib/page/comic_read/provider/reader_seamless_provider.g.dart
A  lib/page/comic_read/provider/reader_session_config.dart
A  lib/page/comic_read/provider/reader_session_config.g.dart
A  lib/page/comic_read/widgets/controls/auto_read_control.dart
A  lib/page/comic_read/widgets/controls/eink_refresh_control.dart
A  lib/page/comic_read/widgets/modes/reader_interactive_canvas.dart
A  lib/page/comments/provider/comments_provider.dart
A  lib/page/comments/provider/comments_provider.freezed.dart
A  lib/page/comments/provider/comments_provider.g.dart
A  lib/page/discover/provider/discover_provider.dart
A  lib/page/discover/provider/discover_provider.freezed.dart
A  lib/page/discover/provider/discover_provider.g.dart
A  lib/page/donwload_task/provider/download_task_provider.dart
A  lib/page/donwload_task/provider/download_task_provider.freezed.dart
A  lib/page/donwload_task/provider/download_task_provider.g.dart
A  lib/page/plugin_function/provider/plugin_function_provider.dart
A  lib/page/plugin_function/provider/plugin_function_provider.freezed.dart
A  lib/page/plugin_function/provider/plugin_function_provider.g.dart
A  lib/page/plugin_home/provider/plugin_home_provider.dart
A  lib/page/plugin_home/provider/plugin_home_provider.freezed.dart
A  lib/page/plugin_home/provider/plugin_home_provider.g.dart
A  lib/page/plugin_settings/provider/plugin_settings_provider.dart
A  lib/page/plugin_settings/provider/plugin_settings_provider.freezed.dart
A  lib/page/plugin_settings/provider/plugin_settings_provider.g.dart
A  lib/page/plugin_store/provider/plugin_store_provider.dart
A  lib/page/plugin_store/provider/plugin_store_provider.freezed.dart
A  lib/page/plugin_store/provider/plugin_store_provider.g.dart
A  lib/page/search_aggregate/provider/search_aggregate_provider.dart
A  lib/page/search_aggregate/provider/search_aggregate_provider.freezed.dart
A  lib/page/search_aggregate/provider/search_aggregate_provider.g.dart
A  lib/page/search_bookmark/provider/search_bookmark_provider.dart
A  lib/page/search_bookmark/provider/search_bookmark_provider.freezed.dart
A  lib/page/search_bookmark/provider/search_bookmark_provider.g.dart
A  lib/page/search_result/provider/search_result_provider.dart
A  lib/page/search_result/provider/search_result_provider.freezed.dart
A  lib/page/search_result/provider/search_result_provider.g.dart
A  lib/page/search/provider/search_query_provider.dart
A  lib/page/search/provider/search_query_provider.freezed.dart
A  lib/page/search/provider/search_query_provider.g.dart
A  lib/provider/app_bootstrap_status_provider.dart
A  lib/provider/app_bootstrap_status_provider.g.dart
A  lib/provider/picture_provider.dart
A  lib/provider/picture_provider.g.dart
A  lib/service/download/reader_activity_gate.dart
A  rust/rquickjs_playground/js/06b_url_rust_patch.js
A  rust/rquickjs_playground/src/regex/js_binding.rs
A  rust/rquickjs_playground/src/regex/mod.rs
A  rust/rquickjs_playground/src/tests/regex.rs
A  rust/rquickjs_playground/src/tests/xml.rs
A  rust/rquickjs_playground/src/xml/js_binding.rs
A  rust/rquickjs_playground/src/xml/mod.rs
A  test/bookshelf/folder_order_dialog_test.dart
A  test/bookshelf/shelf_refresh_after_sync_test.dart
A  test/comic_read/column_bidirectional_prepend_test.dart
A  test/comic_read/reader_initial_menu_hide_test.dart
A  test/comic_read/reader_riverpod_perf_test.dart
A  test/download/comic_download_isolate_test.dart
A  test/download/download_batch_cancel_test.dart
A  test/download/download_reader_perf_test.dart
A  test/network/sync/comic_sync_remote_selection_test.dart
A  test/util/device/responsive_test.dart
D  lib/cubit/bool_select.dart
D  lib/cubit/int_select.dart
D  lib/cubit/list_select.dart
D  lib/cubit/string_select.dart
D  lib/page/bookshelf/bloc/bloc.dart
D  lib/page/bookshelf/bloc/folder_shelf_bloc.dart
D  lib/page/bookshelf/bloc/folder_shelf_event.dart
D  lib/page/bookshelf/bloc/folder_shelf_event.freezed.dart
D  lib/page/bookshelf/bloc/folder_shelf_state.dart
D  lib/page/bookshelf/bloc/folder_shelf_state.freezed.dart
D  lib/page/bookshelf/cubit/bookshelf_search_cubit.dart
D  lib/page/bookshelf/cubit/cubit.dart
D  lib/page/bookshelf/cubit/search_status.dart
D  lib/page/bookshelf/cubit/search_status.freezed.dart
D  lib/page/comic_edit/cubit/comic_edit_cubit.dart
D  lib/page/comic_info/bloc/comic_preview_bloc.dart
D  lib/page/comic_info/bloc/comic_preview_event.dart
D  lib/page/comic_info/bloc/comic_preview_event.freezed.dart
D  lib/page/comic_info/bloc/comic_preview_state.dart
D  lib/page/comic_info/bloc/comic_preview_state.freezed.dart
D  lib/page/comic_info/bloc/get_comic_info_bloc.dart
D  lib/page/comic_info/bloc/get_comic_info_event.dart
D  lib/page/comic_info/bloc/get_comic_info_event.freezed.dart
D  lib/page/comic_info/bloc/get_comic_info_state.dart
D  lib/page/comic_info/bloc/get_comic_info_state.freezed.dart
D  lib/page/comic_info/cubit/cubit.dart
D  lib/page/comic_info/cubit/episode_download_status_cubit.dart
D  lib/page/comic_info/cubit/episode_selection_cubit.dart
D  lib/page/comic_list/cubit/comic_list_cubit.dart
D  lib/page/comic_list/cubit/comic_list_state.dart
D  lib/page/comic_list/cubit/comic_list_state.freezed.dart
D  lib/page/comic_list/cubit/plugin_paged_comic_list_cubit.dart
D  lib/page/comic_list/cubit/plugin_paged_comic_list_state.dart
D  lib/page/comic_list/cubit/plugin_paged_comic_list_state.freezed.dart
D  lib/page/comic_read/bloc/page_bloc.dart
D  lib/page/comic_read/bloc/page_event.dart
D  lib/page/comic_read/bloc/page_event.freezed.dart
D  lib/page/comic_read/bloc/page_state.dart
D  lib/page/comic_read/bloc/page_state.freezed.dart
D  lib/page/comic_read/cubit/image_size_cubit.dart
D  lib/page/comic_read/cubit/reader_cubit.dart
D  lib/page/comic_read/cubit/reader_seamless_cubit.dart
D  lib/page/comic_read/cubit/reader_seamless_state.dart
D  lib/page/comic_read/cubit/reader_seamless_state.freezed.dart
D  lib/page/comic_read/cubit/reader_state.dart
D  lib/page/comic_read/cubit/reader_state.freezed.dart
D  lib/page/comic_read/view/parts/comic_read_auto_read_part.dart
D  lib/page/comic_read/view/parts/comic_read_eink_part.dart
D  lib/page/comic_read/view/parts/comic_read_init_part.dart
D  lib/page/comic_read/view/parts/comic_read_interaction_part.dart
D  lib/page/comic_read/view/parts/comic_read_system_ui_part.dart
D  lib/page/comic_read/view/parts/comic_read_view_part.dart
D  lib/page/comic_read/view/parts/README.md
D  lib/page/comments/cubit/comments_cubit.dart
D  lib/page/comments/cubit/comments_cubit.freezed.dart
D  lib/page/comments/cubit/cubit.dart
D  lib/page/discover/cubit/discover_cubit.dart
D  lib/page/donwload_task/bloc/dowload_task_bloc.dart
D  lib/page/donwload_task/bloc/dowload_task_bloc.freezed.dart
D  lib/page/donwload_task/bloc/dowload_task_event.dart
D  lib/page/donwload_task/bloc/dowload_task_state.dart
D  lib/page/plugin_function/cubit/plugin_function_cubit.dart
D  lib/page/plugin_home/cubit/plugin_home_cubit.dart
D  lib/page/plugin_settings/cubit/plugin_settings_cubit.dart
D  lib/page/plugin_store/cubit/plugin_store_cubit.dart
D  lib/page/search_aggregate/cubit/search_aggregate_cubit.dart
D  lib/page/search_bookmark/cubit/search_bookmark_cubit.dart
D  lib/page/search_result/bloc/search_bloc.dart
D  lib/page/search_result/bloc/search_bloc.freezed.dart
D  lib/page/search_result/bloc/search_bloc.g.dart
D  lib/page/search_result/bloc/search_event.dart
D  lib/page/search_result/bloc/search_state.dart
D  lib/page/search/cubit/search_cubit.dart
D  lib/page/search/cubit/search_cubit.freezed.dart
D  lib/page/search/cubit/search_cubit.g.dart
D  lib/page/search/cubit/search_states.dart
D  lib/widgets/picture_bloc/bloc/picture_bloc.dart
D  lib/widgets/picture_bloc/bloc/picture_event.dart
D  lib/widgets/picture_bloc/bloc/picture_event.freezed.dart
D  lib/widgets/picture_bloc/bloc/picture_state.dart
D  lib/widgets/picture_bloc/bloc/picture_state.freezed.dart
D  rust/rquickjs_playground/pnpm_demo/cases/runtime_api.ts
D  rust/rquickjs_playground/pnpm_demo/src/index.ts
D  rust/rquickjs_playground/pnpm_demo/types/base64.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/breeze-html.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/bridge.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/crypto.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/fs.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/index.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/native.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/runtime-api.ts
D  rust/rquickjs_playground/pnpm_demo/types/runtime-api.typecheck.ts
D  rust/rquickjs_playground/pnpm_demo/types/runtime.d.ts
D  rust/rquickjs_playground/pnpm_demo/types/type.d.ts
M  AGENTS.md
M  CHANGELOG.md
M  docs/comment_system_design.md
M  docs/folder_operations.md
M  docs/old_page_plugin_redesign.md
M  lib/config/router/router.gr.dart
M  lib/database/database_errors.dart
M  lib/database/repositories/download_task_repository_impl_io.dart
M  lib/database/repositories/download_task_repository.dart
M  lib/database/repositories/unified_comic_repository_impl_io.dart
M  lib/i18n/en_US.i18n.json
M  lib/i18n/strings_en_US.g.dart
M  lib/i18n/strings_zh_CN.g.dart
M  lib/i18n/strings.g.dart
M  lib/i18n/zh_CN.i18n.json
M  lib/main.dart
M  lib/network/http/picture/picture.dart
M  lib/network/http/plugin/qjs_image_runtime.dart
M  lib/network/server/remote_database_repositories.dart
M  lib/network/sync/comic_sync_core.dart
M  lib/network/sync/sync_service.dart
M  lib/object_box/migration/compatible.dart
M  lib/object_box/model.dart
M  lib/object_box/model.g.dart
M  lib/page/app_bootstrap_page.dart
M  lib/page/bookshelf/bookshelf.dart
M  lib/page/bookshelf/service/comic_folder_service.dart
M  lib/page/bookshelf/view/bookshelf_page.dart
M  lib/page/bookshelf/widgets/create_folder_dialog.dart
M  lib/page/bookshelf/widgets/folder_shelf_page.dart
M  lib/page/bookshelf/widgets/folder_target_picker.dart
M  lib/page/bookshelf/widgets/shelf_motion.dart
M  lib/page/bookshelf/widgets/widgets.dart
M  lib/page/comic_edit/comic_edit.dart
M  lib/page/comic_edit/view/comic_edit_page.dart
M  lib/page/comic_follow/view/search_subscription_view.dart
M  lib/page/comic_info/comic_info.dart
M  lib/page/comic_info/models/collect_comic.dart
M  lib/page/comic_info/models/comic_info_action.dart
M  lib/page/comic_info/models/go_to_comic_read.dart
M  lib/page/comic_info/view/comic_info.dart
M  lib/page/comic_info/widgets/chapter_download_picker.dart
M  lib/page/comic_info/widgets/comic_operation.dart
M  lib/page/comic_info/widgets/comic_preview.dart
M  lib/page/comic_info/widgets/cover.dart
M  lib/page/comic_info/widgets/episode_download_controller.dart
M  lib/page/comic_info/widgets/eps.dart
M  lib/page/comic_info/widgets/particulars.dart
M  lib/page/comic_list/comic_list.dart
M  lib/page/comic_list/view/comic_list_page.dart
M  lib/page/comic_list/view/plugin_paged_comic_list_view.dart
M  lib/page/comic_read/ARCHITECTURE.md
M  lib/page/comic_read/comic_read.dart
M  lib/page/comic_read/controller/controller.dart
M  lib/page/comic_read/controller/reader_action_controller.dart
M  lib/page/comic_read/controller/reader_auto_read_controller.dart
M  lib/page/comic_read/controller/reader_history_controller.dart
M  lib/page/comic_read/controller/reader_input_controller.dart
M  lib/page/comic_read/controller/reader_lifecycle_controller.dart
M  lib/page/comic_read/controller/reader_orientation_controller.dart
M  lib/page/comic_read/method/jump_chapter.dart
M  lib/page/comic_read/method/prefetch_image_sizes.dart
M  lib/page/comic_read/view/comic_read.dart
M  lib/page/comic_read/widgets/chrome/app_bar.dart
M  lib/page/comic_read/widgets/chrome/bottom.dart
M  lib/page/comic_read/widgets/controls/slider.dart
M  lib/page/comic_read/widgets/feedback/error.dart
M  lib/page/comic_read/widgets/image/image_display.dart
M  lib/page/comic_read/widgets/image/read_image_widget.dart
M  lib/page/comic_read/widgets/modes/column_mode.dart
M  lib/page/comic_read/widgets/modes/read_mode_slot_builder.dart
M  lib/page/comic_read/widgets/modes/row_mode.dart
M  lib/page/comic_read/widgets/navigation/vertical_pull_navigator.dart
M  lib/page/comic_read/widgets/overlay/page_count.dart
M  lib/page/comic_read/widgets/success/comic_read_success_widget.dart
M  lib/page/comic_read/widgets/widgets.dart
M  lib/page/comments/comments.dart
M  lib/page/comments/view/plugin_comments_scaffold.dart
M  lib/page/discover/discover.dart
M  lib/page/discover/service/discover_router.dart
M  lib/page/discover/view/discover_page.dart
M  lib/page/discover/view/plugin_function_dialog.dart
M  lib/page/donwload_task/download_task.dart
M  lib/page/donwload_task/view/download_task.dart
M  lib/page/more/widgets/settings.dart
M  lib/page/more/widgets/user_avatar.dart
M  lib/page/navigation_bar.dart
M  lib/page/plugin_function/plugin_function.dart
M  lib/page/plugin_function/view/plugin_function_page.dart
M  lib/page/plugin_home/plugin_home.dart
M  lib/page/plugin_home/view/plugin_home_pages.dart
M  lib/page/plugin_home/view/plugin_home_scaffold.dart
M  lib/page/plugin_home/view/plugin_home_tab_body.dart
M  lib/page/plugin_settings/plugin_settings.dart
M  lib/page/plugin_settings/view/plugin_settings_page.dart
M  lib/page/plugin_settings/widgets/plugin_settings_content.dart
M  lib/page/plugin_store/view/plugin_store_page.dart
M  lib/page/search_aggregate/search_aggregate.dart
M  lib/page/search_aggregate/view/search_aggregate_result_page.dart
M  lib/page/search_bookmark/view/search_bookmark_page.dart
M  lib/page/search_result/method/get_plugin_result.dart
M  lib/page/search_result/search_result.dart
M  lib/page/search_result/view/search_bar.dart
M  lib/page/search_result/view/search_result_page.dart
M  lib/page/search/method/on_search.dart
M  lib/page/search/view/search_page.dart
M  lib/page/search/view/search_scheme_renderer.dart
M  lib/page/search/widget/advanced_search_dialog.dart
M  lib/page/search/widget/search_bar.dart
M  lib/page/setting/global/sync_setting_page.dart
M  lib/plugin/local_comic_plugin.dart
M  lib/plugin/plugin_registry_service.dart
M  lib/provider/comic_read_preference_provider.dart
M  lib/provider/comic_read_preference_provider.g.dart
M  lib/provider/plugin_registry_provider.dart
M  lib/service/download/comic_download_task.dart
M  lib/service/download/download_asset_store.dart
M  lib/service/download/download_backend.dart
M  lib/service/download/download_delete_service.dart
M  lib/service/download/download_queue_manager.dart
M  lib/service/download/download_service_manager.dart
M  lib/service/download/download_task_repository.dart
M  lib/service/download/image_download.dart
M  lib/service/lifecycle/foreground_task/foreground_task_service.dart
M  lib/service/reader/reader_history_service.dart
M  lib/service/search_subscription/search_subscription_service.dart
M  lib/util/device/responsive.dart
M  lib/util/event/event.dart
M  lib/widgets/comic_simplify_entry/comic_simplify_entry.dart
M  lib/widgets/comic_simplify_entry/cover.dart
M  lib/widgets/creator_link_card.dart
M  lib/widgets/picture_bloc/picture_bloc.dart
M  lib/widgets/plugin_icon.dart
M  pubspec.lock
M  pubspec.yaml
M  README.en.md
M  README.md
M  rust/breeze-core/src/db/repos/folders.rs
M  rust/breeze-core/src/db/schema_v3.sql
M  rust/breeze-core/src/db/schema.rs
M  rust/breeze-core/src/sync/comic.rs
M  rust/breeze-core/tests/schema.rs
M  rust/breeze-server/src/db/userdata.rs
M  rust/Cargo.lock
M  rust/Cargo.toml
M  rust/rquickjs_playground/Cargo.lock
M  rust/rquickjs_playground/Cargo.toml
M  rust/rquickjs_playground/js/06_url.js
M  rust/rquickjs_playground/pnpm_demo/build-cases.mjs
M  rust/rquickjs_playground/pnpm_demo/cases/bridge.ts
M  rust/rquickjs_playground/pnpm_demo/cases/native.ts
M  rust/rquickjs_playground/pnpm_demo/cases/runtime.ts
M  rust/rquickjs_playground/pnpm_demo/package.json
M  rust/rquickjs_playground/pnpm_demo/pnpm-lock.yaml
M  rust/rquickjs_playground/pnpm_demo/run-cases-node.mjs
M  rust/rquickjs_playground/pnpm_demo/tsconfig.json
M  rust/rquickjs_playground/README.md
M  rust/rquickjs_playground/src/host_runtime.rs
M  rust/rquickjs_playground/src/lib.rs
M  rust/rquickjs_playground/src/tests/mod.rs
M  rust/rquickjs_playground/src/web_runtime.rs
M  rust/rquickjs_playground/src/web_runtime/native_buffer.rs
M  rust/rquickjs_playground/tests/quickjs_security.rs
M  test/bookshelf/bookshelf_search_test.dart
M  test/bookshelf/comic_folder_link_service_test.dart
M  test/bookshelf/folder_shelf_back_test.dart
M  test/bookshelf/folder_shelf_cover_refresh_test.dart
M  test/bookshelf/folder_shelf_cover_ui_test.dart
M  test/bookshelf/folder_shelf_delete_test.dart
M  test/bookshelf/folder_shelf_navigation_test.dart
M  test/bookshelf/folder_shelf_transition_test.dart
M  test/bookshelf/folder_target_picker_test.dart
M  test/bookshelf/local_favorite_folder_test.dart
M  test/bookshelf/shelf_load_isolate_test.dart
M  test/comic_edit/comic_edit_page_test.dart
M  test/comic_info/chapter_download_picker_test.dart
M  test/comic_info/get_comic_info_download_reload_test.dart
M  test/comic_read/chapter_transition_card_test.dart
M  test/comic_read/double_page_slot_mapping_test.dart
M  test/comic_read/image_display_decode_test.dart
M  test/comic_read/page_info_opacity_test.dart
M  test/comic_read/slider_direction_test.dart
M  test/comic_read/slider_overlay_text_style_test.dart
M  test/comments/comment_composer_safe_area_test.dart
M  test/database/database_sqlite_migration_test.dart
M  test/download/download_task_page_test.dart
M  test/local_comic/local_comic_plugin_test.dart
M  test/plugin/discover_search_init_gate_test.dart
M  test/plugin/plugin_home_init_gate_test.dart
M  test/plugin/plugin_list_filter_dropdown_test.dart
M  test/plugin/plugin_runtime_lifecycle_test.dart
M  test/plugin/plugin_store_insets_test.dart
M  test/search/search_input_extern_test.dart
M  test/search/search_query_field_test.dart
M  test/settings/plugin_management_card_test.dart
M  test/settings/search_bookmark_toggle_test.dart
M  test/widgets/comic_card_shadow_test.dart
M  test/widgets/comic_cover_transition_test.dart
M  test/widgets/mobile_avatar_status_test.dart
M  update-tag-version/latest-release.json
```

## 比较接口标识的重命名

- lib/page/bookshelf/bloc/folder_shelf_state.freezed.dart → lib/page/bookshelf/provider/folder_shelf_provider.freezed.dart
- lib/page/comic_edit/cubit/comic_edit_cubit.dart → lib/page/comic_edit/provider/comic_edit_provider.dart
- lib/page/comic_info/bloc/get_comic_info_state.freezed.dart → lib/page/comic_info/provider/comic_info_provider.freezed.dart
- lib/page/comic_info/bloc/comic_preview_state.freezed.dart → lib/page/comic_info/provider/comic_preview_provider.freezed.dart
- lib/page/comic_list/cubit/comic_list_state.freezed.dart → lib/page/comic_list/provider/comic_list_provider.freezed.dart
- lib/page/comic_list/cubit/plugin_paged_comic_list_state.freezed.dart → lib/page/comic_list/provider/plugin_paged_comic_list_provider.freezed.dart
- lib/page/comic_read/cubit/reader_seamless_state.freezed.dart → lib/page/comic_read/provider/reader_seamless_provider.freezed.dart
- lib/page/comments/cubit/comments_cubit.dart → lib/page/comments/provider/comments_provider.dart
- lib/page/comments/cubit/comments_cubit.freezed.dart → lib/page/comments/provider/comments_provider.freezed.dart
- lib/page/plugin_store/cubit/plugin_store_cubit.dart → lib/page/plugin_store/provider/plugin_store_provider.dart
- lib/page/search/cubit/search_cubit.freezed.dart → lib/page/search/provider/search_query_provider.freezed.dart
- lib/page/search_bookmark/cubit/search_bookmark_cubit.dart → lib/page/search_bookmark/provider/search_bookmark_provider.dart
- lib/page/search_result/bloc/search_bloc.dart → lib/page/search_result/provider/search_result_provider.dart
- lib/page/search_result/bloc/search_bloc.freezed.dart → lib/page/search_result/provider/search_result_provider.freezed.dart
