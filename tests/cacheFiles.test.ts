import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  readdir,
  stat,
  unlink,
  rm,
} from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { CacheManager } from '../src/storage/cacheManager';

test('在隔离磁盘目录统计并清理多层图片缓存，保留其余目录与临时文件', async () => {
  const root = await mkdtemp(join(tmpdir(), 'breeze-image-cache-'));
  const local = (path: string) => {
    assert.ok(path.startsWith('/host/'));
    const out = resolve(root, path.slice(6));
    assert.ok(out.startsWith(root + sep));
    return out;
  };
  const preserved = [
    'breeze/images/sentry/log',
    'breeze/images/f_1/f_2/f_3.part.task.10.1',
    'breeze/download/f_1/book',
    'breeze-fonts/reader.ttf',
    'breeze-comic-import/book.zip',
    'host-data/photo.jpg',
  ];
  const images = [
    'breeze/comment-avatars/f_1/avatar',
    ...Array.from(
      { length: 24 },
      (_, i) => 'breeze/images/jm-decoder-v2/f_1/f_2/f_' + i,
    ),
  ];
  const value = Buffer.alloc(500, 1);
  try {
    for (const name of [...preserved, ...images]) {
      const file = local('/host/' + name);
      await mkdir(join(file, '..'), { recursive: true });
      await writeFile(file, value);
    }
    const removed: string[] = [];
    const cache = new CacheManager(
      { getString: () => undefined, set: () => {} },
      {
        root: () => '/host',
        exists: async path => (await stat(local(path))).isDirectory(),
        list: async dir =>
          Promise.all(
            (await readdir(local(dir), { withFileTypes: true })).map(
              async entry => {
                const path = dir + '/' + entry.name;
                return {
                  path,
                  name: entry.name,
                  size: (await stat(local(path))).size,
                  isFile: () => entry.isFile(),
                  isDirectory: () => entry.isDirectory(),
                };
              },
            ),
          ),
        remove: async path => {
          assert.ok(images.includes(path.slice(6)));
          await unlink(local(path));
          removed.push(path);
          return true;
        },
      },
    );
    assert.equal(await cache.measure(), images.length * value.length);
    await cache.clear();
    assert.equal(removed.length, images.length);
    assert.equal(await cache.measure(), 0);
    for (const name of preserved)
      assert.deepEqual(await readFile(local('/host/' + name)), value);
  } finally {
    assert.equal(resolve(root), root);
    assert.ok(root.startsWith(join(tmpdir(), 'breeze-image-cache-')));
    await rm(root, { recursive: true, force: true });
  }
});
