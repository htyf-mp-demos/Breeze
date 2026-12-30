import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import { FontProvider, Text, TextInput } from '../src/ui/AppText';
import { FontSettingsScreen } from '../src/settings/FontSettingsScreen';
import {
  createFontProfile,
  fontKey,
  familyFor,
  weights,
} from '../src/settings/fontProfile';
jest.mock('react-native', () => ({
  StyleSheet: {
    flatten: s =>
      Array.isArray(s) ? Object.assign({}, ...s.flat(Infinity)) : s,
  },
  Text: 'NativeText',
  TextInput: 'NativeInput',
  View: 'View',
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  StatusBar: { setBarStyle: jest.fn() },
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('../src/storage/storage', () => ({
  breezeStorage: { getString: jest.fn() },
}));
jest.mock('@gorhom/bottom-sheet', () => ({}));
jest.mock('../src/ui/InTreeOverlay', () => ({}));
jest.mock('../src/ui/SheetBackdrop', () => ({}));
jest.mock('../src/ui/useSheetDismiss', () => ({}));
global.IS_REACT_ACT_ENVIRONMENT = true;
function setup() {
  let n = 0;
  const files = new Map(),
    values = new Map();
  const port = {
    storage: {
      getString: k => values.get(k),
      set: jest.fn((k, v) => values.set(k, v)),
    },
    directory: () => '/app/fonts',
    id: () => '10000000-0000-0000-0000-' + String(++n).padStart(12, '0'),
    pick: jest.fn(async () => ({
      uri: 'content://external',
      name: '你好.TTF',
    })),
    copy: jest.fn(async (uri, path) => files.set(path, uri)),
    load: jest.fn(async (family, path) => {
      if (!files.has(path)) throw Error('missing');
    }),
    remove: jest.fn(async path => files.delete(path)),
  };
  return { port, values, files, fonts: createFontProfile(port) };
}
test('字重独立、默认回退、重启恢复、单项清除与清空', async () => {
  const { fonts, files, port, values } = setup();
  await fonts.choose(600);
  expect(familyFor(fonts.snapshot(), 'bold')).toBeUndefined();
  await fonts.choose(400);
  const saved = fonts.snapshot();
  expect(familyFor(saved, '600')).toBe(saved[600].family);
  expect(familyFor(saved, 'bold')).toBe(saved[400].family);
  expect(familyFor(saved)).toBe(saved[400].family);
  const next = createFontProfile(port);
  await next.init();
  expect(next.snapshot()).toEqual(saved);
  await next.clear(600);
  expect(files.size).toBe(1);
  expect(familyFor(next.snapshot(), 600)).toBe(saved[400].family);
  await next.clear();
  expect(files.size).toBe(0);
  expect(values.get(fontKey)).toBe('{}');
});
test('取消选取、非法路径、加载或持久化失败均保留原文件', async () => {
  const { fonts, files, port } = setup();
  await fonts.choose(400);
  const old = fonts.snapshot()[400];
  port.pick.mockResolvedValueOnce(null);
  expect(await fonts.choose(400)).toBe(false);
  for (const name of ['bad.zip', '../../secret.ttf', 'foo\\bar.ttf']) {
    port.pick.mockResolvedValueOnce({ uri: 'test', name });
    await expect(fonts.choose(400)).rejects.toThrow();
  }
  expect(port.copy).toHaveBeenCalledTimes(1);
  port.load.mockRejectedValueOnce(Error('invalid font'));
  await expect(fonts.choose(400)).rejects.toThrow('invalid font');
  port.storage.set.mockImplementationOnce(() => {
    throw Error('full');
  });
  await expect(fonts.choose(400)).rejects.toThrow('full');
  expect(Array.from(files.keys())).toEqual([old.path]);
  expect(fonts.snapshot()[400]).toBe(old);
  await fonts.choose(400);
  expect(files.has(old.path)).toBe(false);
  expect(fonts.snapshot()[400].family).not.toEqual(old.family);
});
test('缺失文件不妨碍其他字重加载，配置不可指定任意删除路径', async () => {
  const { files, fonts, values, port } = setup();
  await Promise.all(weights.map(w => fonts.choose(w)));
  const saved = JSON.parse(values.get(fontKey));
  saved[100].id = '../../outside';
  values.set(fontKey, JSON.stringify(saved));
  files.delete(fonts.snapshot()[500].path);
  const restored = createFontProfile(port);
  await restored.init();
  expect(Object.keys(restored.snapshot())).toHaveLength(7);
  expect(familyFor(restored.snapshot(), 500)).toBe(
    restored.snapshot()[400].family,
  );
  await restored.clear();
  for (const [path] of port.remove.mock.calls)
    expect(path).toMatch(/^\/app\/fonts\/w\d{3}_[0-9a-f-]+\.ttf$/);
});
test('九档预览、正文、输入框和独立字体实时更新', async () => {
  const { fonts } = setup();
  let tree;
  await act(async () => {
    tree = Renderer.create(
      <FontProvider fonts={fonts}>
        <FontSettingsScreen
          fonts={fonts}
          dark={false}
          focused
          english
          onBack={() => {}}
          header={(name, tools) => <>{tools}</>}
        />
        <Text style={{ fontWeight: 'bold' }}>title</Text>
        <TextInput testID="input" style={{ fontWeight: '600' }} />
        <Text style={{ fontFamily: 'Clock' }}>clock</Text>
      </FontProvider>,
    );
  });
  const buttons = () => tree.root.findAllByType('Pressable');
  const press = label =>
    act(async () => {
      await buttons()
        .find(x => x.props.accessibilityLabel === label)
        .props.onPress();
    });
  const textStyle = label =>
    StyleSheet.flatten(
      tree.root
        .findAllByType('NativeText')
        .find(x => x.props.children === label).props.style,
    );
  expect(
    buttons().filter(x => x.props.accessibilityLabel.startsWith('Select File')),
  ).toHaveLength(9);
  await press('Select File w400');
  const regular = fonts.snapshot()[400].family;
  expect(textStyle('title').fontFamily).toBe(regular);
  expect(textStyle('clock').fontFamily).toBe('Clock');
  await press('Select File w700');
  expect(textStyle('title').fontFamily).toBe(fonts.snapshot()[700].family);
  expect(
    StyleSheet.flatten(tree.root.findByType('NativeInput').props.style)
      .fontFamily,
  ).toBe(regular);
  await press('Clear w700');
  expect(textStyle('title').fontFamily).toBe(regular);
  await press('Clear');
  expect(textStyle('title')).toEqual({ fontWeight: 'bold' });
  await act(async () => tree.unmount());
});
