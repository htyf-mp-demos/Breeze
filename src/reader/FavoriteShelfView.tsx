import { useCalm } from '../ui/useCalm';
import { ShelfEmpty } from './ShelfEmpty';
import { useShelfDrag } from './shelfDrag';
import { FolderCovers, FolderTargets, folderContents } from './FolderChoices';
import type { FolderDisplay } from './shelfDisplay';
import { ShelfMotion } from './ShelfMotion';
import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { FlatList, Pressable, View } from 'react-native';
import type { FavoriteComic } from './favoriteStore';
import type { FolderShelfStore } from './folderShelfStore';
import {
  queryFavoriteShelf,
  type FavoriteShelfSort,
} from './favoriteShelfQuery';
import { useConfirmDialog } from '../ui/InTreeOverlay';
import {
  copyFavoriteBatchToTargets,
  deleteFavoriteBatch,
  moveFavoriteBatchToTargets,
  type FavoriteBatchSelection,
} from './favoriteShelfBatch';
import { FavoriteFolderCard } from './FavoriteFolderCard';
import { DownloadShelfFilterDialog } from './DownloadShelfFilterDialog';
import { ShelfFolderMenu } from './ShelfFolderMenu';

type Path = { id: string; name: string };
export type FavoriteShelfQueryState = {
  keyword: string;
  sort: FavoriteShelfSort;
};
export const initialFavoriteShelfQuery = (
  sort: FavoriteShelfSort = 'dd',
): FavoriteShelfQueryState => ({ keyword: '', sort });
export function FavoriteShelfView({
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
  onRemoved,
  renderComic,
  columns,
  cardWidth,
  detailLayout,
  lastRead,
  sourceOptions,
  sourceFilter,
  setSourceFilter,
  headerControls = false,
  onBusyChange,
  initialSort = 'dd',
  onSortChange,
  queryState,
  onQueryState,
  english = false,
  dark = false,
}: {
  leftHand?: boolean;
  instant?: boolean;
  onRefresh?: () => void;
  backAction?: React.MutableRefObject<(() => void) | null>;
  displayMode?: FolderDisplay;
  renderFolderCover?: (
    item: FavoriteComic,
    width: number,
    height: number,
  ) => React.ReactNode;
  english?: boolean;
  dark?: boolean;
  store: FolderShelfStore;
  items: FavoriteComic[];
  path: Path[];
  onPath: (path: Path[]) => void;
  onOpen: (item: FavoriteComic) => void;
  onError: (message: string) => void;
  onRemoved: () => void;
  renderComic: (
    item: FavoriteComic,
    onPress: () => void,
    onLongPress: () => void,
    width: number,
    selected: boolean,
  ) => React.ReactNode;
  columns: number;
  cardWidth: number;
  detailLayout: boolean;
  lastRead: (item: FavoriteComic) => string | undefined;
  queryState?: FavoriteShelfQueryState;
  onQueryState?: (query: FavoriteShelfQueryState) => void;
  initialSort?: FavoriteShelfSort;
  onSortChange?: (sort: FavoriteShelfSort) => void;
  headerControls?: boolean;
  onBusyChange?: (busy: boolean) => void;
  sourceOptions: readonly { id: string; name: string }[];
  sourceFilter: Set<string>;
  setSourceFilter: React.Dispatch<React.SetStateAction<Set<string>>>;
}) {
  const theme=useCalm(dark);
  const confirmDialog = useConfirmDialog();
  const [name, setName] = useState(''),
    [selected, setSelected] = useState<
      | {
          kind: 'comic';
          item: FavoriteComic;
          mode: 'copy' | 'move';
          from: string | null;
        }
      | { kind: 'folder'; id: string; name: string; mode: 'copy' | 'move' }
      | null
    >(null),
    [revision, setRevision] = useState(0),
    [renaming, setRenaming] = useState<{ id: string; name: string } | null>(
      null,
    ),
    [folderActions, setFolderActions] = useState<string | null>(null),
    [localQuery, setLocalQuery] = useState<FavoriteShelfQueryState>(() =>
      initialFavoriteShelfQuery(initialSort),
    ),
    [showFilter, setShowFilter] = useState(false);
  const query = queryState ?? localQuery,
    { keyword, sort } = query;
  const changeQuery = (next: FavoriteShelfQueryState) => {
    if (onQueryState) onQueryState(next);
    else setLocalQuery(next);
  };
  const [comicActions, setComicActions] = useState<string | null>(null);
  const [multi, setMulti] = useState(false),
    [folderIds, setFolderIds] = useState<Set<string>>(new Set()),
    [comicIds, setComicIds] = useState<Set<string>>(new Set()),
    [batch, setBatch] = useState<{
      selection: FavoriteBatchSelection;
      mode: 'copy' | 'move';
    } | null>(null),
    [targets, setTargets] = useState<Set<string | null>>(new Set());
  useEffect(() => {
    onBusyChange?.(multi || !!batch || !!selected);
    return () => onBusyChange?.(false);
  }, [multi, batch, selected, onBusyChange]);
  const parent = path.at(-1)?.id ?? null,
    previousParent = useRef(parent);
  useEffect(() => {
    if (previousParent.current !== parent) {
      previousParent.current = parent;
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
  let contents: ReturnType<typeof folderContents<FavoriteComic>> = new Map();
  let folders: ReturnType<FolderShelfStore['children']> = [],
    visible: FavoriteComic[] = [];
  try {
    const links = store.allLinks('favorite');
    contents = folderContents(items, links);
    folders =
      keyword.trim() || displayMode !== 'tree'
        ? []
        : store.children('favorite', parent, sort === 'da');
    visible = queryFavoriteShelf(
      items,
      links,
      parent,
      keyword,
      sort,
      lastRead,
      [...sourceFilter],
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
      group.get(store.folderCover('favorite', id) ?? '') ??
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
  const idOf = (item: FavoriteComic) => `${item.source.trim()}:${item.comicId}`;
  const toggle = (
    set: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
  ) =>
    set(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const selection = (): FavoriteBatchSelection => ({
    folderIds: [...folderIds],
    comics: visible
      .filter(item => comicIds.has(idOf(item)))
      .map(item => ({ source: item.source, comicId: item.comicId })),
    from: parent,
  });
  const endMulti = () => {
    setMulti(false);
    setFolderIds(new Set());
    setComicIds(new Set());
    setBatch(null);
    setTargets(new Set());
  };
  const executeBatch = (action: () => void) => {
    try {
      action();
    } catch (error) {
      onError(
        `部分操作可能已完成：${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      endMulti();
      onRemoved();
      setRevision(value => value + 1);
    }
  };
  const dissolve = (ids: string[]) => {
    void confirmDialog({
      title: '解散文件夹',
      description: '确认解散文件夹？',
      confirmText: '确定',
      cancelText: '取消',
      onConfirm: () =>
        perform(() => {
          store.dissolveFolders('favorite', parent, ids);
          setFolderActions(null);
          endMulti();
        }),
    });
  };
  const transfer = (targets: (string | null)[]) => {
    if (!batch) return;
    perform(() => {
      const { selection, mode } = batch;
      if (flat) store.transferFlat('favorite', selection.comics, targets, mode);
      else if (mode === 'copy')
        copyFavoriteBatchToTargets(store, selection, targets);
      else moveFavoriteBatchToTargets(store, selection, targets);
      endMulti();
    });
  };
  const stage = (
    mode: 'copy' | 'move',
    folderIds: string[],
    comics: FavoriteComic[],
  ) => {
    setFolderActions(null);
    setComicActions(null);
    setBatch({ selection: { folderIds, comics, from: parent }, mode });
  };
  const revealTargets = headerControls || flat;
  const button = (label: string, press: () => void) => (
    <Pressable
      accessibilityRole="button"
      onPress={press}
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
      e.kind === 'folder' ? 'f' + e.folder.syncId : 'c' + idOf(e.item),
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
      ? endMulti
      : renaming
        ? () => setRenaming(null)
        : folderActions || comicActions
          ? () => {
              setFolderActions(null);
              setComicActions(null);
            }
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
      ListEmptyComponent={<ShelfEmpty dark={dark} onRefresh={onRefresh} />}
      renderItem={({ item: entry, index }) => {
        if (entry.kind === 'folder') {
          const folder = entry.folder,
            chosen = multi && !batch && folderIds.has(folder.syncId);
          return (
            <View
              collapsable={false}
              ref={multi ? drag.card(index) : undefined}
              style={{ width: cardWidth, marginBottom: detailLayout ? 8 : 15 }}
            >
              {renaming?.id === folder.syncId ? (
                <View>
                  <TextInput
                    accessibilityLabel="重命名收藏夹"
                    value={renaming.name}
                    onChangeText={value =>
                      setRenaming({ id: folder.syncId, name: value })
                    }
                    style={{
                      borderWidth: 1,
                      borderColor: '#aaa',
                      borderRadius: 5,
                      padding: 8,
                      color: theme.text,
                    }}
                  />
                  {button('保存', () =>
                    perform(() => {
                      if (!renaming.name.trim())
                        throw new Error('文件夹名称不能为空');
                      store.rename('favorite', folder.syncId, renaming.name);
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
                  selected={chosen}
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
                      setFolderActions(previous =>
                        previous === folder.syncId ? null : folder.syncId,
                      );
                  }}
                />
              )}
              {!multi && folderActions === folder.syncId && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {button('更换封面', () => {
                    setFolderActions(null);
                    setCoverId(folder.syncId);
                  })}
                  {button('解散文件夹', () => dissolve([folder.syncId]))}
                  {button('重命名', () => {
                    setFolderActions(null);
                    setRenaming({ id: folder.syncId, name: folder.name });
                  })}
                  {button('复制夹', () => {
                    setFolderActions(null);
                    revealTargets
                      ? stage('copy', [folder.syncId], [])
                      : setSelected({
                          kind: 'folder',
                          id: folder.syncId,
                          name: folder.name,
                          mode: 'copy',
                        });
                  })}
                  {button('移动夹', () => {
                    setFolderActions(null);
                    revealTargets
                      ? stage('move', [folder.syncId], [])
                      : setSelected({
                          kind: 'folder',
                          id: folder.syncId,
                          name: folder.name,
                          mode: 'move',
                        });
                  })}
                  {button('删除', () => {
                    setFolderActions(null);
                    void confirmDialog({
                      title: '删除收藏夹',
                      description: `删除“${folder.name}”及其中的子文件夹？仅存在于这些文件夹的漫画也会取消收藏。`,
                      confirmText: '删除',
                      cancelText: '取消',
                      onConfirm: () =>
                        perform(() => {
                          store.deleteFavoriteFolder(folder.syncId);
                          onRemoved();
                        }),
                    });
                  })}
                </View>
              )}
            </View>
          );
        }
        const item = entry.item,
          id = idOf(item),
          chosen = multi && !batch && comicIds.has(id);
        return (
          <View
            collapsable={false}
            ref={multi ? drag.card(index) : undefined}
            style={{ width: cardWidth, marginBottom: detailLayout ? 8 : 15 }}
          >
            {renderComic(
              item,
              () => {
                if (batch) return;
                if (multi) toggle(setComicIds, id);
                else onOpen(item);
              },
              () => {
                if (!multi && !batch && !keyword.trim())
                  setComicActions(previous => (previous === id ? null : id));
              },
              cardWidth,
              chosen,
            )}
            {!keyword.trim() && !multi && comicActions === id && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {button('复制', () => {
                  setComicActions(null);
                  revealTargets
                    ? stage('copy', [], [item])
                    : setSelected({
                        kind: 'comic',
                        item,
                        mode: 'copy',
                        from: parent,
                      });
                })}
                {button('移动', () => {
                  setComicActions(null);
                  revealTargets
                    ? stage('move', [], [item])
                    : setSelected({
                        kind: 'comic',
                        item,
                        mode: 'move',
                        from: parent,
                      });
                })}
                {button('移除', () => {
                  setComicActions(null);
                  void confirmDialog({
                    title: '移除收藏',
                    description: flat
                      ? `从所有文件夹删除《${item.title || item.comicId}》的收藏？`
                      : `从当前收藏夹移除《${item.title || item.comicId}》？如果没有其他位置，将取消收藏。`,
                    confirmText: '移除',
                    cancelText: '取消',
                    onConfirm: () =>
                      perform(() => {
                        if (flat)
                          store.removeFavorite(item.source, item.comicId);
                        else
                          store.removeFavoriteLink(
                            parent,
                            item.source,
                            item.comicId,
                          );
                        onRemoved();
                      }),
                  });
                })}
              </View>
            )}
          </View>
        );
      }}
    />
  );
  return (
    <View style={{ flex: 1 }}>
      {!headerControls && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            accessibilityLabel="搜索收藏"
            editable={!multi && !batch}
            value={keyword}
            onChangeText={keyword => changeQuery({ ...query, keyword })}
            placeholder="搜索全部收藏"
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
      {!keyword.trim() && !selected && !batch && (!headerControls || multi) && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {button(multi ? '退出多选' : '多选', () => {
            if (multi) endMulti();
            else setMulti(true);
          })}
          {multi && (
            <>
              {folderIds.size > 0 &&
                !comicIds.size &&
                button('解散文件夹', () => dissolve([...folderIds]))}
              {button('全选', () => {
                setFolderIds(new Set(folders.map(folder => folder.syncId)));
                setComicIds(new Set(visible.map(idOf)));
              })}
              {button(`复制已选 ${folderIds.size + comicIds.size}`, () => {
                if (folderIds.size + comicIds.size)
                  setBatch({ selection: selection(), mode: 'copy' });
              })}
              {button('移动已选', () => {
                if (folderIds.size + comicIds.size)
                  setBatch({ selection: selection(), mode: 'move' });
              })}
              {button('删除已选', () => {
                if (!folderIds.size && !comicIds.size) return;
                const current = selection();
                void confirmDialog({
                  title: '删除已选',
                  description: flat
                    ? '从所有文件夹删除所选收藏？'
                    : '删除所选收藏夹和当前目录中的漫画？最后一处引用会取消收藏。',
                  confirmText: '删除',
                  cancelText: '取消',
                  onConfirm: () =>
                    executeBatch(() => {
                      if (flat)
                        current.comics.forEach(c =>
                          store.removeFavorite(c.source, c.comicId),
                        );
                      else deleteFavoriteBatch(store, current);
                    }),
                });
              })}
            </>
          )}
        </View>
      )}
      {batch && !revealTargets && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Text style={{ flexGrow: 1, color: theme.text }}>
            选择目标收藏夹
          </Text>
          {button(targets.has(parent) ? '取消此目标' : '选为目标', () =>
            setTargets(previous => {
              const next = new Set(previous);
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
              if (targets.size)
                executeBatch(() =>
                  batch.mode === 'copy'
                    ? copyFavoriteBatchToTargets(store, batch.selection, [
                        ...targets,
                      ])
                    : moveFavoriteBatchToTargets(store, batch.selection, [
                        ...targets,
                      ]),
                );
            },
          )}
          {button('取消', endMulti)}
        </View>
      )}
      {!headerControls && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            accessibilityLabel="收藏夹名称"
            value={name}
            onChangeText={setName}
            placeholder="收藏夹名称"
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
              store.create('favorite', parent, name);
              setName('');
            }),
          )}
        </View>
      )}
      {selected && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: theme.text }}>
            {selected.mode === 'copy' ? '复制' : '移动'}
            {selected.kind === 'comic'
              ? `《${selected.item.title || selected.item.comicId}》`
              : `收藏夹“${selected.name}”`}
          </Text>
          {button(selected.mode === 'copy' ? '复制到此' : '移动到此', () =>
            perform(() => {
              if (selected.kind === 'folder') {
                if (selected.mode === 'copy')
                  store.copyFolder('favorite', selected.id, parent);
                else store.moveFolder('favorite', selected.id, parent);
              } else {
                const id = `${selected.item.source.trim()}:${selected.item.comicId}`;
                if (selected.mode === 'copy') store.copyFavorite(parent, id);
                else store.moveComic('favorite', selected.from, parent, id);
              }
              setSelected(null);
            }),
          )}
          {button('取消', () => setSelected(null))}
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
          scope="favorite"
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
              store.setFolderCover('favorite', coverId, id);
              setCoverId(null);
            })
          }
        />
      )}
      {headerControls && !keyword.trim() && !multi && !selected && !batch && (
        <ShelfFolderMenu
          leftHand={leftHand}
          instant={instant}
          flat={displayMode !== 'tree'}
          english={english}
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
                    store.reorder('favorite', parent, ids, sort === 'da');
                    setRevision(old => old + 1);
                  },
                }
              : undefined
          }
          dark={dark}
          onMulti={() => setMulti(true)}
          onCreate={value => {
            store.create('favorite', parent, value);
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
              const selected = sourceOptions
                .filter(source => sourceFilter.has(source.id))
                .map(source => source.id);
              return selected.length
                ? selected
                : sourceOptions.map(source => source.id);
            })(),
          }}
          onCancel={() => setShowFilter(false)}
          onApply={value => {
            changeQuery({ ...query, sort: value.sort });
            onSortChange?.(value.sort);
            setSourceFilter(new Set(value.sources));
            setShowFilter(false);
          }}
        />
      )}
    </View>
  );
}
