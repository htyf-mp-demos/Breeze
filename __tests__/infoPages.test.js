jest.mock('../src/assets/app-icon.png', () => 1);
import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { Linking } from 'react-native';
import { AboutPage, ChangelogPage } from '../src/ui/InfoPages';
import { SyncFaq } from '../src/ui/InfoDialog';

jest.mock('react-native', () => {
  const React = require('react');
  const c =
    name =>
    ({ children, ...props }) =>
      React.createElement(name, props, children);
  return {
    View: c('View'),
    Text: c('Text'),
    Image: c('Image'),
    Pressable: c('Pressable'),
    ScrollView: c('ScrollView'),
    ActivityIndicator: c('Spinner'),
    StatusBar: c('StatusBar'),
    Linking: { openURL: jest.fn() },
    useWindowDimensions: () => ({ width: 320, height: 680 }),
    FlatList: ({
      data,
      renderItem,
      ListEmptyComponent,
      ListFooterComponent,
      ...props
    }) =>
      React.createElement(
        'List',
        props,
        data.length
          ? data.map(item =>
              React.createElement(
                React.Fragment,
                { key: item.tag_name },
                renderItem({ item }),
              ),
            )
          : ListEmptyComponent,
        ListFooterComponent,
      ),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'Safe',
  useSafeAreaInsets: () => ({ top: 20, left: 0, right: 0 }),
}));
jest.mock('@htyf-mp/js-sdk', () => ({
  getMenuButtonBoundingClientRect: () => null,
}));
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const original = global.fetch;
let tree;
const props = { dark: false, locale: 'zh_CN', onBack: jest.fn() };
const reply = data => ({ ok: true, json: async () => data });
const press = label =>
  act(async () => {
    tree.root
      .findAllByType('Pressable')
      .find(x => x.props.accessibilityLabel === label)
      .props.onPress();
  });
const has = text =>
  tree.root.findAllByType('Text').some(x => x.props.children === text);
beforeEach(() => {
  global.fetch = jest.fn();
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  global.fetch = original;
  jest.clearAllMocks();
});
test('同步帮助可滚动，返回关闭，切换语言后可重新打开', async () => {
  await act(async () => {
    tree = Renderer.create(<SyncFaq dark />);
  });
  await press('常见问题');
  expect(has('WebDAV 如何配置？')).toBe(true);
  await act(async () => tree.root.findByType('Overlay').props.onRequestClose());
  expect(tree.root.findAllByType('Overlay')).toHaveLength(0);
  await act(async () => tree.update(<SyncFaq dark locale="en_US" />));
  await press('FAQ');
  await press('Close');
});
test('关于应用显示贡献者、链接和完整声明', async () => {
  global.fetch.mockResolvedValue(
    reply([
      {
        login: 'Jane',
        contributions: 2,
        html_url: 'https://github.com/Jane',
        avatar_url: 'https://example.org/a',
      },
    ]),
  );
  await act(async () => {
    tree = Renderer.create(<AboutPage {...props} />);
  });
  await press('Jane (2 次提交)');
  expect(Linking.openURL).toHaveBeenCalledWith('https://github.com/Jane');
  await press('免责声明');
  expect(has('8. 法律合规性')).toBe(true);
  await press('关闭');
  await press('返回');
  expect(props.onBack).toHaveBeenCalled();
});
test('日志失败重试、空状态、下拉刷新和触底分页', async () => {
  global.fetch.mockRejectedValue(Error('offline'));
  await act(async () => {
    tree = Renderer.create(<ChangelogPage {...props} />);
  });
  expect(has('加载失败，请检查网络')).toBe(true);
  global.fetch.mockResolvedValue(reply([]));
  await press('重试');
  expect(has('暂无更新日志')).toBe(true);
  const data = Array.from({ length: 20 }, (_, i) => ({
    tag_name: 'v' + i,
    published_at: '2026-03-01',
    html_url: 'https://github.com/',
    body: '**notes**',
    assets: [],
  }));
  global.fetch.mockResolvedValueOnce(reply(data));
  await act(async () => tree.root.findByType('List').props.onRefresh());
  const scroll = () =>
    tree.root
      .findByType('List')
      .props.onScroll({
        nativeEvent: {
          contentOffset: { y: 200 },
          layoutMeasurement: { height: 400 },
          contentSize: { height: 1000 },
        },
      });
  await act(async () => {
    scroll();
    scroll();
  });
  expect(global.fetch.mock.calls.at(-1)[0]).toContain('page=2&per_page=20');
  const count = global.fetch.mock.calls.length;
  await act(async () => scroll());
  expect(global.fetch).toHaveBeenCalledTimes(count);
});
