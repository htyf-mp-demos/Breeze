import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { SearchSubscriptionReminder } from '../src/plugin/SearchSubscriptionReminder';
jest.mock('../src/ui/InTreeOverlay', () => ({ InTreeOverlay: 'Overlay' }));
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => {
  jest.useRealTimers();
});
test('首次提醒等待五秒，关闭不跳过，下次确认成功才免倒计时', () => {
  jest.useFakeTimers();
  let tree, value;
  const storage = {
    getString: () => value,
    set: jest.fn((key, v) => {
      value = v;
    }),
  };
  const onConfirm = jest.fn(),
    onCancel = jest.fn();
  const open = () =>
    act(() => {
      tree = Renderer.create(
        <SearchSubscriptionReminder
          storage={storage}
          english
          dark
          onConfirm={onConfirm}
          onCancel={onCancel}
        />,
      );
    });
  const button = () => tree.root.findByProps({ accessibilityLabel: 'Confirm' });
  open();
  act(() => {
    jest.advanceTimersByTime(4999);
  });
  expect(button().props.disabled).toBe(true);
  act(() => button().props.onPress());
  expect(onConfirm).not.toHaveBeenCalled();
  act(() => tree.root.findByType('Overlay').props.onRequestClose());
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(storage.set).not.toHaveBeenCalled();
  act(() => tree.unmount());
  open();
  expect(button().props.disabled).toBe(true);
  act(() => {
    jest.advanceTimersByTime(5000);
  });
  expect(button().props.disabled).toBe(false);
  act(() => {
    button().props.onPress();
    button().props.onPress();
  });
  expect(onConfirm).toHaveBeenCalledTimes(1);
  expect(storage.set).toHaveBeenCalledTimes(1);
  act(() => tree.unmount());
  open();
  expect(button().props.disabled).toBe(false);
  act(() => tree.unmount());
});
