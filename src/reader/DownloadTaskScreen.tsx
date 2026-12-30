import {
  downloadGroups,
  type DownloadGroup,
  type TaskSort,
} from './downloadGroups';
import messages from '../ui/infoMessages.json';
import React, { useEffect, useState } from 'react';
import { TextInput, Text } from '../ui/AppText';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useConfirmDialog } from '../ui/InTreeOverlay';
import type { DownloadQueue, DownloadTask } from './downloadQueue';
import { DownloadFailureSheet } from './DownloadFailureSheet';

type Queue = Pick<
  DownloadQueue,
  'list' | 'subscribe' | 'cancel' | 'cancelBatch' | 'retry'
>;
/** 展示真实章节下载队列，不读取或修改已完成的下载记录。 */
export function DownloadTaskScreen({
  queue,
  onBack,
  dark = false,
  focused = true,
  locale = 'zh_CN',
}: {
  locale?: keyof typeof messages;
  queue: Queue;
  onBack: () => void;
  dark?: boolean;
  focused?: boolean;
}) {
  const [tasks, setTasks] = useState(() => queue.list()),
    [failure, setFailure] = useState<string | null>(null),
    confirm = useConfirmDialog();
  const colors = dark
    ? {
        background: '#141218',
        card: '#29272e',
        text: '#e6e0e9',
        secondary: '#cac4d0',
        accent: '#d0bcff',
        border: '#49454f',
      }
    : {
        background: '#faf8fc',
        card: '#f0edf3',
        text: '#1d1b20',
        secondary: '#625b66',
        accent: '#6750a4',
        border: '#d0c8d6',
      };
  useEffect(() => {
    const update = () => setTasks(queue.list());
    const unsubscribe = queue.subscribe(update);
    update();
    return unsubscribe;
  }, [queue]);
  useEffect(() => {
    if (focused) StatusBar.setBarStyle(dark ? 'light-content' : 'dark-content');
  }, [dark, focused]);
  const [query, setQuery] = useState(''),
    [sort, setSort] = useState<TaskSort>('oldest'),
    [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState('');
  const t = messages[locale],
    d = t.download;
  const groups = downloadGroups(tasks, query, sort),
    active = groups.filter(g => g.active),
    pending = groups.filter(g => !g.active);
  const cancellable = tasks.filter(item => item.state !== 'cancelling');
  useEffect(() => {
    if (notice) {
      const timer = setTimeout(() => setNotice(''), 2400);
      return () => clearTimeout(timer);
    }
  }, [notice]);
  function cancelBatch(group?: DownloadGroup) {
    const items = group
      ? group.items.filter(item => item.state !== 'cancelling')
      : cancellable;
    if (!items.length) return;
    confirm({
      title: group ? d.cancelGroup : d.cancelAll,
      description: (group ? d.cancelGroupConfirm : d.cancelAllConfirm)
        .replace('$count', String(items.length))
        .replace('$comicName', () => group?.title ?? ''),
      confirmText: t.ok,
      cancelText: t.cancel,
      onConfirm: () => {
        if (queue.cancelBatch(items) > 0) setNotice(d.tasksCancelled);
      },
    });
  }
  const title = (item: DownloadTask) =>
    `${item.title}${item.chapter.name.trim() ? ` ${item.chapter.name.trim()}` : ''}`;
  const card = (item: DownloadTask) => {
    const name = title(item),
      progress =
        item.total > 0
          ? Math.max(0, Math.min(1, item.done / item.total))
          : null,
      busy = item.state === 'downloading',
      cancelling = item.state === 'cancelling';
    const cancel = () => {
      if (busy)
        confirm({
          title: d.cancelTask,
          description: d.cancelTaskConfirm.replace('$comicName', () => name),
          confirmText: t.ok,
          cancelText: t.cancel,
          onConfirm: () => {
            queue.cancel(item);
          },
        });
      else queue.cancel(item);
    };
    return (
      <View
        key={JSON.stringify([item.source, item.comicId, item.chapter.id])}
        style={{
          marginHorizontal: 8,
          marginVertical: 4,
          padding: 14,
          borderRadius: 12,
          backgroundColor: colors.card,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: busy ? '#4a76ba' : '#c88531',
          }}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Svg width={22} height={22} viewBox="0 0 24 24">
              <Path
                fill="#fff"
                d="M6 2v6c0 2.2 1.2 3.5 3 4-1.8.5-3 1.8-3 4v6h12v-6c0-2.2-1.2-3.5-3-4 1.8-.5 3-1.8 3-4V2zm2 2h8v4c0 1.7-1.3 3-4 3S8 9.7 8 8zm0 12c0-1.7 1.3-3 4-3s4 1.3 4 3v4H8z"
              />
            </Svg>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={2} style={{ fontSize: 16, color: colors.text }}>
            {name}
          </Text>
          {item.state === 'failed' && item.error.trim() ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${d.viewError} ${name}`}
              onPress={() => setFailure(item.error)}
            >
              <Text
                numberOfLines={3}
                style={{ fontSize: 12, color: '#cf6679', marginTop: 4 }}
              >
                {item.error}
              </Text>
            </Pressable>
          ) : (
            <Text
              style={{ fontSize: 12, color: colors.secondary, marginTop: 4 }}
            >
              {item.state === 'failed'
                ? d.failed
                : cancelling
                  ? d.cancelling
                  : busy
                    ? item.total > 0
                      ? `${item.done} / ${item.total}`
                      : d.downloading
                    : d.waiting}
            </Text>
          )}
          {busy && progress !== null && (
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{
                min: 0,
                max: 100,
                now: Math.round(progress * 100),
              }}
              style={{
                height: 4,
                marginTop: 6,
                backgroundColor: colors.border,
                borderRadius: 2,
              }}
            >
              <View
                style={{
                  height: 4,
                  width: `${progress * 100}%`,
                  backgroundColor: colors.accent,
                  borderRadius: 2,
                }}
              />
            </View>
          )}
        </View>
        {item.state === 'failed' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${d.retry} ${name}`}
            onPress={() => queue.retry(item)}
            style={{ padding: 8 }}
          >
            <Text style={{ color: colors.accent }}>{d.retry}</Text>
          </Pressable>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${busy ? d.cancelDownload : d.removeTask} ${name}`}
          disabled={cancelling}
          onPress={cancel}
          style={{ padding: 8, opacity: cancelling ? 0.4 : 1 }}
        >
          <Text style={{ color: colors.accent }}>
            {busy ? t.cancel : d.remove}
          </Text>
        </Pressable>
      </View>
    );
  };
  function groupCard(group: DownloadGroup) {
    const open = expanded[group.key] ?? (group.active || !!query.trim());
    const canCancel = group.items.some(task => task.state !== 'cancelling');
    return (
      <View
        key={group.key}
        style={{
          padding: 8,
          backgroundColor: colors.card,
          borderRadius: 18,
          marginHorizontal: 12,
          marginVertical: 6,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={group.title}
            accessibilityState={{ expanded: open }}
            onPress={() => setExpanded(old => ({ ...old, [group.key]: !open }))}
            style={{
              flex: 1,
              minHeight: 52,
              justifyContent: 'center',
              paddingHorizontal: 8,
              gap: 4,
            }}
          >
            <Text
              style={{ color: colors.text, fontWeight: '600', fontSize: 16 }}
            >
              {group.title}
            </Text>
            <Text style={{ color: colors.secondary }}>
              {d.groupChapterCount.replace(
                '$count',
                String(group.items.length),
              )}{' '}
              {open ? '⌃' : '⌄'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={d.cancelGroup + ' ' + group.title}
            disabled={!canCancel}
            onPress={() => cancelBatch(group)}
            style={{
              width: 44,
              height: 44,
              justifyContent: 'center',
              alignItems: 'center',
              opacity: canCancel ? 1 : 0.4,
            }}
          >
            <Text style={{ fontSize: 22, color: dark ? '#fb7185' : '#e11d48' }}>
              ⊗
            </Text>
          </Pressable>
        </View>
        {open && group.items.map(card)}
      </View>
    );
  }
  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        style={{
          height: 52,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          gap: 16,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.back}
          onPress={onBack}
          style={{ minHeight: 44, minWidth: 44, justifyContent: 'center' }}
        >
          <Text style={{ color: colors.accent, fontSize: 16 }}>‹ {t.back}</Text>
        </Pressable>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.text }}>
          {t.more.downloadTasks}
        </Text>
      </View>
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 16,
          alignItems: 'center',
          gap: 10,
        }}
      >
        <TextInput
          accessibilityLabel={t.searchTasks}
          placeholder={t.searchTasks}
          placeholderTextColor={colors.secondary}
          value={query}
          onChangeText={setQuery}
          style={{
            flex: 1,
            minHeight: 44,
            borderRadius: 14,
            backgroundColor: colors.card,
            paddingHorizontal: 12,
            color: colors.text,
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={d.cancelAll}
          disabled={!cancellable.length}
          onPress={() => cancelBatch()}
          style={{
            minHeight: 44,
            justifyContent: 'center',
            opacity: cancellable.length ? 1 : 0.4,
          }}
        >
          <Text style={{ color: dark ? '#fb7185' : '#e11d48' }}>
            {d.cancelAll}
          </Text>
        </Pressable>
      </View>
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: 12,
          flexWrap: 'wrap',
        }}
      >
        {(['oldest', 'newest', 'title'] as const).map(key => (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ checked: sort === key }}
            accessibilityLabel={t.order[key]}
            onPress={() => setSort(key)}
            style={{
              paddingHorizontal: 8,
              minHeight: 44,
              justifyContent: 'center',
            }}
          >
            <Text
              style={{ color: sort === key ? colors.accent : colors.secondary }}
            >
              {t.order[key]}
            </Text>
          </Pressable>
        ))}
      </View>
      {!!notice && (
        <Text
          accessibilityRole="alert"
          style={{ color: colors.accent, padding: 12 }}
        >
          {notice}
        </Text>
      )}
      {!groups.length ? (
        <View
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 16,
          }}
        >
          <Svg width={64} height={64} viewBox="0 0 24 24">
            <Path
              fill={colors.secondary}
              d="M5 20h14v-2H5zM11 3v9L8 9l-1.4 1.4 5.4 5.4 5.4-5.4L16 9l-3 3V3z"
            />
          </Svg>
          <Text style={{ fontSize: 16, color: colors.secondary }}>
            {query.trim() ? t.noResults : d.noTasks}
          </Text>
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 32 }}
        >
          {active.length > 0 && (
            <>
              <Text
                style={{
                  paddingHorizontal: 16,
                  paddingTop: 16,
                  paddingBottom: 8,
                  color: colors.accent,
                  fontWeight: '700',
                }}
              >
                {d.downloading}
              </Text>
              {active.map(groupCard)}
            </>
          )}
          {pending.length > 0 && (
            <>
              <Text
                style={{
                  paddingHorizontal: 16,
                  paddingTop: 16,
                  paddingBottom: 8,
                  color: colors.secondary,
                  fontWeight: '700',
                }}
              >
                {d.pending.replace('$count', String(pending.length))}
              </Text>
              {pending.map(groupCard)}
            </>
          )}
        </ScrollView>
      )}
      <DownloadFailureSheet
        locale={locale}
        message={failure}
        dark={dark}
        onClose={() => setFailure(null)}
      />
    </SafeAreaView>
  );
}
