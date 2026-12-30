import { ShelfEmpty } from './ShelfEmpty';
import React, { useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { FlatList, Pressable, View } from 'react-native';
import { useConfirmDialog } from '../ui/InTreeOverlay';
import type { ReadHistory } from './readHistory';
import { queryHistoryShelf, type HistoryShelfQuery } from './historyShelfQuery';
import { DownloadShelfFilterDialog } from './DownloadShelfFilterDialog';

const idOf = (item: ReadHistory) =>
  JSON.stringify([item.source.trim(), item.comicId]);
type Props = {
  onRefresh?: () => void;
  dark?: boolean;
  items: ReadHistory[];
  query: HistoryShelfQuery;
  onQuery: (query: HistoryShelfQuery) => void;
  sources: readonly { id: string; name: string }[];
  selection: Set<string> | null;
  onSelection: (selection: Set<string> | null) => void;
  onOpen: (item: ReadHistory) => void;
  onRemove: (items: ReadHistory[]) => void;
  onError: (message: string) => void;
  columns: number;
  detailLayout: boolean;
  cardWidth: number;
  headerControls?: boolean;
  renderComic: (
    item: ReadHistory,
    onPress: () => void,
    onLongPress: () => void,
    selected: boolean,
  ) => React.ReactNode;
};
/** 阅读历史没有文件夹，选中项由来源和漫画 ID 共同标识。 */
export function HistoryShelfView({
  onRefresh,
  items,
  query,
  onQuery,
  sources,
  selection,
  onSelection,
  onOpen,
  onRemove,
  onError,
  columns,
  detailLayout,
  cardWidth,
  renderComic,
  headerControls = false,
  dark = false,
}: Props) {
  const confirmDialog = useConfirmDialog();
  const [filter, setFilter] = useState(false),
    [actions, setActions] = useState<string | null>(null);
  const visible = queryHistoryShelf(items, query),
    chosen = selection !== null;
  const toggle = (item: ReadHistory) => {
    const next = new Set(selection ?? []),
      id = idOf(item);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelection(next);
    setActions(null);
  };
  const button = (label: string, onPress: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={{
        padding: 10,
        margin: 3,
        borderRadius: 8,
        backgroundColor: disabled ? '#ddd' : '#e8def8',
      }}
    >
      <Text style={{ color: disabled ? '#777' : '#332c3c' }}>{label}</Text>
    </Pressable>
  );
  const remove = (records: ReadHistory[]) => {
    if (!records.length) return;
    void confirmDialog({
      title: '删除阅读历史',
      description:
        records.length === 1
          ? `确定删除《${records[0].title || records[0].comicId}》的阅读历史吗？`
          : `确定删除选中的 ${records.length} 条阅读历史吗？`,
      confirmText: '删除',
      cancelText: '取消',
      onConfirm: () => {
        try {
          onRemove(records);
          onSelection(null);
          setActions(null);
        } catch (error) {
          onError(
            `部分历史可能已删除：${error instanceof Error ? error.message : String(error)}`,
          );
        }
      },
    });
  };
  return (
    <View style={{ flex: 1 }}>
      {!headerControls && (
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            accessibilityLabel="搜索阅读历史"
            value={query.keyword}
            onChangeText={keyword => onQuery({ ...query, keyword })}
            placeholder="搜索全部历史"
            style={{
              borderWidth: 1,
              borderColor: '#aaa',
              borderRadius: 5,
              flex: 1,
              padding: 8,
              color: dark ? '#e6e0e9' : '#222',
            }}
          />
          {button('筛选', () => setFilter(true))}
        </View>
      )}
      <FlatList
        key={`${detailLayout}-${columns}`}
        numColumns={columns}
        columnWrapperStyle={
          columns > 1 ? { gap: detailLayout ? 10 : 15 } : undefined
        }
        contentContainerStyle={{
          flexGrow: 1,
          padding: 10,
          paddingBottom: visible.length ? 88 : 10,
        }}
        refreshing={false}
        onRefresh={onRefresh}
        data={visible}
        extraData={selection}
        keyExtractor={idOf}
        ListEmptyComponent={<ShelfEmpty dark={dark} onRefresh={onRefresh} />}
        renderItem={({ item }) => {
          const id = idOf(item);
          return (
            <View
              style={{ width: cardWidth, marginBottom: detailLayout ? 8 : 15 }}
            >
              {renderComic(
                item,
                () => (chosen ? toggle(item) : onOpen(item)),
                () =>
                  chosen
                    ? toggle(item)
                    : setActions(previous => (previous === id ? null : id)),
                !!selection?.has(id),
              )}
              {!chosen && actions === id && (
                <View style={{ flexDirection: 'row' }}>
                  {button('多选此漫画', () => toggle(item))}
                  {button('删除此历史', () => remove([item]))}
                </View>
              )}
            </View>
          );
        }}
      />
      {chosen ? (
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            flexWrap: 'wrap',
            padding: 4,
          }}
        >
          {button('取消多选', () => onSelection(null))}
          <Text style={{ color: dark ? '#e6e0e9' : '#222' }}>
            已选择 {selection.size}
          </Text>
          {button('全选', () => onSelection(new Set(visible.map(idOf))))}
          {button(
            '删除已选',
            () => remove(items.filter(item => selection.has(idOf(item)))),
            !selection.size,
          )}
        </View>
      ) : (
        <View style={{ position: 'absolute', right: 16, bottom: 16 }}>
          {button('多选', () => {
            setActions(null);
            onSelection(new Set());
          })}
        </View>
      )}
      {filter && (
        <DownloadShelfFilterDialog
          dark={dark}
          history
          sources={sources}
          initial={{
            sort: query.sort,
            sources: query.sources.length
              ? query.sources
              : sources.map(item => item.id),
          }}
          onCancel={() => setFilter(false)}
          onApply={value => {
            if (value.sort === 'dd' || value.sort === 'da')
              onQuery({ ...query, sort: value.sort, sources: value.sources });
            setFilter(false);
          }}
        />
      )}
    </View>
  );
}
