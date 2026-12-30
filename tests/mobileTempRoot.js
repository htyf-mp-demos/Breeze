import os from 'node:os';
import path from 'node:path';

// Mobile import guards require POSIX absolute paths. On Windows, use a unique
// directory on the working drive so /... resolves to the same real directory.
export function mobileTempRoot() {
  if (process.platform !== 'win32') return os.tmpdir();
  const cwd = process.cwd();
  return '/' + path.relative(path.parse(cwd).root, cwd).split(path.sep).join('/') + '/node_modules';
}
