import { targetRows } from './FolderChoices';
import React, { useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { SelectionSheet } from '../ui/SelectionSheet';
import type { FolderShelfStore } from './folderShelfStore';

/** 多选收藏目录；新建目录立即保存，取消仅放弃本次归属选择。 */
export function FavoriteFolderPicker({
  store,
  initial,
  onResult,
  dark = false,
}: {
  store: FolderShelfStore;
  initial: readonly (string | null)[];
  onResult: (result: (string | null)[] | null) => void;
  dark?: boolean;
}) {
  const [keyword, setKeyword] = useState('');
  const [selected, setSelected] = useState(() => new Set(initial)),
    [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [revision, setRevision] = useState(0),
    [creating, setCreating] = useState(false),
    [name, setName] = useState(''),
    [error, setError] = useState('');
  const colors = dark
    ? {
        text: '#e6e0e9',
        accent: '#d0bcff',
        error: '#f2b8b5',
        border: '#938f99',
      }
    : { text: '#1d1b20', accent: '#6750a4', error: '#b3261e', border: '#777' };
  const pending = useRef<(string | null)[] | null>(null);
  const toggle = (id: string | null) =>
    setSelected(old => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const row = (
    id: string | null,
    label: string,
    depth: number,
    hasChildren: boolean,
  ) => (
    <View
      key={id ?? 'root'}
      style={{
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: depth * 20,
      }}
    >
      {hasChildren ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${expanded.has(id!) ? '收起' : '展开'}${label}`}
          onPress={() =>
            setExpanded(old => {
              const next = new Set(old);
              if (next.has(id!)) next.delete(id!);
              else next.add(id!);
              return next;
            })
          }
          style={{ width: 40, padding: 8 }}
        >
          <Text style={{ color: colors.text }}>
            {expanded.has(id!) ? '⌄' : '›'}
          </Text>
        </Pressable>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked: selected.has(id) }}
        onPress={() => toggle(id)}
        style={{
          flex: 1,
          minHeight: 48,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ color: colors.text, fontSize: 16 }}>{label}</Text>
        <Text style={{ color: colors.accent, fontSize: 20 }}>
          {selected.has(id) ? '☑' : '☐'}
        </Text>
      </Pressable>
    </View>
  );
  const tree = (parent: string | null, depth: number): React.ReactNode =>
    store
      .children('favorite', parent)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(folder => {
        const children = store.children('favorite', folder.syncId);
        return (
          <React.Fragment key={folder.syncId}>
            {row(folder.syncId, folder.name, depth, children.length > 0)}
            {expanded.has(folder.syncId) && tree(folder.syncId, depth + 1)}
          </React.Fragment>
        );
      });
  const create = () => {
    try {
      const folder = store.create('favorite', null, name);
      setSelected(old => new Set([...old, folder.syncId]));
      setName('');
      setCreating(false);
      setError('');
      setRevision(value => value + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <SelectionSheet
      visible
      dark={dark}
      animatedClose
      onClose={() => onResult(pending.current)}
      closeLabel="关闭收藏夹选择"
      header={
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text
            style={{
              fontSize: 20,
              fontWeight: '600',
              color: colors.text,
              flex: 1,
            }}
          >
            选择收藏夹
          </Text>
        </View>
      }
      footer={close => (
        <View
          style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 12 }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="取消"
            onPress={close}
            style={{ padding: 10 }}
          >
            <Text style={{ color: colors.accent }}>取消</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="确定"
            onPress={() => {
              pending.current = [...selected];
              close();
            }}
            style={{ padding: 10 }}
          >
            <Text style={{ color: colors.accent }}>确定</Text>
          </Pressable>
        </View>
      )}
    >
      <BottomSheetTextInput
        accessibilityLabel="搜索文件夹"
        placeholder="搜索文件夹"
        value={keyword}
        onChangeText={value => {
          setKeyword(value);
          if (value.trim()) {
            setCreating(false);
            setError('');
          }
        }}
        placeholderTextColor={colors.border}
        style={{ minHeight: 48, color: colors.text }}
      />
      {creating && (
        <View>
          <BottomSheetTextInput
            accessibilityLabel="收藏夹名称"
            value={name}
            onChangeText={setName}
            placeholder="收藏夹名称"
            placeholderTextColor={colors.border}
            style={{
              borderBottomWidth: 1,
              borderBottomColor: colors.border,
              color: colors.text,
              padding: 8,
            }}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="取消新建"
              onPress={() => {
                setCreating(false);
                setError('');
              }}
              style={{ padding: 10 }}
            >
              <Text style={{ color: colors.text }}>取消</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="创建收藏夹"
              onPress={create}
              style={{ padding: 10 }}
            >
              <Text style={{ color: colors.accent }}>创建</Text>
            </Pressable>
          </View>
        </View>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          {error}
        </Text>
      )}
      {keyword.trim() ? (
        (() => {
          const matches = targetRows(store.folders('favorite'), [], keyword);
          return matches.length ? (
            matches.map(({ id, label }) => row(id, label, 0, false))
          ) : (
            <Text style={{ color: colors.text }}>没有匹配的文件夹</Text>
          );
        })()
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>{row(null, '根目录', 0, false)}</View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="新建收藏夹"
              onPress={() => {
                setCreating(true);
                setError('');
              }}
              style={{
                minHeight: 44,
                minWidth: 44,
                justifyContent: 'center',
                alignItems: 'center',
              }}
            >
              <Text style={{ color: colors.accent }}>新建</Text>
            </Pressable>
          </View>
          <View key={revision}>{tree(null, 0)}</View>
        </>
      )}
    </SelectionSheet>
  );
}
