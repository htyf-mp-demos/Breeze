import {useCalm} from '../ui/useCalm';
import React, { useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { FlatList, View, Pressable, ScrollView } from 'react-native';
import type { SearchSubscription as Item } from './searchSubscription';

function elapsed(when: string, en: boolean) {
  const m = Math.floor((Date.now() - Date.parse(when)) / 60000);
  if (m < 1) return en ? 'Checked just now' : '刚刚检测';
  const value =
    m < 60 ? m : m < 1440 ? Math.floor(m / 60) : Math.floor(m / 1440);
  const unit =
    m < 60
      ? en
        ? 'min'
        : '分钟'
      : m < 1440
        ? en
          ? 'h'
          : '小时'
        : en
          ? 'd'
          : '天';
  return en
    ? 'Checked ' + value + ' ' + unit + ' ago'
    : value + ' ' + unit + '前检测';
}
export function SearchSubscriptionList({
  items,
  dark,
  english: en,
  busy,
  cover,
  sourceName,
  onOpen,
  onCheck,
  onDelete,
  onRead,
}: {
  items: Item[];
  dark: boolean;
  english: boolean;
  busy: boolean;
  cover: (item: Item) => React.ReactNode;
  sourceName: (source: string) => string;
  onOpen: (item: Item) => void;
  onCheck: (items: Item[]) => void;
  onDelete: (item: Item) => void;
  onRead: () => void;
}) {
  const c = useCalm(dark);
  const [search, setSearch] = useState(''),
    [unread, setUnread] = useState(false),
    [sort, setSort] = useState(0);
  const sorts = en
    ? ['Recently checked', 'Recently updated', 'Subscribed']
    : ['最近检测', '最近更新', '订阅时间'];
  const q = search.trim().toLowerCase();
  const data = items
    .filter(
      item =>
        (!unread || item.hasUpdate) &&
        (!q ||
          [
            item.keyword,
            item.lastFirstComicTitle,
            item.detectedFirstComicTitle,
            item.source,
            sourceName(item.source),
          ].some(value => value.toLowerCase().includes(q))),
    )
    .sort(
      (a, b) =>
        (sort === 1 ? Number(b.hasUpdate) - Number(a.hasUpdate) : 0) ||
        (sort === 2
          ? b.createdAt.localeCompare(a.createdAt)
          : b.updateTime.localeCompare(a.updateTime)) ||
        b.uniqueKey.localeCompare(a.uniqueKey),
    );
  function action(
    label: string,
    press: () => void,
    disabled = false,
    danger = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={press}
        style={({ pressed }) => ({
          paddingHorizontal: 10,
          minHeight: 40,
          justifyContent: 'center',
          opacity: disabled ? 0.45 : pressed ? 0.65 : 1,
        })}
      >
        <Text
          style={{
            color: danger ? c.danger : c.accent,
            fontSize: 13,
            fontWeight: '600',
          }}
        >
          {label}
        </Text>
      </Pressable>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder={en ? 'Search subscriptions' : '搜索订阅'}
        accessibilityLabel={en ? 'Search subscriptions' : '搜索订阅'}
        placeholderTextColor={c.hint}
        style={{
          color: c.text,
          marginHorizontal: 14,
          marginTop: 10,
          paddingHorizontal: 14,
          minHeight: 44,
          borderRadius: 14,
          backgroundColor: c.surface,
        }}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ paddingHorizontal: 6 }}
      >
        {action(
          unread ? (en ? 'Unread' : '有更新未读') : en ? 'All' : '全部',
          () => setUnread(old => !old),
        )}
        {action(sorts[sort], () => setSort(old => (old + 1) % 3))}
        {action(
          en ? 'Mark all as read' : '全部标为已读',
          onRead,
          busy || !items.length,
        )}
        {action(
          en ? 'Refresh' : '刷新检测',
          () => onCheck(items),
          busy || !items.length,
        )}
      </ScrollView>
      <FlatList
        data={data}
        keyExtractor={item => item.uniqueKey}
        refreshing={busy}
        onRefresh={() => {
          if (!busy && items.length) onCheck(items);
        }}
        contentContainerStyle={{
          paddingHorizontal: 14,
          paddingBottom: 16,
          flexGrow: 1,
        }}
        ListEmptyComponent={
          <View
            style={{
              flex: 1,
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
              gap: 12,
            }}
          >
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '600' }}>
              {q
                ? en
                  ? 'No results'
                  : '暂无搜索结果'
                : unread
                  ? en
                    ? 'No unread updates'
                    : '暂无已更新未读订阅'
                  : en
                    ? 'No search subscriptions'
                    : '暂无搜索订阅'}
            </Text>
            {unread || q ? (
              action(en ? 'Show all' : '显示全部', () => {
                setUnread(false);
                setSearch('');
              })
            ) : (
              <Text style={{ color: c.secondary, textAlign: 'center' }}>
                {en
                  ? 'Open the search result menu and choose “Subscribe to this search”.'
                  : '在搜索结果页打开右下角菜单，选择「订阅此搜索」即可加入'}
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const delta =
            item.detectedFirstChapterCount - item.lastFirstChapterCount;
          const updated =
            item.detectedFirstComicId === item.lastFirstComicId && delta > 0
              ? en
                ? delta + ' new chapters'
                : '新增 ' + delta + ' 话'
              : en
                ? 'Updated'
                : '有更新';
          return (
            <View
              style={{
                backgroundColor: c.surface,
                padding: 12,
                borderRadius: 18,
                marginBottom: 10,
                borderWidth: 1,
                borderColor: c.border,
              }}
            >
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => onOpen(item)}
                onLongPress={() => onDelete(item)}
                style={{ flexDirection: 'row', gap: 12 }}
              >
                {cover(item)}
                <View style={{ flex: 1, gap: 6 }}>
                  <Text
                    numberOfLines={2}
                    style={{ fontWeight: '700', fontSize: 16, color: c.text }}
                  >
                    {item.keyword || item.detectedFirstComicTitle}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ color: c.secondary, fontSize: 13 }}
                  >
                    {sourceName(item.source)}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={{ color: c.text, fontSize: 14 }}
                  >
                    {item.detectedFirstComicTitle} ·{' '}
                    {item.detectedFirstChapterCount}
                    {en ? ' chapters' : ' 话'}
                  </Text>
                  {item.hasUpdate && (
                    <Text style={{ fontWeight: '600', color: c.accent }}>
                      {updated}
                    </Text>
                  )}
                </View>
              </Pressable>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  marginTop: 6,
                }}
              >
                <Text
                  style={{
                    flex: 1,
                    color: item.lastCheckFailed ? c.danger : c.hint,
                    fontSize: 12,
                  }}
                >
                  {item.lastCheckFailed
                    ? en
                      ? 'Check failed'
                      : '检测失败，点击重试'
                    : elapsed(item.updateTime, en)}
                </Text>
                {action(
                  item.lastCheckFailed
                    ? en
                      ? 'Retry'
                      : '重试'
                    : en
                      ? 'Refresh'
                      : '刷新检测',
                  () => onCheck([item]),
                  busy,
                )}
                {action(
                  en ? 'Unsubscribe' : '删除订阅',
                  () => onDelete(item),
                  busy,
                  true,
                )}
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}
