import { Buffer } from 'buffer';
import { validLegacyAsset } from './backupAssetPaths';
import { crc, maxBackupBytes } from './readerZip';

const chunk = 512 * 1024;
type Reader = {
  size: number;
  read: (offset: number, length: number) => Promise<Buffer>;
};
type Append = (bytes: Buffer) => Promise<void>;
function check(value: unknown): asserts value {
  if (!value) throw Error('Damaged or unsupported backup ZIP');
}
const allowed = /^downloads\/(?:jm-decoder-v2\/)?f_\d+\/f_\d+\/f_\d+\/f_\d+$/;
async function exact(input: Reader, offset: number, length: number) {
  check(offset >= 0 && length > 0 && offset + length <= input.size);
  const data = await input.read(offset, length);
  check(data.length === length);
  return data;
}
async function transfer(
  input: Reader,
  start: number,
  size: number,
  append: Append,
) {
  let checksum = 0;
  for (let pos = 0; pos < size; pos += chunk) {
    const bytes = await exact(input, start + pos, Math.min(chunk, size - pos));
    checksum = crc(bytes, checksum);
    await append(bytes);
  }
  return checksum;
}
// Preserve the Stored JSON members and stream images using ZIP32 data descriptors.
export async function writeDownloadZip(
  metadata: Buffer,
  assets: ReadonlySet<string>,
  open: (name: string) => Promise<Reader>,
  append: Append,
  progress?: (done: number, total: number) => void,
  kind: 'backup' | 'comic' = 'backup',
) {
  const end = metadata.length - 22;
  let offset = metadata.readUInt32LE(end + 16);
  const directory = [metadata.subarray(offset, end)];
  check(assets.size + 2 < 65535);
  await append(metadata.subarray(0, offset));
  for (const name of assets) {
    const comic = kind === 'comic';
    check(
      comic
        ? /^(cover|[^.\\/<>:"|?*\x00-\x1f][^\\/<>:"|?*\x00-\x1f]*\/\d+)\.(jpg|png|gif|webp|bmp|avif)$/.test(
            name,
          )
        : allowed.test(name),
    );
    const file = await open(name),
      label = Buffer.from(name);
    check(
      label.length <= 65535 &&
        file.size > 0 &&
        Number.isSafeInteger(file.size) &&
        offset + file.size + label.length + 46 < 0x80000000,
    );
    const header = Buffer.alloc(30 + label.length);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    // ZipInputStream needs size and CRC before a Stored comic image.
    if (comic) {
      header.writeUInt16LE(0x800, 6);
      header.writeUInt32LE(
        await transfer(file, 0, file.size, async () => {}),
        14,
      );
      header.writeUInt32LE(file.size, 18);
      header.writeUInt32LE(file.size, 22);
    } else header.writeUInt16LE(8, 6);
    header.writeUInt16LE(33, 12);
    header.writeUInt16LE(label.length, 26);
    label.copy(header, 30);
    await append(header);
    const checksum = await transfer(file, 0, file.size, append);
    const descriptor = Buffer.alloc(16);
    descriptor.writeUInt32LE(0x08074b50, 0);
    descriptor.writeUInt32LE(checksum, 4);
    descriptor.writeUInt32LE(file.size, 8);
    descriptor.writeUInt32LE(file.size, 12);
    if (comic) check(header.readUInt32LE(14) === checksum);
    else await append(descriptor);
    const entry = Buffer.alloc(46 + label.length);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    header.copy(entry, 6, 4, 30);
    descriptor.copy(entry, 16, 4);
    entry.writeUInt32LE(offset, 42);
    label.copy(entry, 46);
    directory.push(entry);
    progress?.(directory.length - 1, assets.size);
    offset += header.length + file.size + (comic ? 0 : 16);
  }
  const trailer = Buffer.from(metadata.subarray(end)),
    central = Buffer.concat(directory);
  check(
    offset + central.length + 22 < 0x80000000 &&
      central.length <= 16 * 1024 * 1024,
  );
  trailer.writeUInt16LE(assets.size + 2, 8);
  trailer.writeUInt16LE(assets.size + 2, 10);
  trailer.writeUInt32LE(central.length, 12);
  trailer.writeUInt32LE(offset, 16);
  await append(central);
  await append(trailer);
}
export async function openDownloadZip(input: Reader) {
  check(input.size < 0x80000000);
  const end = await exact(input, input.size - 22, 22);
  check(
    end.readUInt32LE(0) === 0x06054b50 &&
      !end.readUInt32LE(4) &&
      !end.readUInt16LE(20),
  );
  const count = end.readUInt16LE(10),
    size = end.readUInt32LE(12),
    start = end.readUInt32LE(16);
  check(
    count >= 2 &&
      count < 65535 &&
      count === end.readUInt16LE(8) &&
      size <= 16 * 1024 * 1024 &&
      start + size === input.size - 22,
  );
  const directory = await exact(input, start, size);
  const entries = new Map<
    string,
    {
      offset: number;
      size: number;
      flags: number;
      checksum: number;
      limit: number;
    }
  >();
  let pos = 0;
  for (let i = 0; i < count; i++) {
    check(pos + 46 <= size && directory.readUInt32LE(pos) === 0x02014b50);
    const length = directory.readUInt16LE(pos + 28),
      flags = directory.readUInt16LE(pos + 8),
      bytes = directory.readUInt32LE(pos + 24);
    const name = directory.toString('utf8', pos + 46, pos + 46 + length);
    check(
      length > 0 &&
        length <= 1024 &&
        !entries.has(name) &&
        !name.includes('\\') &&
        !name.includes('\0') &&
        !name.split('/').includes('..'),
    );
    check(
      ['config.json', 'reader.json', 'objectbox.json'].includes(name) ||
        name.startsWith('downloads/'),
    );
    check(
      !(flags & ~2056) &&
        directory.readUInt16LE(pos + 10) === 0 &&
        directory.readUInt32LE(pos + 20) === bytes &&
        directory.readUInt16LE(pos + 34) === 0,
    );
    entries.set(name, {
      offset: directory.readUInt32LE(pos + 42),
      size: bytes,
      flags,
      checksum: directory.readUInt32LE(pos + 16),
      limit: start,
    });
    pos +=
      46 +
      length +
      directory.readUInt16LE(pos + 30) +
      directory.readUInt16LE(pos + 32);
  }
  check(
    pos === size && entries.has('config.json') !== entries.has('reader.json'),
  );
  const sorted = [...entries.values()].sort((a, b) => a.offset - b.offset);
  sorted.forEach((v, i) => {
    v.limit = sorted[i + 1]?.offset ?? start;
    check(v.offset + 30 + v.size <= v.limit && v.limit <= start);
  });
  async function copy(name: string, append: Append) {
    const entry = entries.get(name);
    check(entry && entry.size > 0);
    const at = entry.offset,
      header = await exact(input, at, 30 + Buffer.byteLength(name));
    check(
      header.readUInt32LE(0) === 0x04034b50 &&
        header.readUInt16LE(6) === entry.flags &&
        !header.readUInt16LE(8) &&
        header.readUInt16LE(26) === header.length - 30 &&
        header.toString('utf8', 30) === name,
    );
    const from = at + header.length + header.readUInt16LE(28);
    check(from + entry.size <= entry.limit);
    if (entry.flags & 8) {
      check(from + entry.size + 16 <= entry.limit);
      const d = await exact(input, from + entry.size, 16);
      check(
        d.readUInt32LE(0) === 0x08074b50 &&
          d.readUInt32LE(4) === entry.checksum &&
          d.readUInt32LE(8) === entry.size &&
          d.readUInt32LE(12) === entry.size,
      );
    } else
      check(
        header.readUInt32LE(14) === entry.checksum &&
          header.readUInt32LE(18) === entry.size &&
          header.readUInt32LE(22) === entry.size,
      );
    check((await transfer(input, from, entry.size, append)) === entry.checksum);
  }
  const reader = entries.has('reader.json'),
    configName = reader ? 'reader.json' : 'config.json';
  check(
    (entries.get(configName)?.size ?? Infinity) +
      (entries.get('objectbox.json')?.size ?? Infinity) <=
      maxBackupBytes,
  );
  async function json(name: string) {
    const chunks: Buffer[] = [];
    await copy(name, async data => {
      chunks.push(data);
    });
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  }
  const config = await json(configName),
    data = await json('objectbox.json');
  // Flutter stores JM pages under the standard hashed root. The host tracks
  // decoded images in a separate revision-specific directory.
  const sourceName = (name: string) =>
    reader || name.startsWith('downloads/jm-decoder-v2/original/')
      ? name
      : name.replace(/^downloads\/jm-decoder-v2\//, 'downloads/');
  function withLegacy(aliases: ReadonlyMap<string, readonly string[]>) {
    function resolve(name: string) {
      if (!allowed.test(name)) return;
      const canonical = sourceName(name);
      if (entries.get(canonical)?.size) return canonical;
      for (const path of aliases.get(name) ?? []) {
        if (!validLegacyAsset(path)) continue;
        const candidate = sourceName(path);
        if (entries.get(candidate)?.size) return candidate;
      }
    }
    return {
      has: (name: string) => !!resolve(name),
      async copyAsset(name: string, append: Append) {
        const selected = resolve(name);
        check(selected);
        await copy(selected, append);
      },
    };
  }
  return { reader, config, data, withLegacy, ...withLegacy(new Map()) };
}
