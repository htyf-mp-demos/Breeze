import {useCalm} from '../ui/useCalm';
import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { FlatList, View, ScrollView, Pressable, Image, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import type { OfflineComic } from './offlineLibrary';
import type { ComicEdit } from './comicEdit';

import type { EditorAction } from './comicPageEdit';
import { SettingIcon } from '../settings/SettingIcon';
type Prompt = {
  kind: 'title' | 'chapter' | 'volume' | 'add';
  chapter: number;
  title: string;
  value: string;
};
type Props = {
  dark: boolean;
  english: boolean;
  header: (title: string, reload: () => void) => React.ReactNode;
  load: () => OfflineComic | null;
  locked: () => boolean;
  back: () => void;
  pageEdit: (
    current: OfflineComic,
    change: EditorAction,
  ) => Promise<OfflineComic | null>;
  save: (current: OfflineComic, edit: ComicEdit) => Promise<OfflineComic>;
  changeCover: (
    current: OfflineComic,
    selection?: { chapter: number; page: number },
  ) => Promise<OfflineComic | null>;
  cover: (current: OfflineComic) => React.ReactNode;
  resolve: (
    current: OfflineComic,
    chapter: number,
    page: number,
  ) => Promise<string>;
  preview: (uri: string) => void;
};
function Tile({
  current,
  chapter,
  page,
  resolve,
  preview,
  selectPage,
  selected,
  onToggle,
}: {
  current: OfflineComic;
  chapter: number;
  page: number;
  selectPage?: () => void;
  selected?: boolean;
  onToggle?: () => void;
} & Pick<Props, 'resolve' | 'preview'>) {
  const [uri, setUri] = useState('');
  const doc = current.chapters[chapter].snapshot.docs[page];
  useEffect(() => {
    let active = true;
    setUri('');
    if (!doc.extern.downloadSkipped)
      resolve(current, chapter, page).then(
        value => {
          if (active) setUri(value);
        },
        () => {},
      );
    return () => {
      active = false;
    };
  }, [doc, resolve, current, chapter, page]);
  return (
    <Pressable
      accessibilityRole={onToggle ? 'checkbox' : 'button'}
      accessibilityState={{ checked: selected }}
      onLongPress={selectPage}
      disabled={!uri && !selectPage && !onToggle}
      accessibilityLabel={String(page + 1)}
      onPress={
        onToggle ??
        (() => {
          if (uri) preview(uri);
        })
      }
      style={{
        flex: 1,
        borderRadius: 10,
        overflow: 'hidden',
        backgroundColor: '#8899aa20',
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {uri ? (
        <Image
          source={{ uri }}
          resizeMode="cover"
          style={{ width: '100%', height: '100%' }}
        />
      ) : (
        <Text style={{ color: '#8994a4' }}>—</Text>
      )}
    </Pressable>
  );
}
export function ComicEditScreen({
  dark,
  english,
  load,
  locked,
  back,
  pageEdit,
  save,
  header,
  changeCover,
  cover,
  resolve,
  preview,
}: Props) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [comic, setComic] = useState(load),
    [tab, setTab] = useState(0),
    [chapter, setChapter] = useState(0),
    [prompt, setPrompt] = useState<Prompt | null>(null),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [choosing, choose] = useState(false),
    [blocked, setBlocked] = useState(locked);
  const lock = useRef(false),
    start = useRef({ x: 0, y: 0 }),
    [dragging, drag] = useState<number | null>(null);
  const width = Math.min(useWindowDimensions().width, 768) - 32,
    columns = Math.max(2, Math.floor(width / 110)),
    size = width / columns;
  const row = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  };
  const label = { fontSize: 16, color: c.text, fontWeight: '600' as const };
  const card = {
    borderRadius: 16,
    backgroundColor: c.surface,
    padding: 14,
    gap: 12,
  };
  const button = (text: string, action: () => void, primary = false) => (
    <Pressable
      disabled={busy}
      accessibilityLabel={text}
      accessibilityRole="button"
      onPress={action}
      style={{
        padding: 11,
        backgroundColor: primary ? c.accent : c.accent + '15',
        borderRadius: 12,
      }}
    >
      <Text style={{ color: primary ? 'white' : c.accent, fontWeight: '600' }}>
        {text}
      </Text>
    </Pressable>
  );
  async function updateCover(page?: number) {
    if (lock.current || !comic) return;
    if (locked()) {
      setBlocked(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      const next = await changeCover(
        comic,
        page === undefined ? undefined : { chapter, page },
      );
      if (next) {
        setComic(next);
        choose(false);
        setTab(0);
        setNotice(t('封面已更新', 'Cover updated'));
      }
    } catch {
      setBlocked(locked());
      setNotice(
        t(
          '更换封面失败，请重新加载后重试',
          'Could not update the cover. Reload and try again.',
        ),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  type Dialog =
    | { kind: 'remove'; chapter: number }
    | { kind: 'photos' | 'move' | 'delete' | 'archive' };
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [selected, select] = useState<Set<number> | null>(null);
  function toggle(i: number) {
    if (busy || choosing) return;
    select(old => {
      const next = new Set(old);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }
  async function runPages(action: EditorAction) {
    if (lock.current || !comic) return;
    if (action.kind === 'add' && !action.value.trim()) {
      setNotice(t('章节名称不能为空', 'Chapter name cannot be empty'));
      return;
    }
    setDialog(null);
    setPrompt(null);
    if (locked()) {
      setBlocked(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      const next = await pageEdit(comic, action);
      if (!next) return;
      setComic(next);
      select(null);
      const previous = comic.chapters[chapter]?.chapter.id;
      const active = next.chapters.findIndex(x => x.chapter.id === previous);
      setChapter(
        action.kind === 'add'
          ? next.chapters.length - 1
          : action.kind === 'photos'
            ? action.chapter
            : active >= 0
              ? active
              : Math.max(0, Math.min(chapter, next.chapters.length - 1)),
      );
      switch (action.kind) {
        case 'add':
          setNotice(t('章节已新增', 'Chapter added'));
          break;
        case 'remove':
          setNotice(t('章节已删除', 'Chapter deleted'));
          break;
        case 'move':
          setNotice(
            t(
              '已移动 ' + action.pages.length + ' 张图片',
              'Moved ' + action.pages.length + ' pages',
            ),
          );
          break;
        case 'delete':
          setNotice(
            t(
              '已删除 ' + action.pages.length + ' 张图片',
              'Deleted ' + action.pages.length + ' pages',
            ),
          );
          break;
        case 'archive':
          setNotice(t('章节已导入', 'Chapters imported'));
          break;
        case 'photos': {
          const count =
            next.chapters[action.chapter].snapshot.docs.length -
            comic.chapters[action.chapter].snapshot.docs.length;
          setNotice(
            t('已导入 ' + count + ' 张图片', 'Imported ' + count + ' pages'),
          );
          break;
        }
      }
    } catch (error) {
      setBlocked(locked());
      setNotice(
        error instanceof Error && error.message === 'Unsupported archive'
          ? t(
              '仅支持 ZIP、CBZ、TAR 和 CBT 压缩包',
              'Only ZIP, CBZ, TAR and CBT archives are supported',
            )
          : t(
              '操作失败，请重新加载后重试',
              'Could not save. Reload and try again.',
            ),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const mini = (
    name: 'edit' | 'volume' | 'remove',
    title: string,
    press: () => void,
  ) => (
    <Pressable
      disabled={busy}
      accessibilityLabel={title}
      accessibilityRole="button"
      onPress={press}
      style={{
        width: 34,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <SettingIcon
        name={name}
        color={name === 'remove' ? c.danger : c.secondary}
      />
    </Pressable>
  );
  const reload = () => {
    if (lock.current) return;
    setBlocked(locked());
    choose(false);
    select(null);
    setComic(load());
    setNotice('');
    setChapter(0);
    setPrompt(null);
  };
  async function commit(edit: ComicEdit) {
    if (!comic || lock.current) return;
    if ('value' in edit && edit.kind !== 'volume' && !edit.value.trim()) {
      setNotice(
        edit.kind === 'title'
          ? t('标题不能为空', 'Title cannot be empty')
          : t('章节名称不能为空', 'Chapter name cannot be empty'),
      );
      return;
    }
    if (locked()) {
      setPrompt(null);
      setBlocked(true);
      return;
    }
    lock.current = true;
    setBusy(true);
    setNotice('');
    try {
      const next = await save(comic, edit);
      const id = comic.chapters[chapter]?.chapter.id;
      setComic(next);
      setChapter(
        Math.max(
          0,
          next.chapters.findIndex(x => x.chapter.id === id),
        ),
      );
      setPrompt(null);
      setNotice(
        edit.kind === 'chapter'
          ? t('章节已重命名', 'Chapter renamed')
          : edit.kind === 'volume'
            ? t('分卷已更新', 'Volume updated')
            : t('已保存', 'Saved'),
      );
    } catch {
      setBlocked(locked());
      setPrompt(null);
      setNotice(
        t(
          '保存失败，请重新加载后重试',
          'Could not save. Reload and try again.',
        ),
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  const ask = (
    kind: Prompt['kind'],
    title: string,
    value: string,
    index = 0,
  ) => {
    setNotice('');
    setPrompt({ kind, title, value, chapter: index });
  };
  const chapters = comic?.chapters ?? [],
    docs = chapters[chapter]?.snapshot.docs ?? [];
  function handle(index: number, images = false) {
    const move = (offset: number) => {
      const to = Math.min(
        (images ? docs.length : chapters.length) - 1,
        Math.max(0, index + offset),
      );
      if (to !== index)
        void commit(
          images
            ? { kind: 'images', chapter, from: index, to }
            : { kind: 'chapters', from: index, to },
        );
    };
    return (
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t('调整顺序', 'Reorder') + ' ' + (index + 1)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={e =>
          move(e.nativeEvent.actionName === 'increment' ? 1 : -1)
        }
        onStartShouldSetResponder={() => !busy}
        onResponderTerminationRequest={() => false}
        onResponderGrant={e => {
          start.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          drag(index);
        }}
        onResponderTerminate={() => drag(null)}
        onResponderRelease={e => {
          drag(null);
          const dx = e.nativeEvent.pageX - start.current.x,
            dy = e.nativeEvent.pageY - start.current.y;
          move(
            images
              ? Math.round(dy / (size * 1.6)) * columns + Math.round(dx / size)
              : Math.round(dy / 82),
          );
        }}
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          width: 36,
          height: 38,
        }}
      >
        <Text
          style={{
            fontSize: 23,
            color: dragging === index ? c.accent : c.secondary,
          }}
        >
          ≡
        </Text>
      </View>
    );
  }
  const tabs = [
    t('基本信息', 'Basic info'),
    t('章节', 'Chapters'),
    t('图片', 'Images'),
  ];
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: c.bg }}
      edges={['top', 'bottom']}
    >
      {header(t('编辑漫画', 'Edit comic'), reload)}
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 768,
          alignSelf: 'center',
          paddingHorizontal: 16,
        }}
      >
        {!comic || blocked ? (
          <View style={card}>
            <Text style={label}>
              {blocked
                ? t('暂时不能编辑', 'Editing unavailable')
                : t('加载失败', 'Could not load comic')}
            </Text>
            {blocked && (
              <Text style={{ color: c.secondary }}>
                {t(
                  '该漫画还有未完成的下载任务，请先在下载任务页完成或取消。',
                  'Finish or cancel the pending downloads for this comic before editing.',
                )}
              </Text>
            )}
            {button(t('返回', 'Back'), back)}
          </View>
        ) : (
          <>
            <View
              style={{
                ...row,
                padding: 4,
                marginVertical: 12,
                borderRadius: 16,
                backgroundColor: c.surface,
              }}
            >
              {tabs.map((name, i) => (
                <Pressable
                  key={name}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: tab === i }}
                  accessibilityLabel={name}
                  onPress={() => {
                    choose(false);
                    select(null);
                    setTab(i);
                    setNotice('');
                  }}
                  style={{
                    flex: 1,
                    alignItems: 'center',
                    paddingVertical: 11,
                    borderRadius: 12,
                    backgroundColor:
                      tab === i ? c.accent + '22' : 'transparent',
                  }}
                >
                  <Text
                    style={{
                      color: tab === i ? c.accent : c.secondary,
                      fontWeight: '600',
                    }}
                  >
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
            {busy && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ paddingVertical: 8, color: c.secondary }}
              >
                {t('处理中…', 'Processing…')}
              </Text>
            )}
            {!!notice && !prompt && (
              <Text
                accessibilityLiveRegion="polite"
                style={{ color: c.secondary, paddingVertical: 8 }}
              >
                {notice}
              </Text>
            )}
            {choosing && (
              <View
                style={{
                  ...row,
                  justifyContent: 'space-between',
                  marginBottom: 8,
                }}
              >
                <Text style={label}>
                  {t('选择封面图片', 'Choose cover image')}
                </Text>
                {button(t('取消', 'Cancel'), () => {
                  choose(false);
                  setTab(0);
                })}
              </View>
            )}
            {tab === 0 ? (
              <ScrollView>
                <Text style={{ ...label, marginVertical: 12 }}>
                  {t('漫画标题', 'Comic title')}
                </Text>
                <View style={card}>
                  <View style={row}>
                    <Text style={{ ...label, flex: 1 }}>{comic.title}</Text>
                    {button(t('编辑', 'Edit'), () =>
                      ask('title', t('漫画标题', 'Comic title'), comic.title),
                    )}
                  </View>
                  <View style={{ alignItems: 'center' }}>{cover(comic)}</View>
                  <View
                    style={{
                      ...row,
                      flexWrap: 'wrap',
                      justifyContent: 'center',
                    }}
                  >
                    {button(
                      t('更换封面', 'Change cover'),
                      () => void updateCover(),
                    )}
                    {button(t('从漫画图片选择', 'Choose from comic'), () => {
                      setNotice('');
                      choose(true);
                      setTab(2);
                    })}
                  </View>
                </View>
              </ScrollView>
            ) : tab === 1 ? (
              <>
                <View style={{ ...row, flexWrap: 'wrap', marginBottom: 12 }}>
                  {button(t('导入章节', 'Import chapters'), () =>
                    setDialog({ kind: 'archive' }),
                  )}
                  {button(t('导入图片', 'Import pages'), () => {
                    if (!chapters.length) {
                      setNotice(t('还没有章节', 'No chapters yet'));
                      return;
                    }
                    if (chapters.length === 1)
                      void runPages({ kind: 'photos', chapter: 0 });
                    else setDialog({ kind: 'photos' });
                  })}
                  {button(
                    t('新增章节', 'Add chapter'),
                    () => ask('add', t('新增章节', 'Add chapter'), ''),
                    true,
                  )}
                </View>
                <FlatList
                  ListEmptyComponent={
                    <Text style={{ color: c.secondary }}>
                      {t('还没有章节', 'No chapters yet')}
                    </Text>
                  }
                  data={chapters}
                  scrollEnabled={dragging === null}
                  keyExtractor={item => item.chapter.id}
                  renderItem={({ item, index }) => (
                    <View
                      style={{
                        ...card,
                        ...row,
                        height: 76,
                        marginBottom: 6,
                        paddingHorizontal: 8,
                        borderColor: c.accent,
                        borderWidth: dragging === index ? 1 : 0,
                      }}
                    >
                      {handle(index)}
                      <Pressable
                        style={{ flex: 1 }}
                        onPress={() => {
                          setChapter(index);
                          setTab(2);
                        }}
                      >
                        <Text style={label} numberOfLines={1}>
                          {item.chapter.name}
                        </Text>
                        <Text
                          style={{ color: c.secondary, marginTop: 4 }}
                          numberOfLines={1}
                        >
                          {item.chapter.groupTitle
                            ? item.chapter.groupTitle + ' · '
                            : ''}
                          {item.snapshot.docs.length}
                          {t(' 页', ' pages')}
                        </Text>
                      </Pressable>
                      {mini('edit', t('重命名章节', 'Rename chapter'), () =>
                        ask(
                          'chapter',
                          t('重命名章节', 'Rename chapter'),
                          item.chapter.name,
                          index,
                        ),
                      )}
                      {mini('volume', t('编辑分卷', 'Edit volume'), () =>
                        ask(
                          'volume',
                          t('编辑分卷', 'Edit volume'),
                          item.chapter.groupTitle || '',
                          index,
                        ),
                      )}
                      {mini('remove', t('删除章节', 'Delete chapter'), () =>
                        setDialog({ kind: 'remove', chapter: index }),
                      )}
                    </View>
                  )}
                />
              </>
            ) : (
              <>
                <View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, paddingBottom: 10 }}
                  >
                    {chapters.map((item, i) => (
                      <View key={item.chapter.id}>
                        {button(
                          item.chapter.name,
                          () => {
                            select(null);
                            setChapter(i);
                          },
                          i === chapter,
                        )}
                      </View>
                    ))}
                  </ScrollView>
                </View>
                <FlatList
                  key={chapter + '-' + columns}
                  ListEmptyComponent={
                    <Text style={{ color: c.secondary, padding: 18 }}>
                      {!chapters.length
                        ? t('还没有章节', 'No chapters yet')
                        : t('本章暂无图片', 'No pages in this chapter')}
                    </Text>
                  }
                  data={docs}
                  extraData={selected}
                  scrollEnabled={dragging === null}
                  numColumns={columns}
                  keyExtractor={(item, i) => item.path + ':' + i}
                  renderItem={({ index }) => (
                    <View
                      style={{
                        width: size,
                        height: size * 1.6,
                        padding: 4,
                        backgroundColor:
                          dragging === index ? c.accent + '22' : 'transparent',
                        borderRadius: 12,
                      }}
                    >
                      <Tile
                        current={comic}
                        chapter={chapter}
                        page={index}
                        selected={selected?.has(index)}
                        selectPage={
                          !choosing && !selected
                            ? () => toggle(index)
                            : undefined
                        }
                        onToggle={selected ? () => toggle(index) : undefined}
                        preview={
                          choosing ? () => void updateCover(index) : preview
                        }
                        resolve={resolve}
                      />
                      <View
                        style={{
                          ...row,
                          justifyContent: 'space-between',
                          paddingLeft: 8,
                        }}
                      >
                        <Text style={{ color: c.secondary }}>{index + 1}</Text>
                        {selected ? (
                          <Text style={{ color: c.accent, fontSize: 21 }}>
                            {selected.has(index) ? '☑' : '□'}
                          </Text>
                        ) : (
                          !choosing && handle(index, true)
                        )}
                      </View>
                    </View>
                  )}
                />
                {selected && (
                  <View
                    style={{
                      ...card,
                      ...row,
                      flexWrap: 'wrap',
                      marginVertical: 6,
                    }}
                  >
                    <Text style={{ color: c.secondary }}>
                      {t(
                        '已选 ' + selected.size + ' 张',
                        selected.size + ' selected',
                      )}
                    </Text>
                    {button(t('取消选择', 'Clear selection'), () =>
                      select(null),
                    )}
                    {button(t('全选', 'Select all'), () =>
                      select(new Set(docs.map((_, i) => i))),
                    )}
                    {selected.size > 0 &&
                      chapters.length > 1 &&
                      button(t('移动到章节', 'Move to chapter'), () =>
                        setDialog({ kind: 'move' }),
                      )}
                    {selected.size > 0 &&
                      button(t('删除', 'Delete'), () =>
                        setDialog({ kind: 'delete' }),
                      )}
                  </View>
                )}
              </>
            )}
          </>
        )}
      </View>
      {dialog && (
        <InTreeOverlay onRequestClose={() => setDialog(null)}>
          <View
            style={{
              flex: 1,
              justifyContent: 'flex-end',
              backgroundColor: '#0005',
            }}
          >
            <Pressable
              style={{ flex: 1 }}
              onPress={() => setDialog(null)}
              accessibilityLabel={t('关闭', 'Close')}
            />
            <View
              style={{
                ...card,
                maxHeight: '80%',
                maxWidth: 650,
                width: '100%',
                alignSelf: 'center',
                paddingBottom: 20,
              }}
            >
              {dialog.kind === 'remove' || dialog.kind === 'delete' ? (
                <>
                  <Text style={label}>
                    {dialog.kind === 'remove'
                      ? t('删除章节', 'Delete chapter')
                      : t('删除图片', 'Delete pages')}
                  </Text>
                  <Text style={{ color: c.secondary }}>
                    {dialog.kind === 'remove'
                      ? t(
                          '确定删除章节「' +
                            chapters[dialog.chapter].chapter.name +
                            '」及其未被引用的图片吗？',
                          'Delete “' +
                            chapters[dialog.chapter].chapter.name +
                            '” and its unreferenced images?',
                        )
                      : t(
                          '确定删除选中的 ' + selected?.size + ' 张图片吗？',
                          'Delete the selected ' + selected?.size + ' pages?',
                        )}
                  </Text>
                  <View style={{ ...row, justifyContent: 'flex-end' }}>
                    {button(t('取消', 'Cancel'), () => setDialog(null))}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('确认删除', 'Confirm deletion')}
                      disabled={busy}
                      style={{
                        borderRadius: 12,
                        padding: 12,
                        backgroundColor: c.danger,
                      }}
                      onPress={() =>
                        void runPages(
                          dialog.kind === 'remove'
                            ? dialog
                            : {
                                kind: 'delete',
                                chapter,
                                pages: [...(selected ?? [])],
                              },
                        )
                      }
                    >
                      <Text style={{ color: 'white' }}>
                        {t('删除', 'Delete')}
                      </Text>
                    </Pressable>
                  </View>
                </>
              ) : dialog.kind === 'archive' ? (
                <>
                  <Text style={label}>{t('导入章节', 'Import chapters')}</Text>
                  {button(
                    t('从压缩包导入', 'Import from archive'),
                    () => void runPages({ kind: 'archive' }),
                  )}
                  <Text style={{ color: c.secondary }}>
                    {t(
                      '选择包含章节目录或图片的 ZIP、CBZ、TAR 或 CBT 文件',
                      'Choose a ZIP, CBZ, TAR or CBT containing chapter folders or images.',
                    )}
                  </Text>
                  {button(t('取消', 'Cancel'), () => setDialog(null))}
                </>
              ) : (
                <>
                  <Text style={label}>
                    {dialog.kind === 'photos'
                      ? t('选择章节', 'Select chapter')
                      : t('移动到章节', 'Move to chapter')}
                  </Text>
                  <ScrollView>
                    {chapters.map((item, index) =>
                      dialog.kind === 'move' && index === chapter ? null : (
                        <Pressable
                          key={item.chapter.id}
                          accessibilityLabel={
                            (dialog.kind === 'move'
                              ? t('移动到', 'Move to ')
                              : t('导入到', 'Import into ')) + item.chapter.name
                          }
                          accessibilityRole="button"
                          disabled={busy}
                          onPress={() =>
                            void runPages(
                              dialog.kind === 'photos'
                                ? { kind: 'photos', chapter: index }
                                : {
                                    kind: 'move',
                                    chapter,
                                    pages: [...(selected ?? [])],
                                    target: index,
                                  },
                            )
                          }
                          style={{
                            padding: 14,
                            borderBottomWidth: 1,
                            borderColor: c.border,
                          }}
                        >
                          <Text style={label}>{item.chapter.name}</Text>
                          <Text style={{ color: c.secondary }}>
                            {item.snapshot.docs.length}
                            {t(' 页', ' pages')}
                          </Text>
                        </Pressable>
                      ),
                    )}
                  </ScrollView>
                  {button(t('取消', 'Cancel'), () => setDialog(null))}
                </>
              )}
            </View>
          </View>
        </InTreeOverlay>
      )}
      {prompt && (
        <InTreeOverlay
          onRequestClose={() => {
            if (!busy) setPrompt(null);
          }}
        >
          <View
            style={{
              flex: 1,
              justifyContent: 'center',
              padding: 22,
              backgroundColor: '#0006',
            }}
          >
            <View
              style={{
                ...card,
                width: '100%',
                maxWidth: 440,
                alignSelf: 'center',
              }}
            >
              <Text style={label}>{prompt.title}</Text>
              <TextInput
                autoFocus
                placeholder={
                  prompt.kind === 'volume'
                    ? t(
                        '输入分卷名称，留空表示不分组',
                        'Enter a volume name and leave empty for no grouping',
                      )
                    : prompt.kind === 'title'
                      ? t('输入新的漫画标题', 'Enter a new comic title')
                      : prompt.kind === 'add'
                        ? t('输入新章节名称', 'Enter a new chapter name')
                        : t('输入章节名称', 'Enter chapter name')
                }
                placeholderTextColor={c.hint}
                accessibilityLabel={prompt.title}
                value={prompt.value}
                editable={!busy}
                onChangeText={value => setPrompt({ ...prompt, value })}
                style={{
                  fontSize: 16,
                  color: c.text,
                  backgroundColor: c.bg,
                  borderRadius: 12,
                  padding: 12,
                }}
              />
              {!!notice && <Text style={{ color: c.danger }}>{notice}</Text>}
              <View style={{ ...row, justifyContent: 'flex-end' }}>
                {button(t('取消', 'Cancel'), () => {
                  setNotice('');
                  setPrompt(null);
                })}
                {button(
                  t('保存', 'Save'),
                  () => {
                    if (prompt.kind === 'add')
                      void runPages({ kind: 'add', value: prompt.value });
                    else void commit({ ...prompt, kind: prompt.kind });
                  },
                  true,
                )}
              </View>
            </View>
          </View>
        </InTreeOverlay>
      )}
    </SafeAreaView>
  );
}
