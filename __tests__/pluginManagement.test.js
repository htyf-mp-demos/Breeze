import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { PluginManagement } from '../src/plugin/PluginManagement';
import {
  readPluginDebug,
  writePluginDebug,
  resolveDebugBundle,
} from '../src/plugin/pluginDebug';
import {
  PluginRegistry,
  installPluginScript,
  installPluginFromUrl,
} from '../src/plugin/pluginRegistry';
import { PluginWarmup } from '../src/plugin/pluginWarmup';
import { Buffer } from 'buffer';
jest.mock('react-native', () => ({
  Text: 'Text',
  View: 'View',
  TextInput: 'TextInput',
  Pressable: 'Pressable',
  Switch: 'Switch',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  Platform: { OS: 'ios' },
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
global.IS_REACT_ACT_ENVIRONMENT = true;
const item = {
  id: 'books',
  name: 'Books',
  version: '1',
  bundle: 'original',
  sourceUrl: '',
  enabled: false,
};
const config = { enabled: true, url: 'http://localhost:9000/plugin.cjs' };
const reply = async () => ({
  ok: true,
  arrayBuffer: async () => Buffer.from('debug script'),
});
function setup() {
  const values = new Map();
  const storage = {
    getString: k => values.get(k),
    set: (k, v) => values.set(k, v),
  };
  const registry = new PluginRegistry(storage);
  registry.save(item);
  const opts = {
    registry,
    inspect: jest.fn(async () => ({ uuid: 'books', version: '2' })),
    expected: item,
    builtinIds: [],
    bundle: 'next',
    sourceUrl: '',
  };
  const resolve = {
    storage,
    id: item.id,
    bundle: item.bundle,
    inspect: opts.inspect,
    fetchImpl: jest.fn(reply),
    report: jest.fn(),
  };
  return { storage, registry, opts, resolve };
}
test('手动替换要求同一 UUID，旧实例被删除或换包后不能提交', async () => {
  const { registry, opts } = setup();
  await expect(
    installPluginScript({ ...opts, inspect: async () => ({ uuid: 'other' }) }),
  ).rejects.toThrow('ID');
  expect(registry.list()).toEqual([item]);
  await expect(
    installPluginScript({ ...opts, isCurrent: () => false }),
  ).rejects.toThrow('取消');
  registry.save({ ...item, bundle: 'newer' }, true);
  await expect(installPluginScript(opts)).rejects.toThrow('变更');
  expect(registry.get(item.id).bundle).toBe('newer');
  registry.remove(item.id);
  await expect(installPluginScript(opts)).rejects.toThrow('删除');
  expect(registry.list()).toHaveLength(0);
});
test('网络重装恢复启用、保持调试配置和顺序，普通安装仍拒绝重复', async () => {
  const { registry, storage, opts } = setup();
  registry.save({ ...item, id: 'another' });
  registry.reorder(['another', 'books']);
  writePluginDebug(storage, item.id, config);
  const result = await installPluginFromUrl({
    ...opts,
    url: 'https://example.test/a.cjs',
    fetchImpl: reply,
  });
  expect(result).toMatchObject({
    id: 'books',
    version: '2',
    enabled: true,
    bundle: 'debug script',
  });
  expect(registry.list().map(p => p.id)).toEqual(['another', 'books']);
  expect(readPluginDebug(storage, item.id)).toEqual(config);
  await expect(
    installPluginScript({ ...opts, expected: undefined }),
  ).rejects.toThrow('已存在');
  registry.remove(item.id);
  expect(readPluginDebug(storage, item.id)).toEqual({
    enabled: false,
    url: '',
  });
});
test('调试脚本只在启用且地址非空时读取，永不覆盖本地版本', async () => {
  const { registry, storage, resolve } = setup();
  expect(await resolveDebugBundle(resolve)).toBe('original');
  writePluginDebug(storage, item.id, { ...config, enabled: false });
  expect(await resolveDebugBundle(resolve)).toBe('original');
  expect(resolve.fetchImpl).not.toHaveBeenCalled();
  writePluginDebug(storage, item.id, {
    enabled: true,
    url: ' ' + config.url + ' ',
  });
  expect(await resolveDebugBundle(resolve)).toBe('debug script');
  expect(resolve.inspect).toHaveBeenCalledTimes(1);
  expect(registry.get(item.id)).toEqual(item);
  expect(() =>
    writePluginDebug(storage, item.id, {
      enabled: true,
      url: 'file:///private',
    }),
  ).toThrow('HTTP');
  expect(readPluginDebug(storage, item.id)).toEqual(config);
});
test('下载失败、空脚本、身份不匹配和配置变更都回退，取消不会触发本地初始化', async () => {
  const { storage, resolve } = setup();
  writePluginDebug(storage, item.id, config);
  for (const overrides of [
    { fetchImpl: async () => ({ ok: false, status: 404 }) },
    {
      fetchImpl: async () => ({
        ok: true,
        arrayBuffer: async () => Buffer.from(''),
      }),
    },
    { inspect: async () => ({ uuid: 'wrong' }) },
    { timeoutMs: 5, fetchImpl: async () => new Promise(() => {}) },
  ])
    expect(await resolveDebugBundle({ ...resolve, ...overrides })).toBe(
      'original',
    );
  expect(resolve.report).toHaveBeenCalledTimes(4);
  expect(
    await resolveDebugBundle({
      ...resolve,
      inspect: async () => {
        writePluginDebug(storage, item.id, {
          ...config,
          url: config.url + '2',
        });
        return { uuid: item.id };
      },
    }),
  ).toBe('original');
  const controller = new AbortController();
  await expect(
    resolveDebugBundle({
      ...resolve,
      signal: controller.signal,
      fetchImpl: async () => {
        controller.abort();
        return reply();
      },
    }),
  ).rejects.toThrow('取消');
});
test('调试变更使相同本地脚本的旧预热实例失效', async () => {
  const dispose = jest.fn(),
    open = jest.fn(async () => ({ dispose }));
  const warm = new PluginWarmup(open, jest.fn());
  const items = [{ ...item, enabled: true }];
  warm.sync(items, '');
  await Promise.resolve();
  warm.invalidate(item.id);
  warm.sync(items, '');
  const instance = await warm.take(
    item.id,
    item.bundle,
    new AbortController().signal,
  );
  expect(instance).toBeDefined();
  expect(open).toHaveBeenCalledTimes(2);
  expect(dispose).toHaveBeenCalledTimes(1);
  instance.dispose();
  warm.dispose();
});
async function render(extra = {}) {
  const props = {
    item,
    debug: config,
    busy: false,
    dark: false,
    english: false,
    saveDebug: jest.fn(),
    update: jest.fn(async () => item),
    onChanged: jest.fn(),
    ...extra,
  };
  let tree;
  await act(async () => {
    tree = Renderer.create(<PluginManagement {...props} />);
  });
  const press = label =>
    act(async () => {
      tree.root.findByProps({ accessibilityLabel: label }).props.onPress();
    });
  const edit = value =>
    act(async () =>
      tree.root.findByType('TextInput').props.onChangeText(value),
    );
  const close = () => act(async () => tree.unmount());
  return { tree, press, edit, close, ...props };
}
test('调试地址取消不保存，提交去掉首尾空格，关闭开关保留地址', async () => {
  const { tree, press, edit, saveDebug, onChanged, close } = await render();
  await press('调试地址');
  await edit('discard');
  await press('取消');
  expect(saveDebug).not.toHaveBeenCalled();
  await press('调试地址');
  expect(tree.root.findByType('TextInput').props.value).toBe(config.url);
  await edit(' https://example.test/b.js ');
  await press('保存');
  expect(saveDebug).toHaveBeenCalledWith({
    enabled: true,
    url: 'https://example.test/b.js',
  });
  expect(onChanged).toHaveBeenCalledWith('插件调试配置已更新', true);
  await act(async () =>
    tree.root.findByType('Switch').props.onValueChange(false),
  );
  expect(saveDebug).toHaveBeenLastCalledWith({ ...config, enabled: false });
  await close();
});
test('两种更新入口、地址校验、文件选择取消与重装成功', async () => {
  const { tree, press, edit, update, onChanged, close } = await render();
  update.mockResolvedValueOnce(null);
  await press('更新');
  await press('从本地安装');
  expect(update).toHaveBeenCalledWith(null, expect.any(Function));
  expect(onChanged).not.toHaveBeenCalled();
  await press('更新');
  await press('从网络安装');
  await press('开始安装');
  expect(
    tree.root.findByProps({ accessibilityRole: 'alert' }).props.children,
  ).toBe('URL 不能为空');
  await edit(' https://example.test/new.js  ');
  await press('开始安装');
  expect(update).toHaveBeenLastCalledWith(
    'https://example.test/new.js',
    expect.any(Function),
  );
  expect(onChanged).toHaveBeenCalledWith('更新成功', true);
  await close();
  expect(update.mock.calls[1][1]()).toBe(false);
});
test('删除须再次确认，取消不修改，失败保留错误提示', async () => {
  const remove = jest.fn(async () => {
    throw Error('cleanup');
  });
  const { tree, press, close } = await render({ remove });
  await press('删除插件');
  await press('取消');
  expect(remove).not.toHaveBeenCalled();
  await press('删除插件');
  await press('确认');
  expect(remove).toHaveBeenCalledTimes(1);
  expect(
    tree.root.findByProps({ accessibilityRole: 'alert' }).props.children,
  ).toBe('cleanup');
  await close();
});
