import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { useSearchSubscriptions } from '../src/plugin/useSearchSubscriptions';
import { SearchSubscriptionList } from '../src/plugin/SearchSubscriptionList';
import { checkSubscription } from '../src/plugin/searchSubscription';
import { SearchFlowNavigation } from '../src/navigation/searchFlowNavigation';
import {
  readShowSubscriptions,
  saveShowSubscriptions,
} from '../src/settings/appearanceSettings';
jest.mock('react-native-quick-crypto', () => ({
  __esModule: true,
  default: require('node:crypto'),
}));
jest.mock('../src/plugin/SearchSubscriptionReminder', () => ({
  SearchSubscriptionReminder: 'Reminder',
}));
jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  TextInput: 'TextInput',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  FlatList: ({ data, renderItem, ListEmptyComponent, ...props }) =>
    require('react').createElement(
      'FlatList',
      props,
      data.length
        ? data.map(item =>
            require('react').createElement(
              'Row',
              { key: item.uniqueKey },
              renderItem({ item }),
            ),
          )
        : ListEmptyComponent,
    ),
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
function fixture() {
  const values = new Map();
  const storage = {
    getString: k => values.get(k),
    set: (k, v) => values.set(k, v),
  };
  const first = {
    id: 'a',
    title: 'A',
    data: { title: 'A', cover: { url: 'a' } },
  };
  const result = { items: [first], paging: { page: 1 } };
  const plugin = {
    call: jest.fn(async path =>
      path === 'searchComic'
        ? { items: [{ id: 'a', title: 'A', cover: { url: 'a' } }] }
        : { normal: { eps: [{ name: 'first', order: 1 }] } },
    ),
  };
  const props = {
    storage,
    enabled: true,
    source: 'one',
    keyword: 'key',
    extern: { sort: 'date' },
    words: [],
    plugin,
    dark: false,
    english: false,
    notify: jest.fn(),
    fail: jest.fn(),
    run: async fn => fn(() => true),
    results: result,
  };
  return { storage, props, result };
}
let tree, api;
function Test(props) {
  api = useSearchSubscriptions(props);
  return api.reminder;
}
const render = async props =>
  act(async () => {
    if (tree) tree.update(<Test {...props} />);
    else tree = Renderer.create(<Test {...props} />);
  });
afterEach(() => {
  if (tree) act(() => tree.unmount());
  tree = null;
});
test('从第二页订阅时重拉第一页，确认前不写，回到第一页后清除红点，退订持久化', async () => {
  const { props, result } = fixture();
  await render({ ...props, results: { ...result, paging: { page: 2 } } });
  await act(async () => api.toggle());
  expect(props.plugin.call.mock.calls[0][1][0]).toMatchObject({
    page: 1,
    extern: { sort: 'date' },
    keyword: 'key',
  });
  expect(api.items).toHaveLength(0);
  await act(async () => tree.root.findByType('Reminder').props.onConfirm());
  expect(api.subscribed).toBe(true);
  const saved = api.items[0];
  expect(saved.lastFirstChapterCount).toBe(1);
  const hit = checkSubscription(
    saved,
    { id: 'a', title: 'A', cover: {} },
    3,
    '2026-01-01',
  ).subscription;
  act(() => {
    api.store.replace(saved, hit);
    api.refresh();
  });
  expect(api.items[0].hasUpdate).toBe(true);
  await render(props);
  expect(api.items[0]).toMatchObject({
    hasUpdate: false,
    lastFirstChapterCount: 3,
  });
  await act(async () => api.toggle());
  expect(api.items).toHaveLength(0);
  act(() => tree.unmount());
  tree = null;
  await render(props);
  expect(api.subscribed).toBe(false);
});
test('关闭订阅开关保留记录，搜索筛选条件变化使旧提醒失效', async () => {
  const { props, storage } = fixture();
  expect(readShowSubscriptions(storage)).toBe(true);
  await render(props);
  await act(async () => api.toggle());
  expect(tree.root.findAllByType('Reminder')).toHaveLength(1);
  await render({ ...props, extern: { sort: 'old' } });
  expect(tree.root.findAllByType('Reminder')).toHaveLength(0);
  await act(async () => api.toggle());
  await act(async () => tree.root.findByType('Reminder').props.onConfirm());
  saveShowSubscriptions(storage, false);
  await render({ ...props, enabled: readShowSubscriptions(storage) });
  expect(api.subscribed).toBe(false);
  expect(api.items).toHaveLength(1);
});
test('列表筛选、搜索、下拉刷新和打开条目', async () => {
  const hit = {
    uniqueKey: 'x',
    keyword: 'cat',
    source: '1',
    lastFirstComicTitle: 'cat',
    detectedFirstComicTitle: 'cat',
    hasUpdate: true,
    updateTime: '2026-01-02',
  };
  const other = {
    ...hit,
    keyword: 'dog',
    lastFirstComicTitle: 'dog',
    detectedFirstComicTitle: 'dog',
    uniqueKey: 'y',
    hasUpdate: false,
  };
  const onCheck = jest.fn(),
    onOpen = jest.fn();
  await act(async () => {
    tree = Renderer.create(
      <SearchSubscriptionList
        items={[hit, other]}
        cover={() => null}
        sourceName={id => id}
        onCheck={onCheck}
        onOpen={onOpen}
      />,
    );
  });
  const rows = () => tree.root.findAllByType('Row');
  expect(rows()).toHaveLength(2);
  act(() =>
    tree.root.findByProps({ accessibilityLabel: '全部' }).props.onPress(),
  );
  expect(rows()).toHaveLength(1);
  act(() => rows()[0].findAllByType('Pressable')[0].props.onPress());
  expect(onOpen).toHaveBeenCalledWith(hit);
  act(() => tree.root.findByType('TextInput').props.onChangeText('dog'));
  expect(rows()).toHaveLength(0);
  act(() => tree.root.findByType('FlatList').props.onRefresh());
  expect(onCheck).toHaveBeenCalledWith([hit, other]);
});
test('追更进入搜索后，返回只移除搜索栈，不弹出追更', () => {
  const flow = new SearchFlowNavigation();
  const routes = [{ name: 'Main' }, { name: 'Follows' }];
  const nav = {
    getState: () => ({ routes, index: routes.length - 1 }),
    push: (name, params) => routes.push({ name, params }),
    goBack: () => routes.pop(),
  };
  expect(flow.open(nav, 1, () => {}, 'follows')).toBe('opened');
  expect(flow.observe(nav.getState(), 'search')).toBe('ready');
  expect(flow.leave(nav, () => {})).toBe('left');
  expect(routes.map(r => r.name)).toEqual(['Main', 'Follows']);
});

test('同步完成后刷新内存订阅，后台更新不能误清未读', async () => {
  const { props } = fixture();
  await render(props);
  await act(async () => api.toggle());
  await act(async () => tree.root.findByType('Reminder').props.onConfirm());
  const saved = api.items[0];
  const cloud = checkSubscription(
    saved,
    { id: 'b', title: 'B', cover: {} },
    2,
    '2026-01-03T00:00:00Z',
  ).subscription;
  props.storage.set('search:subscriptions:v1', JSON.stringify([cloud]));
  await render({ ...props, enabled: false, revision: 1 });
  expect(api.items[0]).toMatchObject({
    detectedFirstComicId: 'b',
    hasUpdate: true,
  });
  expect(api.store.get(saved.uniqueKey)).not.toBe(saved);
});
