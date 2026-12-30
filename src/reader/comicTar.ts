import { Buffer } from 'buffer';
// Uncompressed TAR / CBT. Only regular files and directory entries belong in the staging tree.
type TarFile = {
  size: number;
  read: (offset: number, length: number) => Promise<Buffer>;
  create: (name: string) => Promise<void>;
  append: (name: string, bytes: Buffer) => Promise<void>;
};
function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Invalid comic TAR');
}
function decode(data: Buffer) {
  const value = data.toString('utf8');
  check(Buffer.from(value, 'utf8').equals(data));
  return value;
}
function field(data: Buffer, start: number, length: number) {
  const raw = data.subarray(start, start + length),
    end = raw.indexOf(0);
  return decode(end < 0 ? raw : raw.subarray(0, end));
}
function octal(data: Buffer, start: number, length: number) {
  const number = field(data, start, length).trim();
  check(/^[0-7]+$/.test(number));
  return parseInt(number, 8);
}
function pax(data: Buffer) {
  let offset = 0,
    path: string | undefined,
    size: number | undefined;
  while (offset < data.length) {
    const split = data.indexOf(32, offset);
    check(split > offset);
    const digits = data.toString('ascii', offset, split);
    check(/^[0-9]+$/.test(digits));
    const end = offset + Number(digits);
    check(end > split + 3 && end <= data.length && data[end - 1] === 10);
    const line = decode(data.subarray(split + 1, end - 1));
    check(!line.startsWith('GNU.sparse.') && !line.startsWith('linkpath='));
    if (line.startsWith('path=')) path = line.slice(5);
    if (line.startsWith('size=')) {
      check(/^size=\d+$/.test(line));
      size = Number(line.slice(5));
    }
    offset = end;
  }
  return { path, size };
}
function relative(name: string) {
  const path = name.replace(/^(\.\/)+/, '').replace(/\/$/, '');
  check(
    path.length > 0 && path.length <= 4096 && !/[:\\\u0000-\u001f]/.test(path),
  );
  const parts = path.split('/');
  check(parts.length <= 128 && parts.every(p => p && p !== '.' && p !== '..'));
  return path;
}
export async function extractComicTar(io: TarFile) {
  const read = async (offset: number, length: number) => {
    check(length > 0 && offset + length <= io.size);
    const data = await io.read(offset, length);
    check(data.length === length);
    return data;
  };
  check(
    Number.isSafeInteger(io.size) && io.size >= 1024 && io.size < 0x80000000,
  );
  let offset = 0,
    nextPath: string | undefined,
    nextSize: number | undefined,
    entries = 0;
  const names = new Set<string>();
  while (offset < io.size) {
    const header = await read(offset, 512);
    offset += 512;
    if (header.every(b => b === 0)) {
      check(nextPath === undefined && nextSize === undefined);
      return;
    }
    check(++entries <= 65532);
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += i >= 148 && i < 156 ? 32 : header[i];
    check(octal(header, 148, 8) === sum);
    const type = header[156] || 48;
    const extra = type === 120 || type === 76 || type === 103;
    const bytes =
      extra || nextSize === undefined ? octal(header, 124, 12) : nextSize;
    check(Number.isSafeInteger(bytes) && offset + bytes <= io.size);
    const end = offset + Math.ceil(bytes / 512) * 512;
    if (extra) {
      check(bytes > 0 && bytes <= 1024 * 1024);
      const data = await read(offset, bytes);
      if (type === 76) nextPath = field(data, 0, data.length);
      else {
        const values = pax(data);
        if (type === 103)
          check(values.path === undefined && values.size === undefined);
        else {
          nextPath = values.path ?? nextPath;
          nextSize = values.size ?? nextSize;
        }
      }
      offset = end;
      continue;
    }
    check(type === 48 || type === 53);
    const prefix =
      header.toString('ascii', 257, 263) === 'ustar\0'
        ? field(header, 345, 155)
        : '';
    const raw =
      nextPath ?? (prefix ? prefix + '/' : '') + field(header, 0, 100);
    nextPath = undefined;
    nextSize = undefined;
    if (type === 53) {
      check(bytes === 0);
      if (raw !== '.' && raw !== './') relative(raw);
    } else {
      const path = relative(raw);
      check(!names.has(path));
      names.add(path);
      await io.create(path);
      for (let pos = 0; pos < bytes; pos += 512 * 1024) {
        await io.append(
          path,
          await read(offset + pos, Math.min(512 * 1024, bytes - pos)),
        );
      }
    }
    offset = end;
  }
  throw Error('Truncated comic TAR');
}
