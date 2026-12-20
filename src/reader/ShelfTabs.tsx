import { capsuleRightInset } from '../ui/capsule';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SearchToolbarIcon } from '../plugin/SearchToolbarIcon';
import jssdk from '@htyf-mp/js-sdk';

export type ShelfTab = 'favorites' | 'history' | 'downloads';
const tabs: readonly [ShelfTab, string][] = [
  ['favorites', '收藏'],
  ['history', '历史'],
  ['downloads', '下载'],
];
/** 源版书架移动端使用紧凑分段控件；胶囊重叠时只收窄可滚动区域。 */
export function ShelfTabs({
  filterActive = false,
  selected,
  onSelect,
  expanded = false,
  keyword = '',
  disabled = false,
  filterOpen = false,
  onKeyword = () => {},
  onExpand = () => {},
  onExit = () => {},
  onFilter = () => {},
  dark = false,
}: {
  filterActive?: boolean;
  dark?: boolean;
  selected: ShelfTab;
  onSelect: (tab: ShelfTab) => void;
  expanded?: boolean;
  keyword?: string;
  disabled?: boolean;
  filterOpen?: boolean;
  onKeyword?: (value: string) => void;
  onExpand?: () => void;
  onExit?: () => void;
  onFilter?: () => void;
}) {
  const row = useRef<React.ComponentRef<typeof View>>(null),
    [inset, setInset] = useState(0);
  const [focused, setFocused] = useState(true),
    [inputWidth, setInputWidth] = useState(0),
    [contentHeight, setContentHeight] = useState(44);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null),
    previousFilterOpen = useRef(filterOpen);
  useEffect(() => {
    const closed = previousFilterOpen.current && !filterOpen;
    previousFilterOpen.current = filterOpen;
    if (!closed || !expanded || disabled) return;
    const timer = setTimeout(() => input.current?.focus(), 150);
    return () => clearTimeout(timer);
  }, [filterOpen, expanded, disabled]);
  const [draft, setDraft] = useState(keyword),
    pending = useRef<ReturnType<typeof setTimeout> | null>(null),
    keywordHandler = useRef(onKeyword);
  keywordHandler.current = onKeyword;
  const cancelPending = () => {
    if (pending.current !== null) {
      clearTimeout(pending.current);
      pending.current = null;
    }
  };
  useEffect(() => {
    cancelPending();
    setDraft(keyword);
  }, [keyword, selected, expanded]);
  useEffect(() => {
    if (disabled) {
      cancelPending();
      setDraft(keyword);
    }
  }, [disabled, keyword]);
  useEffect(() => () => cancelPending(), []);
  const changeDraft = (raw: string) => {
    const value = raw.replace(/[\r\n]/g, '');
    setDraft(value);
    cancelPending();
    if (!value) {
      keywordHandler.current('');
      return;
    }
    pending.current = setTimeout(() => {
      pending.current = null;
      keywordHandler.current(value);
    }, 500);
  };
  const submitDraft = () => {
    cancelPending();
    const value = draft.trim();
    setDraft(value);
    keywordHandler.current(value);
  };
  const measure = useCallback(
    () =>
      row.current?.measureInWindow((x, y, width, height) =>
        setInset(
          capsuleRightInset(
            { left: x, top: y, right: x + width, bottom: y + height },
            jssdk.getMenuButtonBoundingClientRect(),
          ),
        ),
      ),
    [],
  );
  useEffect(() => {
    const timers = [100, 500, 1200].map(ms => setTimeout(measure, ms));
    return () => timers.forEach(clearTimeout);
  }, [measure, selected, expanded]);
  return (
    <View
      ref={row}
      onLayout={measure}
      style={{
        minHeight: 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingLeft: 8,
        paddingRight: inset,
        zIndex: 5,
      }}
    >
      {expanded ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="退出书架搜索"
            disabled={disabled}
            onPress={() => {
              cancelPending();
              onExit();
            }}
            style={{ padding: 8 }}
          >
            <SearchToolbarIcon name="back" color={dark ? '#e6e0e9' : '#333'} />
          </Pressable>
          <View style={{ flex: 1, height: 44, position: 'relative' }}>
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                minHeight: 44,
                flexDirection: 'row',
                alignItems: 'center',
                borderRadius: 22,
                backgroundColor: dark ? '#2b2930' : '#f1eff5',
                paddingHorizontal: 12,
                elevation: focused ? 3 : 0,
              }}
            >
              <TextInput
                ref={input}
                accessibilityLabel="搜索书架"
                editable={!disabled}
                autoFocus
                multiline
                submitBehavior="submit"
                returnKeyType="search"
                value={draft}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                onChangeText={changeDraft}
                onLayout={event =>
                  setInputWidth(event.nativeEvent.layout.width)
                }
                onSubmitEditing={submitDraft}
                placeholder="搜索书架"
                placeholderTextColor={dark ? '#cac4d0' : '#777'}
                style={{
                  flex: 1,
                  height: focused ? contentHeight : 44,
                  color: dark ? '#e6e0e9' : '#222',
                  fontSize: 16,
                  textAlignVertical: 'center',
                  paddingVertical: 8,
                }}
              />
              {inputWidth > 0 && (
                <Text
                  pointerEvents="none"
                  onTextLayout={event =>
                    setContentHeight(
                      Math.max(
                        44,
                        Math.min(148, event.nativeEvent.lines.length * 22 + 16),
                      ),
                    )
                  }
                  style={{
                    position: 'absolute',
                    left: 12,
                    top: 0,
                    width: inputWidth,
                    fontSize: 16,
                    lineHeight: 22,
                    opacity: 0,
                  }}
                >
                  {draft || ' '}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="清空书架搜索"
                disabled={disabled}
                onPress={() => changeDraft('')}
                style={{ padding: 8 }}
              >
                <SearchToolbarIcon
                  name="close"
                  color={dark ? '#e6e0e9' : '#333'}
                />
              </Pressable>
            </View>
          </View>
        </>
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flex: 1 }}
            contentContainerStyle={{ alignItems: 'center' }}
          >
            <View
              accessibilityRole="tablist"
              style={{
                alignSelf: 'center',
                flexDirection: 'row',
                backgroundColor: dark ? '#37343b' : '#e9e6ed',
                padding: 4,
                borderRadius: 20,
              }}
            >
              {tabs.map(([id, label]) => (
                <Pressable
                  key={id}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: selected === id, disabled }}
                  disabled={disabled}
                  onPress={() => onSelect(id)}
                  style={{
                    paddingHorizontal: 16,
                    paddingVertical: 6,
                    borderRadius: 16,
                    backgroundColor:
                      selected === id
                        ? dark
                          ? '#625b71'
                          : '#fff'
                        : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: selected === id ? '700' : '600',
                      color:
                        selected === id
                          ? dark
                            ? '#fff'
                            : '#222'
                          : dark
                            ? '#cac4d0'
                            : '#777',
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="搜索书架"
            disabled={disabled}
            onPress={onExpand}
            style={{
              padding: 8,
              minWidth: 44,
              minHeight: 44,
              justifyContent: 'center',
              alignItems: 'center',
              opacity: disabled ? 0.4 : 1,
            }}
          >
            <SearchToolbarIcon
              name="search"
              color={dark ? '#e6e0e9' : '#333'}
            />
          </Pressable>
        </>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="筛选书架"
        disabled={disabled}
        accessibilityState={{ selected: filterActive }}
        onPress={onFilter}
        style={{
          minHeight: 44,
          minWidth: 44,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 8,
          opacity: disabled ? 0.4 : 1,
        }}
      >
        <SearchToolbarIcon
          name="tune"
          color={filterActive ? '#2b8cee' : dark ? '#e6e0e9' : '#333'}
        />
        {filterActive && (
          <View
            style={{
              position: 'absolute',
              right: 6,
              top: 6,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: '#2b8cee',
            }}
          />
        )}
      </Pressable>
    </View>
  );
}
