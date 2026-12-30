import {useCalm} from '../ui/useCalm';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SettingIcon as Icon,
  type SettingSymbol as Symbol,
} from './SettingIcon';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import {
  directoryLabel,
  type exportDirectory,
} from '../storage/exportDirectory';
import {
  cacheLimits,
  cacheSizeText,
  limitLabel,
  type CacheManager,
} from '../storage/cacheManager';

import {
  saveReaderBackup,
  pickReaderBackup,
  inspectBackupSource,
} from '../storage/htyfBackup';
import {
  notifyReaderSync,
  notifySourceRestore,
  notifySettingsRestore,
} from '../sync/readerSyncEvents';
type Props = {
  backup?: boolean;
  openBackup?: () => void;
  cache: CacheManager;
  dark: boolean;
  english: boolean;
  focused: boolean;
  header: (title: string) => React.ReactNode;
  directory?: ReturnType<typeof exportDirectory>;
  openCache?: () => void;
};
const row = { flexDirection: 'row' as const, alignItems: 'center' as const };
export function StorageSettingsScreen({
  directory,
  cache,
  dark,
  english,
  focused,
  header,
  openCache,
  backup,
  openBackup,
}: Props) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [confirmation, confirmBackup] = useState<null | {
    version: string;
    title: string;
    description: string;
    confirmText: string;
    cancelText: string;
    onConfirm: () => Promise<void>;
  }>(null);
  const [progress, setProgress] = useState('');
  const updateProgress = (done: number, total: number) => {
    if (!active.current) throw Error('Cancelled');
    if (done === 1 || done === total || done % 10 === 0)
      setProgress(done + ' / ' + total);
  };
  const [includeDownloads, setIncludeDownloads] = useState(true);
  const [includeSources, setIncludeSources] = useState(true);
  const [restoreSettings, setRestoreSettings] = useState(true);
  const [restoreSources, setRestoreSources] = useState(true);
  const [location, setLocation] = useState(() =>
    directoryLabel(directory?.read() || ''),
  );
  async function updateLocation(clear = false) {
    if (!directory || busy) return;
    setBusy(true);
    setNotice('');
    try {
      if (clear) directory.clear();
      else if (!(await directory.choose())) return;
      setLocation(directoryLabel(directory.read()));
      setNotice(t('设置已保存', 'Settings saved'));
    } catch {
      setNotice(t('无法设置导出路径', 'Unable to set export path'));
    } finally {
      setBusy(false);
    }
  }
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState(() => cache.read()),
    [size, setSize] = useState<number | null>(null);
  const [calculating, setCalculating] = useState(true),
    [clearing, setClearing] = useState(false);
  const [dialog, setDialog] = useState<'confirm' | 'limit' | null>(null),
    [notice, setNotice] = useState(''),
    [failed, setFailed] = useState(false);
  const generation = useRef(0),
    working = useRef(false);
  const refresh = useCallback(async () => {
    const id = ++generation.current;
    setCalculating(true);
    try {
      const bytes = await cache.measure();
      if (generation.current === id) setSize(bytes);
    } catch {
      if (generation.current === id) setSize(null);
    } finally {
      if (generation.current === id) setCalculating(false);
    }
  }, [cache]);
  useEffect(() => {
    if (!focused) return;
    StatusBar.setBarStyle(dark ? 'light-content' : 'dark-content');
    setSettings(cache.read());
    if (backup) return;
    void refresh();
    return () => {
      generation.current++;
    };
  }, [focused, cache, dark, refresh, backup]);
  const close = () => setDialog(null);
  const clean = async () => {
    if (working.current) return;
    working.current = true;
    close();
    setClearing(true);
    setNotice('');
    try {
      await cache.clear();
      setFailed(false);
      setNotice(t('缓存已清理', 'Cache cleared'));
    } catch {
      setFailed(true);
      setNotice(t('清理失败', 'Clear failed'));
    } finally {
      working.current = false;
      setClearing(false);
      void refresh();
    }
  };
  const save = (value: Partial<typeof settings>) => {
    try {
      setSettings(cache.save(value));
      setNotice('');
      close();
    } catch {
      setFailed(true);
      setNotice(t('保存失败', 'Save failed'));
      close();
    }
  };
  const section = (name: Symbol, title: string, children: React.ReactNode) => (
    <View style={{ gap: 8 }}>
      <View style={{ ...row, gap: 7, paddingHorizontal: 4 }}>
        <Icon name={name} color={c.secondary} size={17} />
        <Text
          accessibilityRole="header"
          style={{ fontWeight: '600', color: c.secondary, fontSize: 14 }}
        >
          {title}
        </Text>
      </View>
      <View
        style={{
          borderRadius: 18,
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          overflow: 'hidden',
        }}
      >
        {children}
      </View>
    </View>
  );
  const tile = (
    name: Symbol,
    title: string,
    subtitle: string,
    action: React.ReactNode,
    press?: () => void,
  ) => {
    const body = (
      <View
        style={{
          ...row,
          paddingVertical: 13,
          paddingHorizontal: 14,
          minHeight: 68,
          gap: 12,
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 11,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: c.accent + '1C',
          }}
        >
          <Icon name={name} color={c.accent} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontSize: 16, fontWeight: '500', color: c.text }}>
            {title}
          </Text>
          <Text style={{ fontSize: 13, lineHeight: 19, color: c.secondary }}>
            {subtitle}
          </Text>
        </View>
        {action}
      </View>
    );
    return press ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityValue={{ text: subtitle }}
        onPress={press}
        style={({ pressed }) => ({
          backgroundColor: pressed ? c.border : 'transparent',
        })}
      >
        {body}
      </Pressable>
    ) : (
      body
    );
  };
  const title = t('存储', 'Storage'),
    cacheTitle = t('缓存', 'Cache'),
    sizeLimit = t('缓存上限', 'Cache size limit'),
    auto = t('自动清理缓存', 'Auto clean cache');
  const sizeText = calculating
    ? t('计算中...', 'Calculating...')
    : size === null
      ? openCache
        ? cacheTitle
        : t('计算失败', 'Calculate failed')
      : cacheSizeText(size);
  const trigger = {
    ...row,
    justifyContent: 'center' as const,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 5,
  };
  const backupTitle = t('数据导入/导出', 'Data import/export');
  const scope = t(
    '收藏、历史、追更、书架目录、阅读偏好、已读章节、搜索书签和订阅',
    'Favorites, history, follows, shelf folders, reading preferences, read chapters, search bookmarks and subscriptions',
  );
  const active = useRef(focused);
  const disposePreview = useRef<undefined | (() => Promise<void>)>(undefined);
  const releasePreview = () => {
    const fn = disposePreview.current;
    disposePreview.current = undefined;
    if (fn) void fn().catch(() => console.warn('Backup copy cleanup pending'));
  };
  const cancelPreview = () => {
    confirmBackup(null);
    releasePreview();
  };
  const restoreGeneration = useRef(0);
  useEffect(() => {
    active.current = focused;
    if (!focused) confirmBackup(null);
    return () => {
      active.current = false;
      if (!working.current) releasePreview();
      restoreGeneration.current++;
    };
  }, [focused]);
  const runBackup = async (write: boolean) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setProgress('');
    setNotice('');
    setFailed(false);
    try {
      if (write) {
        if (
          await saveReaderBackup(
            includeSources,
            includeDownloads,
            updateProgress,
          )
        )
          setNotice(t('导出成功', 'Export successful'));
        return;
      }
      const preview = await pickReaderBackup(restoreSources, restoreSettings);
      if (!preview) return;
      disposePreview.current = preview.dispose;
      if (!active.current) {
        releasePreview();
        return;
      }
      const generationAtPreview = restoreGeneration.current;
      confirmBackup({
        version: preview.version,
        title: t('确认导入', 'Confirm import'),
        description:
          'Breeze ' +
          preview.version +
          ' · ' +
          new Date(preview.exportedAt).toLocaleString() +
          '\n' +
          t('收藏记录 ', 'Favorite records ') +
          preview.favorites +
          ' · ' +
          t('历史记录 ', 'History records ') +
          preview.histories +
          '\n\n' +
          t(
            '以下数据将被覆盖，无法撤销。',
            'The following data will be replaced permanently. ',
          ) +
          scope +
          (preview.settings
            ? t(
                '，以及外观、语言、阅读、书架、行为、搜索历史、屏蔽词与缓存设置',
                ' plus appearance, language, reading, shelf, behavior, search history, blocked keywords and cache settings',
              )
            : '') +
          t('。\n', '.\n') +
          (preview.downloads
            ? t(
                '将替换本机全部下载文件、目录和记录。备份包含 ' +
                  preview.downloads.count +
                  ' 本漫画、' +
                  preview.downloads.files +
                  ' 个文件。\n',
                'All downloaded files, folders and records will be replaced by ' +
                  preview.downloads.count +
                  ' comics and ' +
                  preview.downloads.files +
                  ' files.\n',
              )
            : t(
                '保留本机下载文件及目录。\n',
                'Downloaded files and folders are kept.\n',
              )) +
          (preview.pendingTasks
            ? t(
                '将停止并清空本机 ' +
                  preview.pendingTasks +
                  ' 个下载任务，不会恢复备份中的任务。\n',
                'This will stop and clear ' +
                  preview.pendingTasks +
                  ' local download tasks. Tasks in the backup will not restart.\n',
              )
            : '') +
          (preview.sources
            ? t(
                '将替换全部图源、排序和配置。备份含 ' +
                  preview.sources.count +
                  ' 个图源，其中 ' +
                  preview.sources.enabled +
                  ' 个已启用。确认后将运行所有脚本以核对身份。启用的图源可能连接调试地址。保留本机同步连接。',
                'All sources, their order and settings will be replaced by ' +
                  preview.sources.count +
                  ' sources. ' +
                  preview.sources.enabled +
                  ' enabled. All scripts will run for identity checks. Enabled sources may contact debug URLs. Sync connections are kept.',
              )
            : t(
                '保留本机图源与同步连接。请仅导入可信文件。',
                'Sources and sync connections are kept. Only import trusted files.',
              )),
        confirmText: preview.sources
          ? t('信任并导入', 'Trust and import')
          : t('覆盖并导入', 'Replace and import'),
        cancelText: t('取消', 'Cancel'),
        onConfirm: async () => {
          const current = () =>
            active.current && generationAtPreview === restoreGeneration.current;
          if (!current() || working.current) return;
          working.current = true;
          setBusy(true);
          try {
            if (preview.sources)
              await preview.verifySources(bundle => {
                if (!current()) throw Error('Import cancelled');
                return inspectBackupSource(bundle);
              });
            if (!current()) return;
            await preview.commit(current, updateProgress);
            if (preview.settings || preview.downloads) notifySettingsRestore();
            else {
              if (preview.sources) notifySourceRestore();
              notifyReaderSync();
            }
            setNotice(t('导入成功', 'Import successful'));
          } catch {
            setFailed(true);
            setNotice(
              t(
                '导入失败。请检查文件完整性、图源和空间。若本机记录或队列有变化，请重新选择备份。',
                'Import failed. Check the archive, sources and free space. Reopen the backup if local data or tasks changed.',
              ),
            );
          } finally {
            releasePreview();
            working.current = false;
            setBusy(false);
          }
        },
      });
    } catch {
      setFailed(true);
      setNotice(
        write
          ? t(
              '导出失败，请检查空间、备份大小和下载文件，待下载结束后重试。',
              'Check storage, size and download files. Try again after downloads finish.',
            )
          : t(
              '文件无效或不支持。请选择兼容的 3.x 备份。请检查下载文件是否完整。',
              'Invalid or unsupported file. Choose a compatible 3.x backup and check for missing files.',
            ),
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  };
  const confirm = t('清理缓存', 'Clear cache'),
    clear = t('清理', 'Clear');
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      {header(
        backup
          ? backupTitle
          : openCache
            ? title
            : t('缓存设置', 'Cache settings'),
      )}
      <ScrollView
        style={{ flex: 1, width: '100%', maxWidth: 768, alignSelf: 'center' }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 24,
          gap: 20,
        }}
      >
        {backup ? (
          <>
            {section(
              'upload',
              t('导出', 'Export'),
              <>
                {tile(
                  'folder',
                  t('包含下载的漫画', 'Include downloaded comics'),
                  t(
                    '包含已下载的章节、封面和下载书架，可能需要较长时间。',
                    'Include offline chapters, covers and download folders. This may take a while.',
                  ),
                  <Switch
                    accessibilityLabel={t(
                      '包含下载的漫画',
                      'Include downloaded comics',
                    )}
                    disabled={busy}
                    value={includeDownloads}
                    onValueChange={setIncludeDownloads}
                  />,
                )}
                {tile(
                  'tune',
                  t('包含图源和配置', 'Include sources and settings'),
                  t(
                    '包含脚本和可能含登录信息的配置。备份未加密，请妥善保管。',
                    'Includes scripts and settings that may contain sign-in data. Keep this unencrypted file private.',
                  ),
                  <Switch
                    accessibilityLabel={t(
                      '包含图源和配置',
                      'Include sources and settings',
                    )}
                    disabled={busy}
                    value={includeSources}
                    onValueChange={setIncludeSources}
                  />,
                )}
                {tile(
                  'upload',
                  t('导出数据', 'Export data'),
                  scope +
                    t(
                      '，以及全局偏好和搜索历史',
                      ' plus global preferences and search history',
                    ),
                  <Icon name="next" color={c.hint} />,
                  busy ? undefined : () => runBackup(true),
                )}
              </>,
            )}
            {section(
              'download',
              t('导入', 'Import'),
              <>
                {tile(
                  'behavior',
                  t('恢复全局设置', 'Restore global settings'),
                  t(
                    '包含阅读、外观、书架、搜索历史等。保留本机同步连接。',
                    'Includes reading, appearance, shelf and search history. Sync connections stay on this device.',
                  ),
                  <Switch
                    accessibilityLabel={t(
                      '恢复全局设置',
                      'Restore global settings',
                    )}
                    disabled={busy}
                    value={restoreSettings}
                    onValueChange={setRestoreSettings}
                  />,
                )}
                {tile(
                  'tune',
                  t('恢复图源和配置', 'Restore sources and settings'),
                  t(
                    '关闭可保留本机图源及登录信息。旧阅读备份不覆盖图源。',
                    'Turn off to keep local sources and sign-ins. Older reader backups always keep them.',
                  ),
                  <Switch
                    accessibilityLabel={t(
                      '恢复图源和配置',
                      'Restore sources and settings',
                    )}
                    disabled={busy}
                    value={restoreSources}
                    onValueChange={setRestoreSources}
                  />,
                )}
                {tile(
                  'download',
                  t('导入数据', 'Import data'),
                  t(
                    '选择本应用备份或兼容的原版 3.x ZIP',
                    'Select a reader ZIP or compatible 3.x backup',
                  ),
                  <Icon name="next" color={c.hint} />,
                  busy ? undefined : () => runBackup(false),
                )}
              </>,
            )}
            <Text style={{ color: c.secondary, lineHeight: 20 }}>
              {t(
                '备份未加密。数据表最大 32 MB，含下载的 ZIP 需小于 2 GB。导出的备份仅适用于本应用。',
                'Unencrypted ZIP. Metadata up to 32 MB, total size under 2 GB. Restore exports in this app only.',
              )}
            </Text>
            {!!notice && (
              <Text
                accessibilityRole={failed ? 'alert' : 'text'}
                style={{ color: failed ? c.danger : c.accent }}
              >
                {notice}
              </Text>
            )}
            {busy && (
              <View style={{ ...row, justifyContent: 'center', gap: 10 }}>
                <ActivityIndicator color={c.accent} />
                <Text
                  accessibilityLiveRegion="polite"
                  style={{ color: c.secondary }}
                >
                  {progress || t('处理中…', 'Processing…')}
                </Text>
              </View>
            )}
          </>
        ) : openCache ? (
          <>
            {section(
              'storage',
              title,
              <>
                {tile(
                  'clean',
                  cacheTitle,
                  sizeText,
                  <View style={{ ...row, gap: 6 }}>
                    {calculating ? (
                      <ActivityIndicator color={c.accent} size="small" />
                    ) : (
                      size !== null && (
                        <Text
                          style={{
                            fontSize: 12,
                            color: c.secondary,
                            backgroundColor: c.bg,
                            borderRadius: 8,
                            padding: 6,
                          }}
                        >
                          {sizeText}
                        </Text>
                      )
                    )}
                    <Icon name="next" color={c.hint} />
                  </View>,
                  openCache,
                )}
                {tile(
                  'transfer',
                  backupTitle,
                  t(
                    '备份或恢复应用数据与下载的漫画',
                    'Backup or restore app data and downloaded comics',
                  ),
                  <Icon name="next" color={c.hint} />,
                  openBackup,
                )}
                {directory &&
                  tile(
                    'folder',
                    t('自定义导出路径', 'Custom export path'),
                    location || t('未设置', 'Not set'),
                    <View style={row}>
                      {!!location && (
                        <Pressable
                          disabled={busy}
                          accessibilityRole="button"
                          accessibilityLabel={t('清除', 'Clear')}
                          onPress={event => {
                            event?.stopPropagation();
                            void updateLocation(true);
                          }}
                          style={{ padding: 10 }}
                        >
                          <Icon name="close" color={c.secondary} />
                        </Pressable>
                      )}
                      <Icon name="next" color={c.hint} />
                    </View>,
                    busy ? undefined : () => void updateLocation(),
                  )}
              </>,
            )}
            {!!notice && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: c.secondary, padding: 12 }}
              >
                {notice}
              </Text>
            )}
          </>
        ) : (
          <>
            {section(
              'storage',
              t('当前缓存', 'Current cache'),
              <>
                {tile(
                  'storage',
                  t('缓存大小', 'Cache size'),
                  sizeText,
                  calculating ? (
                    <ActivityIndicator color={c.accent} />
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('重新计算', 'Recalculate')}
                      disabled={clearing}
                      onPress={refresh}
                      style={trigger}
                    >
                      <Icon name="refresh" color={c.secondary} />
                    </Pressable>
                  ),
                )}
                <View
                  style={{
                    height: 1,
                    backgroundColor: c.border,
                    marginLeft: 62,
                  }}
                />
                {tile(
                  'clean',
                  t('手动清理缓存', 'Manual clear cache'),
                  t(
                    '立即删除所有缓存文件',
                    'Delete all cache files immediately',
                  ),
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={clear}
                    disabled={clearing}
                    onPress={() => setDialog('confirm')}
                    style={{ ...trigger, backgroundColor: c.accent + '1C' }}
                  >
                    {clearing ? (
                      <ActivityIndicator size="small" color={c.accent} />
                    ) : (
                      <Icon name="remove" color={c.accent} size={15} />
                    )}
                    <Text
                      style={{
                        fontWeight: '600',
                        fontSize: 13,
                        color: c.accent,
                      }}
                    >
                      {clear}
                    </Text>
                  </Pressable>,
                )}
              </>,
            )}
            {!!notice && (
              <Text
                accessibilityRole={failed ? 'alert' : 'text'}
                accessibilityLiveRegion="polite"
                style={{
                  color: failed ? c.danger : c.accent,
                  paddingHorizontal: 6,
                }}
              >
                {notice}
              </Text>
            )}
            {section(
              'limit',
              t('缓存限制', 'Cache limit'),
              tile(
                'limit',
                sizeLimit,
                t(
                  '达到上限后将自动清理旧缓存',
                  'Old cache will be automatically cleared when the limit is reached',
                ),
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={sizeLimit}
                  accessibilityValue={{
                    text: limitLabel(settings.cacheSizeLimit),
                  }}
                  onPress={() => setDialog('limit')}
                  style={{ ...trigger, backgroundColor: c.bg }}
                >
                  <Text style={{ fontSize: 14, color: c.text }}>
                    {limitLabel(settings.cacheSizeLimit)}
                  </Text>
                  <Icon name="down" size={14} color={c.secondary} />
                </Pressable>,
              ),
            )}
            {section(
              'auto',
              auto,
              tile(
                'auto',
                auto,
                t(
                  '关闭后将不再自动清理任何缓存',
                  'Automatically clean old cache when exceeding limit',
                ),
                <Switch
                  accessibilityLabel={auto}
                  trackColor={{ true: c.accent, false: c.hint }}
                  value={settings.autoCleanCache}
                  onValueChange={value => save({ autoCleanCache: value })}
                />,
              ),
            )}
          </>
        )}
      </ScrollView>
      {confirmation && focused && (
        <InTreeOverlay onRequestClose={cancelPreview}>
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 22,
              paddingVertical: 16,
            }}
          >
            <Pressable
              accessibilityLabel={confirmation.cancelText}
              onPress={cancelPreview}
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: '#0007',
              }}
            />
            <View
              style={{
                maxHeight: '100%',
                width: '100%',
                maxWidth: 460,
                padding: 20,
                borderRadius: 24,
                backgroundColor: c.surface,
                gap: 14,
              }}
            >
              <View style={{ ...row, gap: 10 }}>
                <Icon name="download" color={c.accent} />
                <Text
                  accessibilityRole="header"
                  style={{
                    color: c.text,
                    fontSize: 19,
                    fontWeight: '600',
                    flexShrink: 1,
                  }}
                >
                  {confirmation.title}
                </Text>
              </View>
              <ScrollView
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ gap: 12 }}
              >
                {confirmation.version.split('+')[0] !== '3.1.5' && (
                  <View
                    style={{
                      backgroundColor: c.bg,
                      borderRadius: 12,
                      padding: 12,
                      gap: 5,
                    }}
                  >
                    <Text
                      accessibilityRole="alert"
                      style={{ color: c.danger, fontWeight: '600' }}
                    >
                      {t('备份版本与当前版本不同', 'Backup version differs')}
                    </Text>
                    <Text style={{ color: c.secondary }}>
                      {t(
                        '当前版本 3.1.5 · 备份版本 ',
                        'Current version 3.1.5 · Backup version ',
                      ) + confirmation.version}
                    </Text>
                  </View>
                )}
                <Text
                  style={{ fontSize: 14, lineHeight: 22, color: c.secondary }}
                >
                  {confirmation.description}
                </Text>
              </ScrollView>
              <View
                style={{
                  ...row,
                  justifyContent: 'flex-end',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={confirmation.cancelText}
                  onPress={cancelPreview}
                  style={{ padding: 12 }}
                >
                  <Text style={{ color: c.secondary, fontSize: 15 }}>
                    {confirmation.cancelText}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={confirmation.confirmText}
                  onPress={() => {
                    confirmBackup(null);
                    void confirmation.onConfirm();
                  }}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 12,
                    backgroundColor: c.accent,
                    borderRadius: 14,
                  }}
                >
                  <Text
                    style={{
                      color: dark ? c.bg : '#fff',
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {confirmation.confirmText}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </InTreeOverlay>
      )}
      {dialog && (
        <InTreeOverlay onRequestClose={close}>
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: 22,
              backgroundColor: '#0006',
            }}
          >
            <Pressable
              style={{ position: 'absolute', inset: 0 }}
              accessibilityLabel={t('关闭', 'Close')}
              onPress={close}
            />
            <View
              style={{
                maxHeight: '90%',
                width: '100%',
                maxWidth: 420,
                padding: 20,
                borderRadius: 20,
                gap: 14,
                backgroundColor: c.surface,
              }}
            >
              <View style={{ ...row, gap: 10 }}>
                <Icon
                  name={dialog === 'limit' ? 'limit' : 'remove'}
                  color={dialog === 'limit' ? c.accent : c.danger}
                />
                <Text
                  style={{ fontSize: 18, fontWeight: '600', color: c.text }}
                >
                  {dialog === 'limit' ? sizeLimit : confirm}
                </Text>
              </View>
              <ScrollView style={{ flexShrink: 1 }}>
                {dialog === 'limit' ? (
                  cacheLimits.map(bytes => {
                    const selected = bytes === settings.cacheSizeLimit;
                    return (
                      <Pressable
                        key={bytes}
                        accessibilityRole="radio"
                        accessibilityLabel={limitLabel(bytes)}
                        accessibilityState={{ checked: selected }}
                        onPress={() => save({ cacheSizeLimit: bytes })}
                        style={{
                          ...row,
                          paddingHorizontal: 12,
                          minHeight: 44,
                          borderRadius: 12,
                          backgroundColor: selected
                            ? c.accent + '1C'
                            : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            flex: 1,
                            fontSize: 15,
                            color: selected ? c.accent : c.text,
                          }}
                        >
                          {limitLabel(bytes)}
                        </Text>
                        {selected && <Icon name="check" color={c.accent} />}
                      </Pressable>
                    );
                  })
                ) : (
                  <Text
                    style={{ fontSize: 15, lineHeight: 22, color: c.secondary }}
                  >
                    {t(
                      '确定要清理所有缓存文件吗？此操作不可撤销。',
                      'Are you sure you want to clear all cache files? This action cannot be undone.',
                    )}
                  </Text>
                )}
              </ScrollView>
              <View style={{ ...row, justifyContent: 'flex-end', gap: 10 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('取消', 'Cancel')}
                  onPress={close}
                  style={trigger}
                >
                  <Text style={{ color: c.secondary }}>
                    {t('取消', 'Cancel')}
                  </Text>
                </Pressable>
                {dialog === 'confirm' && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t('确定', 'OK')}
                    onPress={clean}
                    style={{
                      ...trigger,
                      paddingHorizontal: 16,
                      backgroundColor: c.danger,
                    }}
                  >
                    <Text style={{ color: 'white', fontWeight: '600' }}>
                      {t('确定', 'OK')}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          </View>
        </InTreeOverlay>
      )}
    </SafeAreaView>
  );
}
