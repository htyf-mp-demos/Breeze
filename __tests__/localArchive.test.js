import { extractComicTar } from '../src/reader/comicTar';
import { planLocalArchive } from '../src/reader/localArchivePlan';
import { withChapterArchive } from '../src/reader/scanChapterArchive';
import { normalizeStoredAssetPath } from '../src/reader/assetPaths';
function member(name, body, type = '0', prefix = '') {
  const data = Buffer.from(body),
    head = Buffer.alloc(512);
  head.write(name, 0, 100);
  head.write(data.length.toString(8).padStart(11, '0'), 124);
  head.fill(32, 148, 156);
  head.write(type, 156);
  head.write('ustar\0', 257);
  head.write(prefix, 345);
  const crc = head.reduce((sum, n) => sum + n, 0);
  head.write(crc.toString(8).padStart(6, '0') + '\0 ', 148);
  return Buffer.concat([
    head,
    data,
    Buffer.alloc((512 - (data.length % 512)) % 512),
  ]);
}
const tar = (...rows) => Buffer.concat([...rows, Buffer.alloc(1024)]);
async function extract(bytes) {
  const content = new Map(),
    lengths = [];
  await extractComicTar({
    size: bytes.length,
    read: async (i, n) => bytes.subarray(i, i + n),
    create: async name => content.set(name, []),
    append: async (name, chunk) => {
      lengths.push(chunk.length);
      content.get(name).push(chunk);
    },
  });
  return { content, lengths };
}
test('TAR 使用 USTAR 前缀、PAX UTF-8 字节长度和 GNU 长名，分块复制图片', async () => {
  const long = '漫画'.repeat(30) + '/01.png';
  const value = ' path=' + long + '\n';
  let n = Buffer.byteLength(value) + 1;
  while (n !== Buffer.byteLength(value) + String(n).length)
    n = Buffer.byteLength(value) + String(n).length;
  const data = Buffer.alloc(600000, 7);
  const { content, lengths } = await extract(
    tar(
      member('./', '', '5'),
      member('x', n + value, 'x'),
      member('placeholder', data),
      member('path', long + '2\0', 'L'),
      member('short', 'gnu'),
      member('03.png', 'ustar', '0', '分卷'),
    ),
  );
  expect([...content.keys()]).toEqual([long, long + '2', '分卷/03.png']);
  expect(Buffer.concat(content.get(long)).equals(data)).toBe(true);
  expect(Math.max(...lengths)).toBe(512 * 1024);
});
test('TAR 拒绝损坏、路径穿越、软硬链接、重复路径和截断', async () => {
  const corrupt = tar(member('a.jpg', '1'));
  corrupt[3] = 11;
  for (const data of [
    corrupt,
    tar(member('../a.jpg', 'a')),
    tar(member('/root', 'a')),
    tar(member('a', '', '1')),
    tar(member('a', '', '2')),
    tar(member('a', 'x'), member('./a', 'y')),
    tar(member('a', Buffer.alloc(1300))).subarray(0, 1024),
  ])
    await expect(extract(data)).rejects.toThrow();
});
async function plan(entries) {
  let n = 0;
  const fs = {
    createTempDirectory: async () => '/cache/' + ++n,
    extract: async () => {},
    listFiles: async dir => entries[Number(dir.slice(7)) - 1],
    removeTempDirectory: async () => {},
  };
  return withChapterArchive(
    fs,
    'file',
    '漫画',
    '未分类',
    async (chapters, cover, directories) =>
      planLocalArchive({
        title: '漫画',
        chapters,
        cover,
        directories,
        uuid: () => String(++n),
        now: new Date(1000),
      }),
  );
}
test('最浅层封面独立保存，重名散图及规范化碰撞不会覆盖', async () => {
  const { plan: p, directory } = await plan([
    [
      '卷1/1/p.jpg',
      '卷1/cover.png',
      '卷1/x.jpg',
      '卷2/2/p.jpg',
      '卷2/x.jpg',
      '卷2/小.jpg',
      '卷1/大.jpg',
      'cover.jpg',
    ],
  ]);
  expect(directory).toBe('/cache');
  expect(p.source).toBe('zephyr_local_comic');
  expect(p.comicId).toBe('local_2');
  expect(p.cover).toEqual({
    archivePath: '1/cover.jpg',
    originalPath: 'cover_1000000.jpg',
  });
  const loose = p.chapters.at(-1);
  expect(loose.chapter.name).toBe('未分类');
  const paths = loose.snapshot.docs.map(x => x.path);
  expect(paths).toContain('x_2.jpg');
  expect(new Set(paths.map(normalizeStoredAssetPath)).size).toBe(paths.length);
  expect(p.chapters[0].chapter.groupTitle).toBe('卷1');
});
test('未命名封面采用首章第一张图且不移除该页，嵌套 CBT/CBZ 每章独立存储', async () => {
  const { plan: p } = await plan([
    ['10.cbt', '2.cbz'],
    ['4.jpg'],
    ['10.jpg', '2.jpg'],
  ]);
  expect(p.chapters.map(x => x.chapter.name)).toEqual(['2', '10']);
  expect(p.cover.archivePath).toBe('3/2.jpg');
  expect(p.chapters[0].images[0].archivePath).toBe(p.cover.archivePath);
  expect(p.chapters[0].chapter.storageId).not.toBe(
    p.chapters[1].chapter.storageId,
  );
});
test('外部漫画导入拒绝引用同一缓存父目录下的其他会话', () => {
  const photo = { path: '/stage/other/page.png', name: 'page.png' };
  expect(() =>
    planLocalArchive({
      title: '漫画',
      cover: photo,
      chapters: [{ name: '章', volume: '', photos: [photo] }],
      directories: ['/stage/current'],
      uuid: () => 'id',
      now: new Date(),
    }),
  ).toThrow('Invalid staged image');
});
