import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { DiscoverHeader } from '../src/plugin/DiscoverHeader';

jest.mock('react-native', () => {
  const React = require('react'),
    c = name =>
      React.forwardRef(({ children, ...props }, ref) =>
        React.createElement(name, { ...props, ref }, children),
      );
  return {
    View: c('View'),
    Text: c('Text'),
    Pressable: c('Pressable'),
    useWindowDimensions: () => ({ width: 402, height: 874 }),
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
jest.mock('@htyf-mp/js-sdk', () => ({
  __esModule: true,
  default: {
    getMenuButtonBoundingClientRect: () => ({
      left: 306,
      right: 390,
      top: 72,
      bottom: 102,
    }),
  },
}));
global.IS_REACT_ACT_ENVIRONMENT = true;

test('标题栏避让胶囊，排序和搜索具有独立触摸区', async () => {
  let x = 0,
    tree;
  const order = jest.fn(),
    search = jest.fn(),
    page = active => (
      <DiscoverHeader active={active} onOrder={order} onSearch={search} />
    );
  await act(async () => {
    tree = TestRenderer.create(page(true), {
      createNodeMock: () => ({
        measureInWindow: callback => callback(x, 62, 402, 52),
      }),
    });
  });
  const row = () =>
    tree.root.findAllByType('View').find(node => node.props.onLayout);
  await act(async () => row().props.onLayout());
  expect(row().props.style.paddingRight).toBe(104);
  const buttons = tree.root.findAllByType('Pressable');
  expect(buttons.map(item => item.props.accessibilityLabel)).toEqual([
    '搜索',
    '自定义插件顺序',
  ]);
  expect(buttons.every(item => item.props.style.width === 44)).toBe(true);
  await act(async () => buttons[0].props.onPress());
  expect(search).toHaveBeenCalledTimes(1);
  expect(order).not.toHaveBeenCalled();
  await act(async () => buttons[1].props.onPress());
  expect(order).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledTimes(1);
  await act(async () => tree.update(page(false)));
  x = -100;
  await act(async () => tree.update(page(true)));
  await act(async () => row().props.onLayout());
  expect(row().props.style.paddingRight).toBe(104);
  await act(async () => tree.unmount());
});
