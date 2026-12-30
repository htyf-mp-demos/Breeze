import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { Linking } from 'react-native';
import { PluginDetailPage } from '../src/plugin/PluginDetailPage';
import { PluginSettingsView } from '../src/plugin/PluginSettingsView';
import { loadPluginSettings } from '../src/plugin/pluginSettings';
import {
  detailOwner,
  loadPluginDetail,
  registerDetailOwner,
} from '../src/plugin/pluginDetail';
jest.mock('../src/plugin/pluginRegistry', () => ({}));
jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Image: 'Image',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  Linking: { openURL: jest.fn() },
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const info = {
  data: { iconUrl: 'https://example.test/a.jpg', home: 'https://example.test' },
};
const response = {
  data: {
    describe: '## About\n[Read](https://example.test/docs)',
    creator: {
      name: ' Alice ',
      describe: ' Artwork ',
      iconUrl: 'https://example.test/b.jpg',
    },
  },
};
test('详情按能力展示，设置页卸载后释放所属图源引用', async () => {
  const plugin = {
    call: jest.fn(async path =>
      path === 'getSettingsBundle'
        ? { data: { canShowDetail: true, canLogin: false } }
        : {},
    ),
  };
  const settings = await loadPluginSettings(plugin);
  expect(settings.canShowDetail).toBe(true);
  const onDetail = jest.fn();
  let tree;
  const view = value => (
    <PluginSettingsView
      plugin={plugin}
      settings={{ ...settings, canShowDetail: value }}
      busy={false}
      onDetail={onDetail}
    />
  );
  await act(async () => {
    tree = Renderer.create(view(false));
  });
  expect(tree.root.findAllByType('Pressable')).toHaveLength(0);
  await act(async () => tree.update(view(true)));
  await act(async () =>
    tree.root
      .findByProps({ accessibilityLabel: '查看插件介绍与主页' })
      .props.onPress(),
  );
  const owner = onDetail.mock.calls[0][0];
  expect(detailOwner(owner)).toBe(plugin);
  await act(async () => tree.unmount());
  expect(detailOwner(owner)).toBeUndefined();
});
test('作者、说明与主页回退，详情数据优先且元数据失败不覆盖结果', async () => {
  const plugin = {
    call: jest.fn().mockResolvedValueOnce(response).mockResolvedValueOnce(info),
  };
  expect(await loadPluginDetail(plugin, 'source')).toMatchObject({
    source: 'source',
    creator: 'Alice',
    bio: 'Artwork',
    icon: info.data.iconUrl,
    home: info.data.home,
  });
  expect(plugin.call).toHaveBeenNthCalledWith(1, 'getPluginDetail', [
    { extern: {} },
  ]);
  plugin.call
    .mockResolvedValueOnce({ data: { home: 'https://other.test' } })
    .mockRejectedValueOnce(Error('missing'));
  expect((await loadPluginDetail(plugin, 'source')).home).toBe(
    'https://other.test',
  );
});
test('详情请求重试，主页与说明中的链接在点击后打开', async () => {
  const plugin = {
    call: jest
      .fn()
      .mockRejectedValueOnce(Error('offline'))
      .mockResolvedValueOnce(response)
      .mockResolvedValueOnce(info),
  };
  const close = registerDetailOwner('page', plugin);
  let tree, action;
  try {
    await act(async () => {
      tree = Renderer.create(
        <PluginDetailPage
          id="foo"
          version="3"
          name="Books"
          owner="page"
          header={button => {
            action = button;
            return null;
          }}
        />,
      );
    });
    expect(
      tree.root.findByProps({ accessibilityRole: 'alert' }).props.children,
    ).toBe('offline');
    await act(async () => tree.root.findByType('Pressable').props.onPress());
    expect(
      tree.root.findAllByType('Text').some(n => n.props.children === 'Alice'),
    ).toBe(true);
    expect(Linking.openURL).not.toHaveBeenCalled();
    await act(async () => action.onPress());
    await act(async () =>
      tree.root.findByProps({ accessibilityRole: 'link' }).props.onPress(),
    );
    expect(Linking.openURL.mock.calls).toEqual([
      ['https://example.test'],
      ['https://example.test/docs'],
    ]);
  } finally {
    await act(async () => tree?.unmount());
    close();
  }
});
