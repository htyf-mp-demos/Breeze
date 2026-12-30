import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { FolderOrderDialog } from '../src/reader/FolderOrderDialog';

jest.mock('react-native', () => ({
  Pressable: 'Pressable',
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  useWindowDimensions: () => ({ height: 820 }),
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('../src/ui/InTreeOverlay', () => ({
  InTreeOverlay: ({ children }) => children,
}));
global.IS_REACT_ACT_ENVIRONMENT = true;

test('排序的拖动和置顶只改草稿，取消不保存，恢复默认传 null', async () => {
  const apply = jest.fn(),
    close = jest.fn();
  const rows = ['A', 'B', 'C'].map(id => ({
    id,
    name: id,
    custom: false,
    count: 0,
  }));
  let tree;
  await act(async () => {
    tree = TestRenderer.create(
      <FolderOrderDialog
        options={{ apply, rows, path: '', english: false }}
        dark={false}
        close={close}
      />,
    );
  });
  const button = label =>
    tree.root
      .findAllByType('Pressable')
      .find(node => node.props.accessibilityLabel === label);
  expect(button('恢复默认').props.disabled).toBe(true);
  await act(async () => button('置顶C').props.onPress());
  expect(apply).not.toHaveBeenCalled();
  await act(async () => button('取消').props.onPress());
  expect(close).toHaveBeenCalledTimes(1);
  expect(apply).not.toHaveBeenCalled();
  const handle = tree.root
    .findAllByType('View')
    .find(node => node.props.accessibilityLabel === 'C');
  await act(async () =>
    handle.props.onResponderGrant({ nativeEvent: { pageY: 10 } }),
  );
  await act(async () =>
    tree.root
      .findByType('ScrollView')
      .props.onTouchMove({ nativeEvent: { pageY: 78 } }),
  );
  await act(async () => handle.props.onResponderRelease());
  await act(async () => button('应用').props.onPress());
  expect(apply).toHaveBeenCalledWith(['A', 'C', 'B']);
  await act(async () => button('恢复默认').props.onPress());
  expect(apply).toHaveBeenLastCalledWith(null);
  await act(async () => tree.unmount());
});
