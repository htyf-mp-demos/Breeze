import { filterSearchHistory } from './filterSearchHistory';
import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';

/** 搜索历史沿用原版的排序、长按删除和清空交互。 */
export function SearchHistoryView({
  keyword = '',
  history,
  newestFirst,
  onSort,
  onClear,
  onOpen,
  onRemove,
  dark = false,
}: {
  keyword?: string;
  dark?: boolean;
  history: string[];
  newestFirst: boolean;
  onSort: () => void;
  onClear: () => void;
  onOpen: (value: string) => void;
  onRemove: (value: string) => void;
}) {
  const items = React.useMemo(
    () =>
      filterSearchHistory(
        newestFirst ? history : [...history].reverse(),
        keyword,
      ),
    [history, newestFirst, keyword],
  );
  return (
    <View style={{ paddingTop: 12 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 4,
          minHeight: 40,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontSize: 16,
            fontWeight: '700',
            color: dark ? '#e6e0e9' : '#222',
          }}
        >
          搜索历史
        </Text>
        {history.length > 0 && (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={newestFirst ? '切换最早优先' : '切换最新优先'}
              onPress={onSort}
              style={{ padding: 8 }}
            >
              <Text
                style={{ fontSize: 12, color: dark ? '#d0bcff' : '#6750a4' }}
              >
                {newestFirst ? '◷ 降序' : '◷ 升序'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="清空搜索历史"
              onPress={onClear}
              style={{ padding: 8 }}
            >
              <Text style={{ fontSize: 15, color: dark ? '#cac4d0' : '#777' }}>
                清空
              </Text>
            </Pressable>
          </>
        )}
      </View>
      {items.length ? (
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 12,
            paddingVertical: 8,
          }}
        >
          {items.map(value => (
            <Pressable
              key={value}
              accessibilityRole="button"
              onPress={() => onOpen(value)}
              onLongPress={() => onRemove(value)}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderColor: dark ? '#79747e' : '#d4cedc',
                borderWidth: 1,
                borderRadius: 8,
                backgroundColor: dark ? '#2b2930' : '#f8f7fa',
              }}
            >
              <Text style={{ fontSize: 14, color: dark ? '#e6e0e9' : '#222' }}>
                {value}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: 80 }}>
          <Text style={{ fontSize: 38, color: dark ? '#79747e' : '#dedbe3' }}>
            ⌕
          </Text>
          <Text style={{ color: dark ? '#cac4d0' : '#777', marginTop: 8 }}>
            {history.length ? '没有匹配的搜索记录' : '暂无搜索历史'}
          </Text>
        </View>
      )}
    </View>
  );
}
