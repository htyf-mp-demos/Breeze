import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { ShelfFolderMenu } from '../src/reader/ShelfFolderMenu';
jest.mock('react-native', () => {
  const React = require('react');
  const c =
    name =>
    ({ children, ...props }) =>
      React.createElement(name, props, children);
  return {
    Animated: {
      View: c('AnimatedView'),
      Value: class {
        stopAnimation() {}
        setValue() {}
        interpolate() {
          return 1;
        }
      },
      timing: jest.fn(() => ({
        start: callback => callback?.({ finished: true }),
      })),
    },
    Dimensions: {
      get: () => ({ width: 390, height: 844 }),
      addEventListener: () => ({ remove: () => {} }),
    },
    Easing: { in: () => null, out: () => null },
    ScrollView: c('ScrollView'),
    Modal: ({ visible, children }) =>
      visible ? React.createElement('Modal', null, children) : null,
    Pressable: c('Pressable'),
    Text: c('Text'),
    TextInput: c('TextInput'),
    View: c('View'),
  };
});
jest.mock('react-native-svg', () => {
  const React = require('react');
  return {
    __esModule: true,
    default: ({ children, ...props }) =>
      React.createElement('Svg', props, children),
    Path: props => React.createElement('Path', props),
  };
});
global.IS_REACT_ACT_ENVIRONMENT = true;
test('菜单可进入多选并通过弹窗创建非空文件夹', async () => {
  const onMulti = jest.fn(),
    onCreate = jest.fn();
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <ShelfFolderMenu
        onMulti={onMulti}
        onCreate={onCreate}
        onError={() => {}}
      />,
    );
  });
  const press = label =>
    tree.root
      .findAllByType('Pressable')
      .find(x => x.props.accessibilityLabel === label)
      .props.onPress();
  await act(async () => press('打开书架菜单'));
  await act(async () => press('多选'));
  expect(onMulti).toHaveBeenCalledTimes(1);
  await act(async () => press('打开书架菜单'));
  await act(async () => press('新建文件夹'));
  await act(async () => press('确认新建'));
  expect(onCreate).not.toHaveBeenCalled();
  await act(async () =>
    tree.root.findByType('BottomSheetTextInput').props.onChangeText('  漫画  '),
  );
  await act(async () => press('确认新建'));
  expect(onCreate).toHaveBeenCalledWith('漫画');
  expect(
    tree.root
      .findAllByType('View')
      .filter(item => item.props.testID === 'in-tree-overlay'),
  ).toHaveLength(0);
  await act(async () => tree.unmount());
});
test('创建失败保留弹窗并显示错误', async () => {
  const onError = jest.fn();
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <ShelfFolderMenu
        onMulti={() => {}}
        onCreate={() => {
          throw Error('重名');
        }}
        onError={onError}
      />,
    );
  });
  const press = label =>
    tree.root
      .findAllByType('Pressable')
      .find(x => x.props.accessibilityLabel === label)
      .props.onPress();
  await act(async () => press('打开书架菜单'));
  await act(async () => press('新建文件夹'));
  await act(async () =>
    tree.root.findByType('BottomSheetTextInput').props.onChangeText('漫画'),
  );
  await act(async () => press('确认新建'));
  expect(onError).toHaveBeenCalledWith('重名');
  expect(
    tree.root
      .findAllByType('View')
      .filter(item => item.props.testID === 'in-tree-overlay'),
  ).toHaveLength(1);
  await act(async () => tree.unmount());
});
test('下载菜单调用导入入口并关闭菜单', async () => {
  const onImport = jest.fn();
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <ShelfFolderMenu
        onMulti={() => {}}
        onCreate={() => {}}
        onError={() => {}}
        onImport={onImport}
      />,
    );
  });
  const press = label =>
    tree.root
      .findAllByType('Pressable')
      .find(x => x.props.accessibilityLabel === label)
      .props.onPress();
  await act(async () => press('打开书架菜单'));
  await act(async () => press('导入漫画'));
  expect(onImport).toHaveBeenCalledTimes(1);
  expect(
    tree.root
      .findAllByType('Pressable')
      .some(x => x.props.accessibilityLabel === '导入漫画'),
  ).toBe(false);
  await act(async () => tree.unmount());
});

test('平铺下载菜单隐藏文件夹入口，外部导入先显示格式，取消不启动选择器', async () => {
  const onImport = jest.fn(),
    onExternalImport = jest.fn();
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <ShelfFolderMenu
        flat
        instant
        leftHand
        onMulti={jest.fn()}
        onCreate={jest.fn()}
        onError={jest.fn()}
        onImport={onImport}
        onExternalImport={onExternalImport}
      />,
    );
  });
  const labels = () =>
    tree.root.findAllByType('Pressable').map(n => n.props.accessibilityLabel);
  const press = label =>
    act(async () =>
      tree.root
        .findAllByType('Pressable')
        .find(n => n.props.accessibilityLabel === label)
        .props.onPress(),
    );
  await press('打开书架菜单');
  expect(labels()).not.toContain('新建文件夹');
  expect(labels().indexOf('导入外部漫画')).toBeLessThan(
    labels().indexOf('导入漫画'),
  );
  await press('导入外部漫画');
  await press('取消');
  expect(onExternalImport).not.toHaveBeenCalled();
  await press('打开书架菜单');
  await press('导入外部漫画');
  await press('选择压缩包');
  expect(onExternalImport).toHaveBeenCalledTimes(1);
  expect(onImport).not.toHaveBeenCalled();
  await act(async () => tree.unmount());
});

test('左手模式按触发按钮边缘打开菜单，关闭时反向缩放，帮助不触发创建', async () => {
  const { Animated } = require('react-native');
  Animated.timing.mockClear();
  let tree;
  const create = jest.fn();
  await act(async () => {
    tree = TestRenderer.create(
      <ShelfFolderMenu
        leftHand
        english
        onCreate={create}
        onMulti={jest.fn()}
        onError={jest.fn()}
      />,
      {
        createNodeMock: () => ({ measureInWindow: fn => fn(24, 640, 104, 44) }),
      },
    );
  });
  const press = label =>
    act(async () =>
      tree.root
        .findAllByType('Pressable')
        .find(n => n.props.accessibilityLabel === label)
        .props.onPress(),
    );
  await press('Open shelf menu');
  expect(
    tree.root
      .findAllByType('View')
      .some(v => v.props.style?.left === 24 && v.props.style?.bottom === 160),
  ).toBe(true);
  await press('Close shelf menu');
  expect(Animated.timing.mock.calls.map(args => args[1].duration)).toEqual([
    160, 110,
  ]);
  await press('Open shelf menu');
  await press('Help');
  expect(
    tree.root
      .findAllByType('Text')
      .some(node => node.props.children === 'Bookshelf hints'),
  ).toBe(true);
  expect(create).not.toHaveBeenCalled();
  await act(async () => tree.unmount());
});
