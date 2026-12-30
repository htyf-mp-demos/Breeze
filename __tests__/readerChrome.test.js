import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { ReaderChrome } from '../src/reader/ReaderChrome';
const listeners = new Map();
const mockNavigation = {
  isFocused: () => true,
  addListener: (key, listener) => {
    listeners.set(key, listener);
    return () => listeners.delete(key);
  },
};
const mockTiming = jest.fn(() => ({ start: jest.fn(), stop: jest.fn() }));
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => mockNavigation,
}));
jest.mock('@htyf-mp/js-sdk', () => ({
  getMenuButtonBoundingClientRect: () => ({
    left: 300,
    right: 380,
    top: 40,
    bottom: 75,
  }),
}));
jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: 'Svg',
  Path: 'Path',
}));
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
  useWindowDimensions: () => ({ width: 390, height: 844 }),
  Animated: {
    View: 'AnimatedView',
    Value: class {
      setValue() {}
      interpolate(config) {
        return config;
      }
    },
    timing: (...args) => mockTiming(...args),
  },
  Easing: { out: x => x, cubic: () => {} },
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
const hide = jest.fn();
const render = (props = {}) => (
  <ReaderChrome
    visible
    title="Long chapter title"
    windowTop={35}
    topInset={0}
    leftInset={0}
    rightInset={0}
    english
    onHide={hide}
    {...props}
  >
    <Actions />
  </ReaderChrome>
);
function Actions() {
  return null;
}
let tree;
const bars = () => tree.root.findAllByType('AnimatedView');
const tick = ms =>
  act(() => {
    jest.advanceTimersByTime(ms);
  });
const frame = global.requestAnimationFrame,
  cancelFrame = global.cancelAnimationFrame;
beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  global.requestAnimationFrame = fn => setTimeout(fn, 16);
  global.cancelAnimationFrame = clearTimeout;
  act(() => {
    tree = Renderer.create(render());
  });
});
afterEach(() => {
  act(() => tree.unmount());
  expect(listeners.size).toBe(0);
  jest.useRealTimers();
  global.requestAnimationFrame = frame;
  global.cancelAnimationFrame = cancelFrame;
});
test('首帧之后延迟 300ms，标题可横向滚动并避让宿主胶囊', () => {
  expect(tree.root.findByType('ScrollView').props.horizontal).toBe(true);
  expect(tree.root.findAllByType('View')[0].props.style.paddingRight).toBe(98);
  tick(315);
  expect(hide).not.toHaveBeenCalled();
  tick(1);
  expect(hide).toHaveBeenCalledTimes(1);
});
test('转场开始会清除已排的延迟，结束后只触发一次', () => {
  tick(50);
  listeners.get('transitionStart')({ data: { closing: false } });
  tick(500);
  listeners.get('transitionEnd')({ data: { closing: false } });
  tick(299);
  expect(hide).not.toHaveBeenCalled();
  tick(1);
  listeners.get('transitionEnd')({ data: { closing: false } });
  tick(500);
  expect(hide).toHaveBeenCalledTimes(1);
});
test.each(['touch', 'blur', 'covered', 'toggle'])(
  '手动干预或失焦后不重启自动收起 %s',
  kind => {
    tick(30);
    if (kind === 'touch') bars()[1].props.onTouchStart();
    else if (kind === 'blur') listeners.get('blur')();
    else {
      act(() =>
        tree.update(
          render(kind === 'covered' ? { covered: true } : { visible: false }),
        ),
      );
      act(() => tree.update(render()));
    }
    tick(500);
    expect(hide).not.toHaveBeenCalled();
  },
);
test('上下栏分时滑动，隐藏后保留进度控件且不截获触摸，墨水屏立即切换', () => {
  act(() =>
    bars().forEach(x =>
      x.props.onLayout({ nativeEvent: { layout: { height: 80 } } }),
    ),
  );
  mockTiming.mockClear();
  act(() => tree.update(render({ visible: false })));
  expect(mockTiming.mock.calls.map(([, config]) => config.duration)).toEqual([
    320, 300,
  ]);
  expect(bars().map(x => x.props.pointerEvents)).toEqual(['none', 'none']);
  expect(tree.root.findAllByType(Actions)).toHaveLength(1);
  mockTiming.mockClear();
  act(() => tree.update(render({ instant: true })));
  expect(mockTiming).not.toHaveBeenCalled();
  expect(bars()[0].props.pointerEvents).toBe('box-none');
});
