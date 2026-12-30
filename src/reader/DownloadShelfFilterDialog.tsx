import React, { useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, ScrollView, View } from 'react-native';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import type { FavoriteShelfSort } from './favoriteShelfQuery';
import type { FolderDisplay } from './shelfDisplay';

type Source = { id: string; name: string };
type Filter = {
  sort: FavoriteShelfSort;
  sources: string[];
  mode?: FolderDisplay;
  columns?: number;
};
/** 对应 bookshelf_filter_dialog。草稿仅在应用时提交，遮罩和系统返回均丢弃草稿。 */
export function DownloadShelfFilterDialog({
  sources,
  initial,
  onCancel,
  onApply,
  history = false,
  dark = false,
}: {
  dark?: boolean;
  history?: boolean;
  sources: readonly Source[];
  initial: Filter;
  onCancel: () => void;
  onApply: (filter: Filter) => void;
}) {
  const ids = sources.map(s => s.id);
  const [draft, setDraft] = useState<Filter>(() => ({
    ...initial,
    sources: ids.filter(id => initial.sources.includes(id)),
  }));
  const selected = ids.filter(id => draft.sources.includes(id));
  const all = selected.length === ids.length,
    valid = !ids.length || !!selected.length;
  const hidden = draft.mode === 'flat' || draft.mode === 'root';
  const dirty = !all || draft.sort !== 'dd' || hidden || !!draft.columns;
  const color = dark ? '#f1f5f9' : '#1e293b',
    accent = dark ? '#78baff' : '#2b8cee',
    soft = dark ? '#253d57' : '#e6f2ff',
    border = dark ? '#364458' : '#dfe6ef';
  const choice = (
    label: string,
    active: boolean,
    press: () => void,
    accessibilityLabel = label,
    wide = false,
  ) => (
    <Pressable
      key={accessibilityLabel}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: active }}
      onPress={press}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        borderRadius: wide ? 12 : 22,
        borderWidth: 1,
        borderColor: active ? accent : border,
        backgroundColor: active ? soft : 'transparent',
        paddingHorizontal: 12,
        paddingVertical: 8,
      }}
    >
      <Text
        style={{
          color: active ? accent : color,
          fontWeight: active ? '600' : '400',
        }}
      >
        {active ? '✓  ' : ''}
        {label}
      </Text>
    </Pressable>
  );
  const sorts: readonly [FavoriteShelfSort, string][] = history
    ? [
        ['dd', '时间(晚→早)'],
        ['da', '时间(早→晚)'],
      ]
    : [
        ['dd', '时间(晚→早)'],
        ['da', '时间(早→晚)'],
        ['vd', '观看时间(晚→早)'],
        ['va', '观看时间(早→晚)'],
      ];
  const title = (label: string) => (
    <Text style={{ color, fontSize: 14, fontWeight: '600', marginBottom: 8 }}>
      {label}
    </Text>
  );
  const toggle = (label: string, on: boolean, press: () => void) => (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={press}
      style={{
        flexDirection: 'row',
        gap: 12,
        alignItems: 'center',
        minHeight: 44,
      }}
    >
      <Text style={{ color, flex: 1 }}>{label}</Text>
      <View
        style={{
          width: 44,
          height: 26,
          padding: 3,
          borderRadius: 14,
          alignItems: on ? 'flex-end' : 'flex-start',
          backgroundColor: on ? accent : border,
        }}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: '#fff',
          }}
        />
      </View>
    </Pressable>
  );
  const action = (
    label: string,
    press: () => void,
    disabled = false,
    primary = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={press}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 14,
        borderRadius: 12,
        opacity: disabled ? 0.38 : 1,
        backgroundColor: primary ? accent : 'transparent',
      }}
    >
      <Text style={{ fontWeight: '600', color: primary ? 'white' : accent }}>
        {label}
      </Text>
    </Pressable>
  );
  return (
    <InTreeOverlay onRequestClose={onCancel}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 18,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="关闭筛选"
          onPress={onCancel}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: '#0006',
          }}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 460,
            maxHeight: '96%',
            backgroundColor: dark ? '#1b202e' : 'white',
            borderRadius: 22,
            paddingHorizontal: 20,
            paddingVertical: 14,
          }}
        >
          <Text
            style={{ fontSize: 20, color, fontWeight: '700', marginBottom: 14 }}
          >
            筛选
          </Text>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ paddingBottom: 12 }}
          >
            {title('排序')}
            <View style={{ gap: 8 }}>
              {sorts.map(([value, label]) =>
                choice(
                  label,
                  draft.sort === value,
                  () => setDraft({ ...draft, sort: value }),
                  label,
                  true,
                ),
              )}
            </View>
            {!history && (
              <View style={{ marginTop: 18 }}>
                {title('显示')}
                {toggle('不显示文件夹', hidden, () =>
                  setDraft({ ...draft, mode: hidden ? 'tree' : 'flat' }),
                )}
                {hidden &&
                  toggle('隐藏文件夹及内部漫画', draft.mode === 'root', () =>
                    setDraft({
                      ...draft,
                      mode: draft.mode === 'root' ? 'flat' : 'root',
                    }),
                  )}
              </View>
            )}
            {initial.columns !== undefined && (
              <View style={{ marginTop: 18 }}>
                {title('网格列数')}
                <View
                  style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
                >
                  {[0, 2, 3, 4, 5].map(columns =>
                    choice(
                      columns ? columns + ' 列' : '自动',
                      columns === draft.columns,
                      () => setDraft({ ...draft, columns }),
                    ),
                  )}
                </View>
              </View>
            )}
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: 12,
              }}
            >
              {title('漫画源  ' + selected.length + '/' + ids.length)}
              {action(all ? '取消全选' : '全选', () =>
                setDraft({ ...draft, sources: all ? [] : ids }),
              )}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {sources.map(s =>
                choice(
                  s.name,
                  selected.includes(s.id),
                  () =>
                    setDraft({
                      ...draft,
                      sources: selected.includes(s.id)
                        ? selected.filter(id => id !== s.id)
                        : [...selected, s.id],
                    }),
                  '图源 ' + s.name,
                ),
              )}
            </View>
          </ScrollView>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 10,
            }}
          >
            {action(
              '重置',
              () =>
                setDraft({
                  ...initial,
                  sort: 'dd',
                  sources: ids,
                  mode: 'tree',
                  columns: initial.columns === undefined ? undefined : 0,
                }),
              !dirty,
            )}
            <View style={{ flex: 1 }} />
            {action('取消', onCancel)}
            {action(
              '应用',
              () => onApply({ ...draft, sources: selected }),
              !valid,
              true,
            )}
          </View>
        </View>
      </View>
    </InTreeOverlay>
  );
}
