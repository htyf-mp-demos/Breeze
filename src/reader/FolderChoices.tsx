import { useCalm } from '../ui/useCalm';
import { normalizeSearchText } from '../plugin/filterSearchHistory';
import React, { useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { SelectionSheet } from '../ui/SelectionSheet';
import type { FolderShelfStore } from './folderShelfStore';
import type { SyncFolder, SyncLink } from '../sync/folderLinkMerge';

type Item = { source: string; comicId: string; title: string };
type Id = string | null;
type Scope = 'favorite' | 'download';
/** 直属漫画按链接时间倒序。封面和数量使用相同的数据快照，忽略已删除或无法解析的链接。 */
export function folderContents<T extends Item>(
  items: readonly T[],
  links: readonly SyncLink[],
) {
  const records = new Map(
    items.map(item => [item.source.trim() + ':' + item.comicId, item]),
  );
  const groups = new Map<string, Map<string, T>>();
  for (const link of [...links].sort((a, b) => b.createdAt - a.createdAt)) {
    const id = link.folderSyncId,
      comic = records.get(link.comicUniqueKey);
    if (!id || !comic || link.deletedAt !== null) continue;
    if (!groups.has(id)) groups.set(id, new Map());
    groups.get(id)!.set(link.comicUniqueKey, comic);
  }
  return groups;
}
/** 计算目标路径并排除选中目录及其全部后代，搜索结果显示父路径以区分同名目录。 */
export function targetRows(
  folders: SyncFolder[],
  exclude: readonly string[],
  keyword: string,
) {
  const query = normalizeSearchText(keyword),
    byId = new Map(folders.map(f => [f.syncId, f]));
  return folders.flatMap(folder => {
    const parts: string[] = [];
    for (
      let node: SyncFolder | undefined = folder;
      node;
      node = node.parentSyncId ? byId.get(node.parentSyncId) : undefined
    ) {
      if (exclude.includes(node.syncId) || parts.length >= folders.length)
        return [];
      parts.unshift(node.name);
    }
    const label = parts.join(' / ');
    return normalizeSearchText('/' + parts.join('/')).includes(query)
      ? [{ id: folder.syncId, label }]
      : [];
  });
}
type Props = {
  store: FolderShelfStore;
  scope: Scope;
  dark: boolean;
  onCancel: () => void;
  onError: (message: string) => void;
  cover: (id: string, size: number) => React.ReactNode;
};
/** 移动目录仅能选一个目标，复制和漫画移动允许多选。关闭时丢弃未确认的选择。 */
export function FolderTargets({
  store,
  scope,
  dark,
  onCancel,
  onError,
  exclude,
  mode,
  onApply,
  cover,
}: Props & {
  exclude: readonly string[];
  mode: 'copy' | 'move';
  onApply: (targets: Id[]) => void;
}) {
  const [keyword, setKeyword] = useState(''),
    [selected, setSelected] = useState<Id[]>([]),
    [creating, setCreating] = useState(false),
    [name, setName] = useState('');
  const theme=useCalm(dark),color=theme.text;
  const single = mode === 'move' && exclude.length > 0;
  let rows: { id: Id; label: string }[] = [],
    error = '';
  try {
    rows = targetRows(store.folders(scope), exclude, keyword);
    if (!keyword.trim()) rows.unshift({ id: null, label: '根目录' });
  } catch (e) {
    error = String(e);
  }
  const button = (label: string, press: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={press}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}
    >
      <Text style={{ color: theme.accent, opacity: disabled ? 0.4 : 1 }}>
        {label}
      </Text>
    </Pressable>
  );
  const create = () => {
    try {
      const f = store.create(scope, null, name);
      setCreating(false);
      setKeyword('');
      setName('');
      setSelected(single ? [f.syncId] : [...selected, f.syncId]);
    } catch (e) {
      onError(String(e));
    }
  };
  return (
    <SelectionSheet
      visible
      dark={dark}
      onClose={onCancel}
      closeLabel="关闭目标选择"
      header={
        <Text style={{ fontWeight: '600', fontSize: 18, color }}>
          {single ? '移动到' : '选择目标文件夹（可多选）'}
        </Text>
      }
      footer={
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          {button('取消', onCancel)}
          {button('确定', () => onApply(selected), !selected.length || !!error)}
        </View>
      }
    >
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <BottomSheetTextInput
          accessibilityLabel="搜索文件夹"
          placeholder="搜索文件夹"
          placeholderTextColor="#8996a6"
          value={keyword}
          onChangeText={value => {
            setKeyword(value);
            if (value.trim()) setCreating(false);
          }}
          style={{ flex: 1, color, minHeight: 48 }}
        />
      </View>
      {creating && (
        <View style={{ flexDirection: 'row' }}>
          <BottomSheetTextInput
            accessibilityLabel="文件夹名称"
            placeholder="文件夹名称"
            value={name}
            onChangeText={setName}
            style={{ flex: 1, minHeight: 48, color }}
          />
          {button('新建', create, !name.trim())}
        </View>
      )}
      {!rows.length && (
        <Text style={{ color }}>{error || '没有匹配的文件夹'}</Text>
      )}
      {rows.map(({ id, label }) => {
        const checked = selected.includes(id);
        return (
          <View
            key={JSON.stringify(id)}
            style={{ flexDirection: 'row', alignItems: 'center' }}
          >
            <Pressable
              accessibilityLabel={label}
              accessibilityRole="checkbox"
              accessibilityState={{ checked }}
              onPress={() =>
                setSelected(
                  checked
                    ? selected.filter(x => x !== id)
                    : single
                      ? [id]
                      : [...selected, id],
                )
              }
              style={{
                minHeight: 54,
                flex: 1,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {id && cover(id, 33)}
              <Text style={{ color, flex: 1 }}>{label}</Text>
              <Text style={{ fontSize: 20, color: theme.accent }}>
                {checked ? '✓' : '○'}
              </Text>
            </Pressable>
            {id === null && button('新建文件夹', () => setCreating(!creating))}
          </View>
        );
      })}
    </SelectionSheet>
  );
}
/** 共享封面选择器。自动模式删除本机覆盖，空目录也允许恢复自动。 */
export function FolderCovers<T extends Item>({
  items,
  render,
  onChoose,
  onCancel,
  dark,
}: {
  items?: Map<string, T>;
  render?: (item: T, width: number, height: number) => React.ReactNode;
  onChoose: (key?: string) => void;
  onCancel: () => void;
  dark: boolean;
}) {
  const theme=useCalm(dark),color=theme.text;
  return (
    <SelectionSheet
      visible
      dark={dark}
      onClose={onCancel}
      closeLabel="关闭封面选择"
      header={
        <Text style={{ color, fontSize: 18, fontWeight: '600' }}>更换封面</Text>
      }
      footer={
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={{ padding: 12 }}
        >
          <Text style={{ color }}>取消</Text>
        </Pressable>
      }
    >
      <Pressable
        accessibilityRole="button"
        onPress={() => onChoose()}
        style={{ paddingVertical: 16 }}
      >
        <Text style={{ color: theme.accent }}>自动（使用最新加入的漫画）</Text>
      </Pressable>
      {!items?.size && <Text style={{ color }}>该文件夹里还没有漫画</Text>}
      {items &&
        Array.from(items, ([id, item]) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => onChoose(id)}
            style={{
              flexDirection: 'row',
              gap: 12,
              alignItems: 'center',
              paddingVertical: 5,
            }}
          >
            {render?.(item, 42, 56)}
            <Text style={{ flex: 1, color }}>{item.title || item.comicId}</Text>
          </Pressable>
        ))}
    </SelectionSheet>
  );
}
