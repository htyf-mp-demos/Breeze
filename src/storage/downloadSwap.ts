import type { BatchStorage, RestoreChange } from '../sync/recoverableBatch';
import type { Buffer } from 'buffer';
import type { openDownloadZip } from './downloadZip';
export const swapKey = 'reader:backup:download-swap:v1';
type FileOps = {
  exists: (path: string) => Promise<boolean>;
  move: (from: string, to: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
  mkdir: (path: string) => Promise<void>;
  append: (path: string, data: Buffer) => Promise<void>;
};
type State = {
  id: string;
  phase: 'staging' | 'switching' | 'committed';
  hadOld: boolean;
};
type Archive = Pick<
  Awaited<ReturnType<typeof openDownloadZip>>,
  'has' | 'copyAsset'
>;
const valid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export class DownloadSwap {
  constructor(
    private storage: BatchStorage,
    private fs: FileOps,
    private root: string,
  ) {}
  private paths(id: string) {
    if (!valid.test(id) || !this.root.endsWith('/breeze/download'))
      throw Error('Invalid download swap');
    const base = this.root + '-restore-' + id;
    return { base, stage: base + '/stage', old: base + '/old' };
  }
  async recover() {
    const raw = this.storage.getString(swapKey);
    if (!raw) return;
    const state: State = JSON.parse(raw);
    if (
      !['staging', 'switching', 'committed'].includes(state.phase) ||
      typeof state.hadOld !== 'boolean'
    )
      throw Error('Invalid download swap journal');
    const { base, stage, old } = this.paths(state.id),
      fs = this.fs;
    if (state.phase === 'switching') {
      // A missing staged tree means the new tree may already be live.
      if (!(await fs.exists(stage)) && (await fs.exists(this.root))) {
        if (!state.hadOld || (await fs.exists(old)))
          await fs.move(this.root, stage);
      }
      if (state.hadOld && (await fs.exists(old))) {
        if (await fs.exists(this.root))
          throw Error('Ambiguous download rollback');
        await fs.move(old, this.root);
      }
      if (state.hadOld && !(await fs.exists(this.root)))
        throw Error('Missing original downloads');
    }
    if (state.phase === 'committed' && !(await fs.exists(this.root)))
      throw Error('Missing restored downloads');
    if (await fs.exists(base)) await fs.remove(base);
    this.storage.set(swapKey, '');
  }
  async apply(
    id: string,
    archive: Archive,
    assets: ReadonlySet<string>,
    validate: () => void,
    commit: (marker: RestoreChange) => void,
    progress?: (done: number, total: number) => void,
  ) {
    const { base, stage, old } = this.paths(id),
      fs = this.fs;
    if (this.storage.getString(swapKey) || (await fs.exists(base)))
      throw Error('Pending download recovery');
    validate();
    const hadOld = await fs.exists(this.root);
    const marker = (phase: State['phase']) =>
      JSON.stringify({ id, phase, hadOld });
    this.storage.set(swapKey, marker('staging'));
    try {
      await fs.mkdir(stage);
      const parents = new Set<string>();
      let completed = 0;
      for (const name of assets) {
        if (
          !archive.has(name) ||
          !/^downloads\/(?:jm-decoder-v2\/)?f_\d+\/f_\d+\/f_\d+\/f_\d+$/.test(
            name,
          )
        )
          throw Error('Missing download image');
        const path = stage + name.slice('downloads'.length),
          dir = path.slice(0, path.lastIndexOf('/'));
        if (!parents.has(dir)) {
          await fs.mkdir(dir);
          parents.add(dir);
        }
        await archive.copyAsset(name, data => fs.append(path, data));
        progress?.(++completed, assets.size);
      }
      validate();
      this.storage.set(swapKey, marker('switching'));
      if (hadOld) await fs.move(this.root, old);
      await fs.move(stage, this.root);
      validate();
      commit({
        key: swapKey,
        expected: marker('switching'),
        value: marker('committed'),
      });
    } catch (error) {
      await this.recover();
      throw error;
    }
    // A failed cleanup must not report a committed restore as rolled back.
    try {
      await this.recover();
    } catch {
      console.warn('Download backup cleanup pending');
    }
  }
}
