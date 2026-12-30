import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {AssetFiles} from '../src/storage/assetFiles.ts';

test('本地文件系统提交并读取资源，失败时清理临时文件', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'breeze-assets-'));
  const adapter = {
    async size(p) { try { return (await fs.stat(p)).size; } catch (error) { if (error.code === 'ENOENT') return null; throw error; } },
    async read(p) { return new Uint8Array(await fs.readFile(p)); },
    async mkdir(p) { await fs.mkdir(p, {recursive: true}); },
    async write(p, bytes) { await fs.writeFile(p, bytes); },
    move: fs.rename,
    remove: fs.unlink,
  };
  try {
    // 模拟 Android / iOS 文件服务使用的正斜杠，同时在 Windows 临时目录操作真实文件。
    const mobilePath = (...parts) => path.join(root, ...parts).split(path.sep).join('/');
    const target = mobilePath('images', 'page');
    const store = new AssetFiles(adapter);
    await Promise.all([store.write(target, Uint8Array.of(1, 2)), store.write(target, Uint8Array.of(3))]);
    const found = await store.find([{path: target, location: 'canonicalDownload'}], mobilePath('cache'));
    assert.deepEqual([...await store.read(found)], [1, 2]);
    const failing = new AssetFiles({...adapter, move: async () => { throw Error('move failed'); }});
    await assert.rejects(failing.write(mobilePath('images', 'failed'), Uint8Array.of(4)), /move failed/);
    assert.deepEqual(await fs.readdir(path.join(root, 'images')), ['page']);
  } finally { await fs.rm(root, {recursive: true, force: true}); }
});
