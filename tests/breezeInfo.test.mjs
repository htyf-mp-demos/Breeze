import test from 'node:test';
import assert from 'node:assert/strict';
import { releases, contributors, latestTag } from '../src/ui/breezeInfo.ts';
import { readFileSync } from 'node:fs';
const catalog = JSON.parse(
  readFileSync(new URL('../src/ui/infoMessages.json', import.meta.url)),
);
const response = data => ({ ok: true, json: async () => data });
const signal = () => new AbortController().signal;
test('中英文文案键、占位符和声明段落保持一致', () => {
  function shape(x) {
    if (typeof x === 'string') return (x.match(/\$\w+/g) || []).sort();
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)]));
  }
  assert.deepEqual(shape(catalog.en_US), shape(catalog.zh_CN));
  for (const language of Object.values(catalog)) {
    assert.equal(
      Object.keys(language.about).filter(x =>
        /^disclaimerItem\dContent$/.test(x),
      ).length,
      8,
    );
    assert.match(language.faqMarkdown, /WebDAV/);
  }
});
test('日志代理返回异常正文后直连同一页，保留附件', async t => {
  const item = {
    tag_name: 'v3.2.0',
    html_url: 'https://github.com/',
    published_at: '2026-03-01',
    body: 'notes',
    assets: [
      {
        name: 'a.zip',
        browser_download_url: 'https://github.com/a.zip',
        size: 1024,
      },
    ],
  };
  const urls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    urls.push(url);
    return response(urls.length === 1 ? '<html>' : [item]);
  });
  assert.deepEqual(await releases(3, signal()), [item]);
  assert.equal(urls.length, 2);
  for (const url of urls)
    assert.ok(
      url.endsWith(
        '/repos/breeze-project-org/Breeze/releases?page=3&per_page=20',
      ),
    );
  assert.ok(urls[1].startsWith('https://api.github.com/'));
});
test('取消请求后不再请求下一镜像', async t => {
  const controller = new AbortController();
  const fetcher = t.mock.method(globalThis, 'fetch', async () => {
    controller.abort();
    throw Error('offline');
  });
  await assert.rejects(contributors(controller.signal), /offline/);
  assert.equal(fetcher.mock.calls.length, 1);
});
test('贡献者失败时尝试四个镜像和直连，空数组有效', async t => {
  const fetcher = t.mock.method(globalThis, 'fetch', async url =>
    url.startsWith('https://api.github.com/')
      ? response([])
      : { ok: false, status: 503 },
  );
  assert.deepEqual(await contributors(signal()), []);
  assert.equal(fetcher.mock.calls.length, 5);
});
test('不将宿主资源版本误报为上游新版本', async t => {
  let version = 'v3.1.5';
  t.mock.method(globalThis, 'fetch', async () =>
    response({ tag_name: version }),
  );
  assert.equal(await latestTag(signal()), '');
  version = 'v3.1.10';
  assert.equal(await latestTag(signal()), version);
  version = 'v2.19.8';
  assert.equal(await latestTag(signal()), '');
});
