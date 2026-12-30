import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { useCacheStartup } from '../src/storage/useCacheStartup';
import { imageCache } from '../src/storage/htyfCache';
jest.mock('../src/storage/htyfCache', () => ({
  imageCache: {
    pending: false,
    clearAtStartup: jest.fn(),
    checkLimit: jest.fn(),
  },
}));
global.IS_REACT_ACT_ENVIRONMENT = true;
const previous = {
  requestAnimationFrame: global.requestAnimationFrame,
  cancelAnimationFrame: global.cancelAnimationFrame,
};
const Status = 'Status';
function Probe() {
  return <Status ready={useCacheStartup()} />;
}
let tree, scheduled;
beforeEach(() => {
  scheduled = new Map();
  let sequence = 0;
  global.requestAnimationFrame = callback => {
    scheduled.set(++sequence, callback);
    return sequence;
  };
  global.cancelAnimationFrame = id => {
    scheduled.delete(id);
  };
  imageCache.pending = false;
  imageCache.clearAtStartup.mockReset().mockResolvedValue(undefined);
  imageCache.checkLimit.mockReset().mockResolvedValue(undefined);
});
afterEach(async () => {
  if (tree) await act(async () => tree.unmount());
  tree = null;
  Object.assign(global, previous);
  jest.restoreAllMocks();
});
const mount = () =>
  act(async () => {
    tree = Renderer.create(<Probe />);
  });
test('普通启动直接展示界面，仅首帧之后检查，卸载取消未执行回调', async () => {
  await mount();
  expect(tree.root.findByType(Status).props.ready).toBe(true);
  expect(imageCache.clearAtStartup).not.toHaveBeenCalled();
  expect(imageCache.checkLimit).not.toHaveBeenCalled();
  expect(scheduled.size).toBe(1);
  await act(async () => tree.unmount());
  tree = null;
  expect(scheduled.size).toBe(0);
});
test('有上次标记时先清理再渲染主界面，随后检查本轮容量', async () => {
  imageCache.pending = true;
  let finish;
  imageCache.clearAtStartup.mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  await mount();
  expect(tree.root.findByType(Status).props.ready).toBe(false);
  expect(scheduled.size).toBe(0);
  await act(async () => finish());
  expect(tree.root.findByType(Status).props.ready).toBe(true);
  expect(scheduled.size).toBe(1);
  expect(imageCache.checkLimit).not.toHaveBeenCalled();
  await act(async () => scheduled.values().next().value());
  expect(imageCache.checkLimit).toHaveBeenCalledTimes(1);
});
test('缓存目录异常时仍进入应用', async () => {
  imageCache.pending = true;
  imageCache.clearAtStartup.mockRejectedValueOnce(Error('denied'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  await mount();
  expect(warn).toHaveBeenCalled();
  expect(tree.root.findByType(Status).props.ready).toBe(true);
});
