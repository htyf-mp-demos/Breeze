import { scheduleStartupChecks } from '../src/reader/startupChecks';
beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});
function setup() {
  return {
    follow: jest.fn(async () => {}),
    enabled: jest.fn(() => true),
    subscriptions: jest.fn(async () => {}),
    report: jest.fn(),
  };
}
test('启动满一分钟仅依次执行一次，漫画检查异常时仍检查搜索订阅', async () => {
  const checks = setup();
  checks.follow.mockRejectedValueOnce(Error('offline'));
  const stop = scheduleStartupChecks(checks);
  await jest.advanceTimersByTimeAsync(59999);
  expect(checks.follow).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(120001);
  expect(checks.follow).toHaveBeenCalledTimes(1);
  expect(checks.report).toHaveBeenCalledTimes(1);
  expect(checks.subscriptions).toHaveBeenCalledTimes(1);
  stop();
});
test('等待追更完成期间关闭开关，不启动订阅巡检', async () => {
  const checks = setup();
  checks.follow.mockImplementation(async () => {
    checks.enabled.mockReturnValue(false);
  });
  const stop = scheduleStartupChecks(checks);
  await jest.advanceTimersByTimeAsync(60000);
  expect(checks.subscriptions).not.toHaveBeenCalled();
  stop();
});
test('卸载时中止已启动任务，跳过后续请求', async () => {
  const checks = setup();
  let finish;
  checks.follow.mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  const stop = scheduleStartupChecks(checks);
  await jest.advanceTimersByTimeAsync(60000);
  stop();
  finish();
  await Promise.resolve();
  expect(checks.follow.mock.calls[0][0].aborted).toBe(true);
  expect(checks.subscriptions).not.toHaveBeenCalled();
});
