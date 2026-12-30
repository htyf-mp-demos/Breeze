import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { Linking } from 'react-native';
import { PluginStore } from '../src/plugin/PluginStore';
import {
  cloudAuthor,
  cloudRepository,
  filterCloudPlugins,
  parseCloudCatalog,
} from '../src/plugin/cloudCatalog';
jest.mock('../src/plugin/pluginRegistry', () => ({}));
jest.mock('react-native', () => {
  const R = require('react');
  return {
    View: 'View',
    Text: 'Text',
    TextInput: 'TextInput',
    Pressable: 'Pressable',
    Image: 'Image',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    ActivityIndicator: 'ActivityIndicator',
    Platform: { OS: 'ios' },
    Linking: { openURL: jest.fn() },
    FlatList: ({
      data,
      ListHeaderComponent,
      ListEmptyComponent,
      ListFooterComponent,
      renderItem,
      keyExtractor,
    }) =>
      R.createElement(
        'List',
        null,
        ListHeaderComponent,
        data.length
          ? data.map((item, index) =>
              R.createElement(
                'Item',
                { key: keyExtractor(item, index) },
                renderItem({ item, index }),
              ),
            )
          : ListEmptyComponent,
        ListFooterComponent,
      ),
  };
});
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const rows = parseCloudCatalog([
  {
    repo: 'Alice/Source',
    manifest: {
      uuid: 'foo',
      name: 'Books',
      version: '2.0',
      creator: 'Wrong',
      home: 'https://example.test',
      iconUrl: 'https://example.test/logo',
      'breeze-plugin-github-repository': 'https://github.com/x/a',
    },
  },
  {
    repo: 'Bob/Reader',
    manifest: {
      uuid: 'bar',
      name: 'Comics',
      version: '1.0',
      home: 'file:///private',
      'breeze-plugin-github-repository': 'javascript:bad',
    },
  },
]);
test('按原版仓库所有者搜索，优先使用显式仓库链接并限制协议', () => {
  expect(cloudAuthor(rows[0].repo)).toBe('Alice');
  expect(cloudAuthor('bad/repo/extra')).toBe('');
  expect(cloudRepository(rows[0])).toBe('https://github.com/x/a');
  expect(cloudRepository(rows[1])).toBe('https://github.com/Bob/Reader');
  expect(cloudRepository({ ...rows[1], repo: 'bad slug' })).toBe('');
  expect(filterCloudPlugins(rows, '  aLIce ')).toEqual([rows[0]]);
  expect(filterCloudPlugins(rows, 'wrong')).toEqual([]);
  expect(filterCloudPlugins(rows, 'read')).toEqual([rows[1]]);
});
let tree, action;
async function render(props = {}) {
  const install = jest.fn();
  await act(async () => {
    tree = Renderer.create(
      <PluginStore
        load={async () => rows}
        installed={[{ id: 'foo', version: '1.3' }]}
        install={install}
        header={(title, button) => {
          action = button;
          return <Title text={title} />;
        }}
        {...props}
      />,
    );
  });
  return install;
}
const Title = 'Title';
const button = label =>
  tree.root
    .findAllByType('Pressable')
    .find(b => b.props.accessibilityLabel === label);
const has = text =>
  tree.root.findAllByType('Text').some(node => node.props.children === text);
afterEach(async () => {
  await act(async () => tree?.unmount());
  tree = null;
  jest.clearAllMocks();
});
test('已安装版本、筛选空态、下载与图源主页', async () => {
  const install = await render();
  expect(has('云端 2.0  ·  本地 1.3')).toBe(true);
  expect(has('已安装')).toBe(true);
  await act(async () => button('下载更新').props.onPress());
  expect(install).toHaveBeenCalledWith({ kind: 'cloud', item: rows[0] });
  await act(async () => button('GitHub 仓库').props.onPress());
  expect(Linking.openURL).toHaveBeenCalledWith('https://github.com/x/a');
  const search = value =>
    act(async () =>
      tree.root.findByType('TextInput').props.onChangeText(value),
    );
  await search('missing');
  expect(has('没有匹配的插件')).toBe(true);
  await search('bob');
  expect(button('下载更新')).toBeUndefined();
  await act(async () => button('主页').props.onPress());
  expect(Linking.openURL).toHaveBeenCalledTimes(1);
  expect(has('无法打开链接 file:///private')).toBe(true);
});
test('首次失败可重试，有数据的刷新失败保留卡片和筛选', async () => {
  const load = jest
    .fn()
    .mockRejectedValueOnce(Error('first'))
    .mockResolvedValueOnce(rows)
    .mockRejectedValueOnce(Error('again'));
  await render({ load, english: true });
  expect(has('first')).toBe(true);
  await act(async () => button('Retry').props.onPress());
  await act(async () =>
    tree.root.findByType('TextInput').props.onChangeText('ali'),
  );
  await act(async () => action.onPress());
  expect(has('again')).toBe(true);
  expect(has('Books')).toBe(true);
  expect(has('Comics')).toBe(false);
});
test('本地安装、网络地址空值、取消与提交', async () => {
  const install = await render();
  const press = label => act(async () => button(label).props.onPress());
  await press('本地安装');
  expect(install).toHaveBeenCalledWith({ kind: 'local' });
  await press('网络安装');
  await press('确定');
  expect(has('URL 不能为空')).toBe(true);
  const edit = value =>
    act(async () =>
      tree.root.findAllByType('TextInput')[1].props.onChangeText(value),
    );
  await edit('discard');
  await press('取消');
  await press('网络安装');
  expect(tree.root.findAllByType('TextInput')[1].props.value).toBe('');
  await edit(' https://example.test/a.cjs  ');
  await press('确定');
  expect(install).toHaveBeenLastCalledWith({
    kind: 'network',
    url: 'https://example.test/a.cjs',
  });
  expect(install).toHaveBeenCalledTimes(2);
});
test('安装中禁用所有安装按钮，目录刷新独立可用', async () => {
  await render({ busy: true });
  for (const label of ['下载更新', '下载', '本地安装', '网络安装'])
    expect(button(label).props.disabled).toBe(true);
  expect(action.disabled).toBe(false);
});
