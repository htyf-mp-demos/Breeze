import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { PluginSettingsView } from '../src/plugin/PluginSettingsView';
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('react-native', () => ({
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'ios' },
  Pressable: 'Pressable',
  TextInput: 'TextInput',
  useWindowDimensions: () => ({ width: 390, height: 844 }),
  StyleSheet: { create: x => x },
  ScrollView: 'Scroll',
  Text: 'Text',
  View: 'View',
  Switch: 'Switch',
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
test('开关图标、状态和提交使用插件返回的真实值', async () => {
  const field = { kind: 'switch', label: '原图', key: 'original', options: [] },
    onCommit = jest.fn();
  const view = (enabled, busy = false) => (
    <PluginSettingsView
      locale="en_US"
      settings={{
        sections: [{ title: '图片', fields: [field] }],
        values: { original: enabled },
        actions: [],
      }}
      busy={busy}
      onCommit={onCommit}
    />
  );
  let tree;
  await act(async () => {
    tree = Renderer.create(view(false));
  });
  const control = () => tree.root.findByType('Switch');
  expect(control().props.value).toBe(false);
  await act(async () => control().props.onValueChange(true));
  expect(onCommit).toHaveBeenCalledWith(field, true);
  await act(async () => tree.update(view(true, true)));
  expect(control().props.value).toBe(true);
  expect(control().props.disabled).toBe(true);
  expect(
    tree.root.findAllByType('Text').some(n => n.props.children === 'Enabled'),
  ).toBe(true);
  await act(async () => tree.unmount());
});

const fields = [
  {
    kind: 'select',
    key: 'sort',
    label: '排序',
    options: [
      { label: '默认', value: 1 },
      { label: '时间', value: 2 },
    ],
  },
  {
    kind: 'multiChoice',
    key: 'types',
    label: '分类',
    options: [
      { label: '小说', value: 'novel' },
      { label: '漫画', value: 'comic' },
    ],
  },
  { kind: 'password', key: 'password', label: '密码', options: [] },
  { kind: 'text', key: 'nickname', label: '昵称', options: [] },
];
async function setup() {
  let tree;
  const onCommit = jest.fn(),
    onAction = jest.fn();
  const settings = {
    sections: [{ title: '常规', fields }],
    values: {
      sort: 1,
      types: { comic: true },
      password: 'abc',
      nickname: '小明',
    },
    actions: [{ fnPath: 'refresh.user', label: '更新用户' }],
  };
  await act(async () => {
    tree = Renderer.create(
      <PluginSettingsView
        dark
        settings={settings}
        busy={false}
        onCommit={onCommit}
        onAction={onAction}
      />,
    );
  });
  const press = label =>
    act(() => {
      tree.root
        .findAllByType('Pressable')
        .find(n => n.props.accessibilityLabel === label)
        .props.onPress();
    });
  return { tree, press, onCommit, onAction };
}
test('单选只在改变时提交，保留数字类型；操作项执行原函数', async () => {
  const { tree, press, onCommit, onAction } = await setup();
  press('排序');
  press('默认');
  expect(onCommit).not.toHaveBeenCalled();
  press('排序');
  press('时间');
  expect(onCommit).toHaveBeenCalledWith(fields[0], 2);
  expect(tree.root.findAllByType('Overlay')).toHaveLength(0);
  press('更新用户');
  expect(onAction).toHaveBeenCalledWith('refresh.user');
  act(() => tree.unmount());
});
test('多选弹窗在保存前不提交，取消后重新打开恢复原值', async () => {
  const { tree, press, onCommit } = await setup();
  press('分类');
  press('小说');
  press('取消');
  expect(onCommit).not.toHaveBeenCalled();
  press('分类');
  const checked = tree.root
    .findAllByType('Pressable')
    .filter(n => n.props.accessibilityRole === 'checkbox')
    .map(n => n.props.accessibilityState.checked);
  expect(checked).toEqual([false, true]);
  press('小说');
  press('保存');
  expect(onCommit).toHaveBeenCalledWith(fields[1], ['comic', 'novel']);
  act(() => tree.unmount());
});
test('密码行只显示掩码，关闭丢弃草稿，键盘提交保留原始文本', async () => {
  const { tree, press, onCommit } = await setup();
  const labels = tree.root.findAllByType('Text').map(n => n.props.children);
  expect(labels).toContain('******');
  expect(labels).not.toContain('abc');
  expect(tree.root.findAllByType('TextInput')).toHaveLength(0);
  press('密码');
  expect(tree.root.findByType('TextInput').props.secureTextEntry).toBe(true);
  act(() => tree.root.findByType('TextInput').props.onChangeText('new'));
  act(() => tree.root.findByType('Overlay').props.onRequestClose());
  expect(onCommit).not.toHaveBeenCalled();
  press('昵称');
  act(() =>
    tree.root
      .findByType('TextInput')
      .props.onSubmitEditing({ nativeEvent: { text: ' 123 ' } }),
  );
  expect(onCommit).toHaveBeenCalledWith(fields[3], ' 123 ');
  act(() => tree.unmount());
});
