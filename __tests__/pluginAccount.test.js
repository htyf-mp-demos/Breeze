import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { PluginAccountCard } from '../src/plugin/PluginAccountCard';
import { loadPluginSettings } from '../src/plugin/pluginSettings';
import { SettingsLoginSessions } from '../src/navigation/settingsLoginSessions';
jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  Image: 'Image',
  Pressable: 'Pressable',
  ActivityIndicator: 'ActivityIndicator',
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
test('明确禁用登录时不请求登录表单，旧图源没有声明时才探测', async () => {
  const call = jest.fn(async path =>
    path === 'getSettingsBundle'
      ? { data: { canLogin: false, canShowUserInfo: true } }
      : {},
  );
  const settings = await loadPluginSettings({ call });
  expect(settings.account).toMatchObject({
    canShowUserInfo: true,
    loginSupported: false,
  });
  expect(call.mock.calls.map(x => x[0])).toEqual([
    'getSettingsBundle',
    'getCapabilitiesBundle',
  ]);
  call.mockImplementation(async () => ({}));
  expect((await loadPluginSettings({ call })).account.loginSupported).toBe(
    true,
  );
  expect(call).toHaveBeenCalledWith('getLoginBundle', [{ extern: {} }]);
});
test('用户信息失败后独立重试，显示头像、前三行和图源指定的登录文字', async () => {
  const call = jest
    .fn()
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce({
      data: {
        title: ' 账号 ',
        avatar: { url: 'https://example.test/avatar' },
        lines: [' name ', '', 'two', 'three', 'four'],
      },
    });
  const login = jest.fn();
  let tree;
  await act(async () => {
    tree = Renderer.create(
      <PluginAccountCard
        account={{
          loginSupported: true,
          canShowUserInfo: true,
          loginTitle: '切换账号',
          loginSubtitle: '备用',
        }}
        plugin={{ call }}
        dark
        onLogin={login}
      />,
    );
  });
  const button = label => tree.root.findByProps({ accessibilityLabel: label });
  expect(call).toHaveBeenCalledWith('getUserInfoBundle', [{ extern: {} }]);
  await act(async () => button('重试').props.onPress());
  expect(tree.root.findByType('Image').props.source.uri).toBe(
    'https://example.test/avatar',
  );
  const labels = tree.root.findAllByType('Text').map(n => n.props.children);
  expect(labels).toEqual(
    expect.arrayContaining(['账号', 'name', 'two', 'three', '备用']),
  );
  expect(labels).not.toContain('four');
  act(() => button('切换账号').props.onPress());
  expect(login).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
});
test('更换图源后迟到的用户信息无法写回', async () => {
  const account = { loginSupported: false, canShowUserInfo: true };
  let finish, tree;
  const page = call => (
    <PluginAccountCard account={account} plugin={{ call }} />
  );
  await act(async () => {
    tree = Renderer.create(
      page(
        () =>
          new Promise(resolve => {
            finish = resolve;
          }),
      ),
    );
  });
  await act(async () =>
    tree.update(page(async () => ({ data: { lines: ['new'] } }))),
  );
  await act(async () => finish({ data: { lines: ['old'] } }));
  const labels = tree.root.findAllByType('Text').map(n => n.props.children);
  expect(labels).toContain('new');
  expect(labels).not.toContain('old');
  act(() => tree.unmount());
});
test('独立登录会话绑定设置页图源，失效后不能改用当前阅读图源', () => {
  const sessions = new SettingsLoginSessions(),
    reading = {},
    disabled = {},
    complete = jest.fn();
  const id = sessions.open(disabled, complete);
  expect(sessions.resolve(id, reading)).toBe(disabled);
  sessions.finish(id);
  sessions.finish(id);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(sessions.resolve(id, reading)).toBeNull();
  const other = sessions.open(disabled, complete);
  sessions.close(other);
  sessions.finish(other);
  expect(complete).toHaveBeenCalledTimes(1);
  expect(sessions.resolve(undefined, reading)).toBe(reading);
});
