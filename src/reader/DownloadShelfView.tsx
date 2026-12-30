import { useCalm } from '../ui/useCalm';
import { ShelfEmpty } from './ShelfEmpty';
import { useShelfDrag } from './shelfDrag';
import { FolderCovers, FolderTargets, folderContents } from './FolderChoices';
import type { FolderDisplay } from './shelfDisplay';
import { ShelfMotion } from './ShelfMotion';
import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { FlatList, Pressable, View } from 'react-native';
import type { OfflineComic } from './offlineLibrary';
import type { FolderShelfStore } from './folderShelfStore';
import type { FavoriteShelfSort } from './favoriteShelfQuery';
import { queryDownloadShelf } from './downloadShelfQuery';
import { FavoriteFolderCard } from './FavoriteFolderCard';
import { useConfirmDialog } from '../ui/InTreeOverlay';
import type { DownloadDeleteSelection } from './downloadShelfDeletePlan';
import { DownloadShelfFilterDialog } from './DownloadShelfFilterDialog';
import { ShelfFolderMenu } from './ShelfFolderMenu';
import {
  copyDownloadBatchToTargets,
  moveDownloadBatchToTargets,
  type DownloadBatchSelection,
} from './downloadShelfBatch';

type Path = { id: string; name: string };
export type DownloadShelfQueryState = {
  keyword: string;
  sort: FavoriteShelfSort;
  sources: string[];
};
export const initialDownloadShelfQuery = (
  sources: readonly string[] = [],
): DownloadShelfQueryState => ({
  keyword: '',
  sort: 'dd',
  sources: [...sources],
});
/** 下载文件只由离线库管理；此处的移动操作只更改目录链接。 */
export function DownloadShelfView({
  displayMode = 'tree',
  renderFolderCover,
  leftHand,
  instant,
  onRefresh,
  backAction,
  store,
  items,
  path,
  onPath,
  onOpen,
  onError,
  renderComic,
  header,
  lastRead,
  columns,
  cardWidth,
  detailLayout,
  sourceOptions = [],
  queryState,
  onQueryState,
  onDelete,
  onExport,
  onExternalImport,
  onImport,
  headerControls = false,
  onBusyChange,
  english = false,
  dark = false,
}: {
  leftHand?: boolean;
  instant?: boolean;
  onRefresh?: () => void;
  backAction?: React.MutableRefObject<(() => void) | null>;
  displayMode?: FolderDisplay;
  renderFolderCover?: (
    item: OfflineComic,
    width: number,
    height: number,
  ) => React.ReactNode;
  english?: boolean;
  dark?: boolean;
  store: FolderShelfStore;
  items: OfflineComic[];
  path: Path[];
  onPath: (path: Path[]) => void;
  onOpen: (item: OfflineComic) => void;
  onError: (error: string) => void;
  renderComic: (
    item: OfflineComic,
    onPress: () => void,
    onLongPress: () => void,
    width: number,
    selected: boolean,
  ) => React.ReactNode;
  header?: React.ReactNode;
  lastRead: (item: OfflineComic) => string | undefined;
  columns: number;
  cardWidth: number;
  detailLayout: boolean;
  sourceOptions?: readonly { id: string; name: string }[];
  queryState?: DownloadShelfQueryState;
  onQueryState?: (value: DownloadShelfQueryState) => void;
  headerControls?: boolean;
  onBusyChange?: (busy: boolean) => void;
  onDelete?: (selection: DownloadDeleteSelection) => Promise<void>;
  onExport?: (
    items: OfflineComic[],
  ) => Promise<{ saved: number; failed: number; cancelled: boolean }>;
  onExternalImport?: () => void;
  onImport?: () => void;
}) {
  const [exporting, setExporting] = useState(false),
    [exportResult, setExportResult] = useState('');
  const exportLock = useRef(false);
  const theme=useCalm(dark);
  const confirmDialog = useConfirmDialog();
  const [name, setName] = useState(''),
    [localQuery, setLocalQuery] = useState<DownloadShelfQueryState>(
      initialDownloadShelfQuery,
    ),
    [revision, setRevision] = useState(0),
    [showFilter, setShowFilter] = useState(false),
    [deleting, setDeleting] = useState(false);
  const query = queryState ?? localQuery,
    { keyword, sort, sources } = query;
  const changeQuery = (next: DownloadShelfQueryState) => {
    if (onQueryState) onQueryState(next);
    else setLocalQuery(next);
  };
  const [actions, setActions] = useState<string | null>(null),
    [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
      null,
    ),
    [moving, setMoving] = useState<
      | { kind: 'folder'; id: string; name: string; mode: 'copy' | 'move' }
      | {
          kind: 'comic';
          item: OfflineComic;
          from: string | null;
          mode: 'copy' | 'move';
        }
      | null
    >(null);
  const [multi, setMulti] = useState(false),
    [folderIds, setFolderIds] = useState<Set<string>>(new Set()),
    [comicIds, setComicIds] = useState<Set<string>>(new Set()),
    [batch, setBatch] = useState<{
      selection: DownloadBatchSelection;
      mode: 'copy' | 'move';
    } | null>(null),
    [targets, setTargets] = useState<Set<string | null>>(new Set());
  useEffect(() => {
    onBusyChange?.(multi || !!batch || !!moving || deleting);
    return () => onBusyChange?.(false);
  }, [multi, batch, moving, deleting, onBusyChange]);
  const parent = path.at(-1)?.id ?? null;
  const previousParent = useRef(parent);
  useEffect(() => {
    if (previousParent.current !== parent) {
      previousParent.current = parent;
      setActions(null);
      if (multi && !batch) {
        setMulti(false);
        setFolderIds(new Set());
        setComicIds(new Set());
      }
    }
  }, [parent, multi, batch]);
  const [coverId, setCoverId] = useState<string | null>(null);
  const flat = displayMode === 'flat';
  let failure = '';
  let contents: ReturnType<typeof folderContents<OfflineComic>> = new Map();
  let folders: ReturnType<FolderShelfStore['children']> = [],
    visible: OfflineComic[] = [];
  try {
    const links = store.allLinks('download');
    contents = folderContents(items, links);
    folders =
      keyword.trim() || displayMode !== 'tree'
        ? []
        : store.children('download', parent, sort === 'da');
    visible = queryDownloadShelf(
      items,
      links,
      parent,
      keyword,
      sort,
      lastRead,
      sources,
      displayMode,
    );
  } catch (error) {
    failure =
      '书架读取失败：' +
      (error instanceof Error ? error.message : String(error));
  }
  const cover = (id: string, width: number, height = width / 0.75) => {
    const group = contents.get(id);
    if (!group?.size || !renderFolderCover) return null;
    const selected =
      group.get(store.folderCover('download', id) ?? '') ??
      group.values().next().value;
    return selected ? renderFolderCover(selected, width, height) : null;
  };
  const entries = [
    ...folders.map(folder => ({ kind: 'folder' as const, folder })),
    ...visible.map(item => ({ kind: 'comic' as const, item })),
  ];
  const perform = (action: () => void) => {
    try {
      action();
      setRevision(value => value + 1);
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    }
  };
  const identity = (item: OfflineComic) =>
    `${item.source.trim()}:${item.comicId}`;
  const toggle = (
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
  ) =>
    setter(old => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const finish = () => {
    setMulti(false);
    setFolderIds(new Set());
    setComicIds(new Set());
    setBatch(null);
    setTargets(new Set());
  };
  const selection = (): DownloadBatchSelection => ({
    folderIds: [...folderIds],
    comics: visible
      .filter(item => comicIds.has(identity(item)))
      .map(item => ({ source: item.source, comicId: item.comicId })),
    from: parent,
  });
  async function exportSelection() {
    if (!onExport || exportLock.current) return;
    exportLock.current = true;
    setExportResult('');
    setExporting(true);
    try {
      const ids = new Set(folderIds);
      const selected = new Map(
        visible
          .filter(item => comicIds.has(identity(item)))
          .map(item => [identity(item), item]),
      );
      for (const id of ids) {
        for (const folder of store.children('download', id, false))
          ids.add(folder.syncId);
        for (const item of contents.get(id)?.values() ?? [])
          selected.set(identity(item), item);
      }
      if (!selected.size) {
        setExportResult(
          english ? 'Select downloaded comics' : '请选择已下载的漫画',
        );
        return;
      }
      const { saved, failed, cancelled } = await onExport([
        ...selected.values(),
      ]);
      setExportResult(
        english
          ? 'Exported ' +
              saved +
              ', failed ' +
              failed +
              (cancelled ? ' (cancelled)' : '')
          : '已导出 ' +
              saved +
              ' 本，失败 ' +
              failed +
              ' 本' +
              (cancelled ? '（已取消）' : ''),
      );
      if (!cancelled && !failed) finish();
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      exportLock.current = false;
      setExporting(false);
    }
  }
  const confirmDelete = (
    current: DownloadDeleteSelection,
    description: string,
  ) => {
    if (!onDelete || deleting) return;
    void confirmDialog({
      title: '确认删除',
      description: flat
        ? '确定删除选中漫画在所有文件夹的下载记录和文件吗？'
        : description,
      confirmText: '删除',
      cancelText: '取消',
      onConfirm: () => {
        setDeleting(true);
        void onDelete(flat ? { ...current, allLocations: true } : current)
          .catch(error =>
            onError(error instanceof Error ? error.message : String(error)),
          )
          .finally(() => {
            finish();
            setActions(null);
            setDeleting(false);
            setRevision(value => value + 1);
          });
      },
    });
  };
  const dissolve = (ids: string[]) => {
    void confirmDialog({
      title: '解散文件夹',
      description: '确认解散文件夹？',
      confirmText: '确定',
      cancelText: '取消',
      onConfirm: () =>
        perform(() => {
          store.dissolveFolders('download', parent, ids);
          setActions(null);
          finish();
        }),
    });
  };
  const transfer = (targets: (string | null)[]) => {
    if (!batch) return;
    perform(() => {
      const { selection, mode } = batch;
      if (flat) store.transferFlat('download', selection.comics, targets, mode);
      else if (mode === 'copy')
        copyDownloadBatchToTargets(store, selection, targets);
      else moveDownloadBatchToTargets(store, selection, targets);
      finish();
    });
  };
  const stage = (
    mode: 'copy' | 'move',
    folderIds: string[],
    comics: OfflineComic[],
  ) => {
    setActions(null);
    setBatch({ selection: { folderIds, comics, from: parent }, mode });
  };
  const revealTargets = headerControls || flat;
  const button = (label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        padding: 10,
        backgroundColor: theme.accent,
        borderRadius: 5,
        margin: 3,
      }}
    >
      <Text style={{ color: theme.accentFg }}>{label}</Text>
    </Pressable>
  );
  const drag = useShelfDrag<(typeof entries)[number]>(
    multi && !batch,
    entries.map(e =>
      e.kind === 'folder' ? 'f' + e.folder.syncId : 'c' + identity(e.item),
    ),
    new Set([
      ...[...folderIds].map(id => 'f' + id),
      ...[...comicIds].map(id => 'c' + id),
    ]),
    ids => {
      setFolderIds(
        new Set(
          [...ids].filter(id => id.startsWith('f')).map(id => id.slice(1)),
        ),
      );
      setComicIds(
        new Set(
          [...ids].filter(id => id.startsWith('c')).map(id => id.slice(1)),
        ),
      );
    },
  );
  // 返回键先取消本页操作，再由上层处理目录回退。弹层由 InTreeOverlay 拦截。
  React.useLayoutEffect(() => {
    if (!backAction) return;
    backAction.current = multi
      ? finish
      : renaming
        ? () => setRenaming(null)
        : actions
          ? () => setActions(null)
          : null;
    return () => {
      backAction.current = null;
    };
  });
  if (failure)
    return <Text style={{ color: theme.text }}>{failure}</Text>;
  const list = (
    <FlatList
      ref={drag.list}
      scrollEventThrottle={16}
      onScroll={e => drag.scroll(e.nativeEvent.contentOffset.y)}
      key={`${detailLayout}-${columns}`}
      numColumns={columns}
      columnWrapperStyle={
        columns > 1 ? { gap: detailLayout ? 10 : 15 } : undefined
      }
      contentContainerStyle={{
        paddingHorizontal: 10,
        paddingTop: 10,
        paddingBottom: entries.length ? 88 : 10,
        flexGrow: 1,
      }}
      refreshing={false}
      onRefresh={multi ? undefined : onRefresh}
      extraData={revision}
      data={entries}
      keyExtractor={entry =>
        entry.kind === 'folder'
          ? `folder:${entry.folder.syncId}`
          : JSON.stringify([entry.item.source, entry.item.comicId])
      }
      ListHeaderComponent={header ? <View>{header}</View> : undefined}
      ListEmptyComponent={<ShelfEmpty dark={dark} onRefresh={onRefresh} />}
      renderItem={({ item: entry, index }) => {
        if (entry.kind === 'folder') {
          const folder = entry.folder,
            key = `folder:${folder.syncId}`;
          return (
            <View
              collapsable={false}
              ref={multi ? drag.card(index) : undefined}
              style={{ width: cardWidth, marginBottom: detailLayout ? 8 : 15 }}
            >
              {renaming?.id === folder.syncId ? (
                <View>
                  <TextInput
                    accessibilityLabel="重命名下载文件夹"
                    value={renaming.name}
                    onChangeText={value =>
                      setRenaming({ id: folder.syncId, name: value })
                    }
                    style={{
                      borderWidth: 1,
                      borderColor: '#aaa',
                      padding: 8,
                      color: theme.text,
                    }}
                  />
                  {button('保存', () =>
                    perform(() => {
                      if (!renaming.name.trim())
                        throw new Error('文件夹名称不能为空');
                      store.rename('download', folder.syncId, renaming.name);
                      setRenaming(null);
                    }),
                  )}
                  {button('取消', () => setRenaming(null))}
                </View>
              ) : (
                <FavoriteFolderCard
                  count={contents.get(folder.syncId)?.size ?? 0}
                  cover={cover(
                    folder.syncId,
                    detailLayout ? 42 : cardWidth,
                    detailLayout
                      ? 56
                      : Math.max(
                          1,
                          cardWidth / 0.75 - (cardWidth < 80 ? 47 : 58),
                        ),
                  )}
                  dark={dark}
                  name={folder.name}
                  width={cardWidth}
                  detailed={detailLayout}
                  selectionMode={multi && !batch}
                  selected={folderIds.has(folder.syncId)}
                  onPress={() => {
                    if (multi && !batch) toggle(setFolderIds, folder.syncId);
                    else
                      onPath([
                        ...path,
                        { id: folder.syncId, name: folder.name },
                      ]);
                  }}
                  onLongPress={() => {
                    if (multi && !batch) toggle(setFolderIds, folder.syncId);
                    else if (!batch)
                      setActions(value => (value === key ? null : key));
                  }}
                />
              )}{' '}
              {!multi && actions === key && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {button('更换封面', () => {
                    setActions(null);
                    setCoverId(folder.syncId);
                  })}
                  {button('解散文件夹', () => dissolve([folder.syncId]))}
                  {button('重命名', () => {
                    setActions(null);
                    setRenaming({ id: folder.syncId, name: folder.name });
                  })}
                  {button('移动文件夹', () => {
                    setActions(null);
                    revealTargets
                      ? stage('move', [folder.syncId], [])
                      : setMoving({
                          kind: 'folder',
                          id: folder.syncId,
                          name: folder.name,
                          mode: 'move',
                        });
                  })}
                  {button('复制文件夹', () => {
                    setActions(null);
                    revealTargets
                      ? stage('copy', [folder.syncId], [])
                      : setMoving({
                          kind: 'folder',
                          id: folder.syncId,
                          name: folder.name,
                          mode: 'copy',
                        });
                  })}
                  {onDelete &&
                    button('删除文件夹', () =>
                      confirmDelete(
                        {
                          from: parent,
                          folderIds: [folder.syncId],
                          comics: [],
                        },
                        '确定要删除该文件夹吗？文件夹内的内容会被递归删除。',
                      ),
                    )}
                </View>
              )}
            </View>
          );
        }
        const item = entry.item,
          key = `comic:${item.source}:${item.comicId}`;
        return (
          <View
            collapsable={false}
            ref={multi ? drag.card(index) : undefined}
            style={{ width: cardWidth, marginBottom: detailLayout ? 8 : 15 }}
          >
            {renderComic(
              item,
              () => {
                if (batch || moving) return;
                if (multi) toggle(setComicIds, identity(item));
                else onOpen(item);
              },
              () => {
                if (multi && !batch) toggle(setComicIds, identity(item));
                else if (!moving && !batch && !keyword.trim())
                  setActions(value => (value === key ? null : key));
              },
              cardWidth,
              multi && !batch && comicIds.has(identity(item)),
            )}
            {!multi && actions === key && (
              <View>
                {button('移动', () => {
                  setActions(null);
                  setMoving({
                    kind: 'comic',
                    item,
                    from: parent,
                    mode: 'move',
                  });
                })}
                {button('复制', () => {
                  setActions(null);
                  setMoving({
                    kind: 'comic',
                    item,
                    from: parent,
                    mode: 'copy',
                  });
                })}
                {onDelete &&
                  button('移除', () =>
                    confirmDelete(
                      {
                        from: parent,
                        folderIds: [],
                        comics: [
                          { source: item.source, comicId: item.comicId },
                        ],
                      },
                      `确定将《${item.title || item.comicId}》从当前文件夹移除吗？`,
                    ),
                  )}
              </View>
            )}
          </View>
        );
      }}
    />
  );
  return (
    <View style={{ flex: 1 }}>
      <View
        pointerEvents={deleting || exporting ? 'none' : 'auto'}
        style={{ flex: 1 }}
      >
        {!headerControls && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
              accessibilityLabel="搜索下载"
              editable={!multi && !batch}
              value={keyword}
              onChangeText={keyword => changeQuery({ ...query, keyword })}
              placeholder="搜索全部下载"
              style={{
                borderWidth: 1,
                borderColor: '#aaa',
                borderRadius: 5,
                flex: 1,
                padding: 8,
                color: theme.text,
              }}
            />
            {!multi &&
              !batch &&
              button('筛选', () => {
                if (!sourceOptions.length) {
                  onError('暂无可筛选的插件来源');
                  return;
                }
                setShowFilter(true);
              })}
          </View>
        )}
        {!!path.length && displayMode === 'tree' && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="返回上一级"
              disabled={multi}
              onPress={() => onPath(path.slice(0, -1))}
              style={{
                minWidth: 44,
                minHeight: 44,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text style={{ fontSize: 24, color: theme.accent }}>‹</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="根目录"
              disabled={multi}
              style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}
              onPress={() => onPath([])}
            >
              <Text
                numberOfLines={1}
                ellipsizeMode="head"
                style={{ color: theme.text }}
              >
                根目录 / {path.map(p => p.name).join(' / ')}
              </Text>
            </Pressable>
          </View>
        )}
        {!keyword.trim() && !moving && !batch && (!headerControls || multi) && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {button(multi ? '退出多选' : '多选', () => {
              if (multi) finish();
              else {
                setActions(null);
                setMulti(true);
              }
            })}
            {multi && (
              <>
                {folderIds.size > 0 &&
                  !comicIds.size &&
                  button('解散文件夹', () => dissolve([...folderIds]))}
                {button('全选', () => {
                  setFolderIds(new Set(folders.map(folder => folder.syncId)));
                  setComicIds(new Set(visible.map(identity)));
                })}
                {button(`复制已选 ${folderIds.size + comicIds.size}`, () => {
                  if (folderIds.size + comicIds.size)
                    setBatch({ selection: selection(), mode: 'copy' });
                })}
                {button('移动已选', () => {
                  if (folderIds.size + comicIds.size)
                    setBatch({ selection: selection(), mode: 'move' });
                })}
                {onExport &&
                  button(
                    english ? 'Export ZIP' : '导出 ZIP',
                    () => void exportSelection(),
                  )}
                {onDelete &&
                  button('删除已选', () => {
                    if (folderIds.size + comicIds.size)
                      confirmDelete(
                        selection(),
                        '确定要删除选中的文件夹和漫画吗？文件夹会递归删除。',
                      );
                  })}
              </>
            )}
          </View>
        )}
        {batch && !revealTargets && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <Text style={{ flexGrow: 1, color: theme.text }}>
              选择目标文件夹
            </Text>
            {button(targets.has(parent) ? '取消此目标' : '选为目标', () =>
              setTargets(old => {
                const next = new Set(old);
                if (next.has(parent)) next.delete(parent);
                else {
                  if (batch.mode === 'move' && batch.selection.folderIds.length)
                    next.clear();
                  next.add(parent);
                }
                return next;
              }),
            )}
            {button(
              `${batch.mode === 'copy' ? '复制' : '移动'}到 ${targets.size} 处`,
              () => {
                if (!targets.size) return;
                try {
                  if (batch.mode === 'copy')
                    copyDownloadBatchToTargets(store, batch.selection, [
                      ...targets,
                    ]);
                  else
                    moveDownloadBatchToTargets(store, batch.selection, [
                      ...targets,
                    ]);
                } catch (error) {
                  onError(
                    `部分操作可能已完成：${error instanceof Error ? error.message : String(error)}`,
                  );
                } finally {
                  finish();
                  setRevision(value => value + 1);
                }
              },
            )}
            {button('取消', finish)}
          </View>
        )}
        {!headerControls && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TextInput
              accessibilityLabel="下载文件夹名称"
              value={name}
              onChangeText={setName}
              placeholder="文件夹名称"
              style={{
                borderWidth: 1,
                borderColor: '#aaa',
                borderRadius: 5,
                flex: 1,
                padding: 8,
                color: theme.text,
              }}
            />
            {button('新建', () =>
              perform(() => {
                store.create('download', parent, name);
                setName('');
              }),
            )}
          </View>
        )}
        {moving && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ flex: 1, color: theme.text }}>
              {moving.mode === 'copy' ? '复制' : '移动'}
              {moving.kind === 'folder'
                ? `文件夹“${moving.name}”`
                : `《${moving.item.title || moving.item.comicId}》`}
            </Text>
            {button(moving.mode === 'copy' ? '复制到此' : '移动到此', () =>
              perform(() => {
                if (moving.kind === 'folder') {
                  if (moving.mode === 'copy')
                    store.copyFolder('download', moving.id, parent);
                  else store.moveFolder('download', moving.id, parent);
                } else if (moving.mode === 'copy')
                  store.copyDownload(
                    moving.from,
                    parent,
                    `${moving.item.source.trim()}:${moving.item.comicId}`,
                  );
                else
                  store.moveComic(
                    'download',
                    moving.from,
                    parent,
                    `${moving.item.source.trim()}:${moving.item.comicId}`,
                  );
                setMoving(null);
              }),
            )}
            {button('取消', () => setMoving(null))}
          </View>
        )}
        <View
          style={{ flex: 1 }}
          collapsable={false}
          ref={drag.host}
          {...drag.handlers}
        >
          {headerControls ? (
            <ShelfMotion path={path} instant={instant}>
              {list}
            </ShelfMotion>
          ) : (
            list
          )}
        </View>
        {revealTargets && batch && (
          <FolderTargets
            scope="download"
            dark={dark}
            store={store}
            exclude={batch.selection.folderIds}
            mode={batch.mode}
            cover={cover}
            onApply={transfer}
            onCancel={() => setBatch(null)}
            onError={onError}
          />
        )}
        {coverId && (
          <FolderCovers
            items={contents.get(coverId)}
            render={renderFolderCover}
            dark={dark}
            onCancel={() => setCoverId(null)}
            onChoose={id =>
              perform(() => {
                store.setFolderCover('download', coverId, id);
                setCoverId(null);
              })
            }
          />
        )}
        {headerControls &&
          !keyword.trim() &&
          !multi &&
          !moving &&
          !batch &&
          !deleting && (
            <ShelfFolderMenu
              leftHand={leftHand}
              instant={instant}
              order={
                folders.length > 1
                  ? {
                      english,
                      cover,
                      rows: folders.map(folder => ({
                        id: folder.syncId,
                        name: folder.name,
                        custom: folder.sortOrder != null,
                        count: contents.get(folder.syncId)?.size ?? 0,
                      })),
                      apply: ids => {
                        store.reorder('download', parent, ids, sort === 'da');
                        setRevision(old => old + 1);
                      },
                    }
                  : undefined
              }
              dark={dark}
              flat={displayMode !== 'tree'}
              english={english}
              onExternalImport={onExternalImport}
              onImport={onImport}
              onMulti={() => {
                setActions(null);
                setMulti(true);
              }}
              onCreate={value => {
                store.create('download', parent, value);
                setRevision(old => old + 1);
              }}
              onError={onError}
            />
          )}
        {showFilter && (
          <DownloadShelfFilterDialog
            dark={dark}
            sources={sourceOptions}
            initial={{
              sort,
              sources: (() => {
                const available = new Set(
                  sourceOptions.map(source => source.id),
                );
                const selected = sources.filter(source =>
                  available.has(source),
                );
                return selected.length ? selected : [...available];
              })(),
            }}
            onCancel={() => setShowFilter(false)}
            onApply={value => {
              changeQuery({
                ...query,
                sources: value.sources,
                sort: value.sort,
              });
              setShowFilter(false);
            }}
          />
        )}
      </View>
      {(exporting || !!exportResult) && (
        <Pressable onPress={() => setExportResult('')}>
          <Text
            accessibilityLiveRegion="polite"
            style={{ padding: 12, color: theme.text }}
          >
            {exporting ? (english ? 'Exporting…' : '正在导出…') : exportResult}
          </Text>
        </Pressable>
      )}
      {deleting && (
        <Text style={{ padding: 12, color: theme.text }}>
          正在删除下载…
        </Text>
      )}
    </View>
  );
}
