import { Buffer } from 'buffer';

// Breeze Rust writer uses Stored entries. Read only the two JSON files in memory.
// No archive paths ever reach the filesystem.
export const maxBackupBytes = 32 * 1024 * 1024;
const table = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
  return i;
});
export function crc(data: Buffer, previous = 0) {
  let sum = previous ^ 0xffffffff;
  for (let i = 0; i < data.length; i++)
    sum = (sum >>> 8) ^ table[(sum ^ data[i]) & 255];
  return (sum ^ 0xffffffff) >>> 0;
}
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('Unsupported or damaged Breeze ZIP');
}
export function encodeReaderZip(
  config: object,
  data: object,
  kind: 'backup' | 'comic' = 'backup',
) {
  const parts: Buffer[] = [],
    directory: Buffer[] = [];
  let offset = 0;
  // An incomplete reader backup must never trigger Flutter's full database reset.
  for (const [name, value] of [
    [kind === 'comic' ? 'original_comic_info.json' : 'reader.json', config],
    [kind === 'comic' ? 'processed_comic_info.json' : 'objectbox.json', data],
  ] as const) {
    const body = Buffer.from(JSON.stringify(value)),
      filename = Buffer.from(name);
    check(offset + body.length + 512 <= maxBackupBytes);
    const local = Buffer.alloc(30 + filename.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(33, 12);
    local.writeUInt32LE(crc(body), 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(filename.length, 26);
    filename.copy(local, 30);
    const entry = Buffer.alloc(46 + filename.length);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    local.copy(entry, 6, 4, 30);
    entry.writeUInt32LE(offset, 42);
    filename.copy(entry, 46);
    parts.push(local, body);
    directory.push(entry);
    offset += local.length + body.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(2, 8);
  end.writeUInt16LE(2, 10);
  end.writeUInt32LE(directory[0].length + directory[1].length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, ...directory, end]);
}
export function decodeReaderZip(zip: Buffer) {
  const end = zip.length - 22;
  check(
    end >= 0 &&
      zip.length <= maxBackupBytes &&
      zip.readUInt32LE(end) === 0x06054b50 &&
      zip.readUInt16LE(end + 20) === 0,
  );
  check(
    zip.readUInt32LE(end + 4) === 0 &&
      zip.readUInt16LE(end + 8) === 2 &&
      zip.readUInt16LE(end + 10) === 2,
  );
  let pos = zip.readUInt32LE(end + 16);
  const start = pos;
  check(start + zip.readUInt32LE(end + 12) === end);
  const files = new Map<string, unknown>();
  for (let i = 0; i < 2; i++) {
    check(pos + 46 <= end && zip.readUInt32LE(pos) === 0x02014b50);
    const length = zip.readUInt16LE(pos + 28),
      name = zip.toString('utf8', pos + 46, pos + 46 + length);
    check(
      ['reader.json', 'config.json', 'objectbox.json'].includes(name) &&
        !files.has(name),
    );
    const at = zip.readUInt32LE(pos + 42),
      size = zip.readUInt32LE(pos + 24);
    check(at + 30 <= start && zip.readUInt32LE(at) === 0x04034b50);
    check(
      (zip.readUInt16LE(pos + 8) & ~2048) === 0 &&
        zip.readUInt16LE(pos + 10) === 0 &&
        zip.readUInt32LE(pos + 20) === size,
    );
    check(
      zip.subarray(at + 4, at + 28).equals(zip.subarray(pos + 6, pos + 30)),
    );
    check(zip.toString('utf8', at + 30, at + 30 + length) === name);
    const from = at + 30 + length + zip.readUInt16LE(at + 28);
    check(from + size <= start);
    const body = zip.subarray(from, from + size);
    check(crc(body) === zip.readUInt32LE(pos + 16));
    files.set(name, JSON.parse(body.toString('utf8')));
    pos +=
      46 + length + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
  }
  check(pos === end && files.has('objectbox.json'));
  const reader = files.has('reader.json');
  return {
    reader,
    config: files.get(reader ? 'reader.json' : 'config.json'),
    data: files.get('objectbox.json'),
  };
}
