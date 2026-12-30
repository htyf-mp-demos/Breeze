import type { HistoryStorage } from '../reader/readHistory';
export const fontKey = 'appearance:fontProfiles:v1';
export const weights = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;
export type Weight = (typeof weights)[number];
export const labels = [
  'Thin',
  'ExtraLight',
  'Light',
  'Regular',
  'Medium',
  'SemiBold',
  'Bold',
  'ExtraBold',
  'Black',
];
const validId =
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
export type Face = { id: string; name: string };
type Saved = Partial<Record<Weight, Face>>;
export type Profiles = Partial<
  Record<Weight, Face & { family: string; path: string }>
>;
export type FontPort = {
  storage: HistoryStorage;
  directory: () => string;
  id: () => string;
  pick: () => Promise<{
    uri: string;
    name: string;
    size?: number | null;
  } | null>;
  copy: (uri: string, path: string, size?: number | null) => Promise<void>;
  load: (family: string, path: string) => Promise<void>;
  remove: (path: string) => Promise<void>;
};
function valid(face: Face) {
  return (
    face &&
    typeof face.id === 'string' &&
    validId.test(face.id) &&
    typeof face.name === 'string' &&
    /\.(ttf|otf|ttc)$/i.test(face.name) &&
    !/[\\/\x00-\x1F]/.test(face.name)
  );
}
function stored(storage: HistoryStorage) {
  const data = storage.getString(fontKey);
  const result: Saved = {};
  if (data)
    try {
      const parsed = JSON.parse(data);
      for (const weight of weights)
        if (valid(parsed?.[weight]))
          result[weight] = { id: parsed[weight].id, name: parsed[weight].name };
    } catch {
      /* Leave unrelated files untouched if the preference is damaged. */
    }
  return result;
}
export function familyFor(profiles: Profiles, weight?: number | string) {
  const key =
    weight === 'bold'
      ? 700
      : weight === 'normal' || !weight
        ? 400
        : Number(weight);
  return (profiles[key as Weight] ?? profiles[400])?.family;
}
export function createFontProfile(port: FontPort) {
  let initialized = false,
    queue = Promise.resolve(),
    current: Profiles = {},
    saved: Saved = {};
  const listeners = new Set<() => void>();
  function publish(next: Profiles) {
    current = next;
    listeners.forEach(f => f());
  }
  function identify(weight: Weight, face: Face) {
    const root = port.directory().replace(/\/+$/, '');
    if (!root.startsWith('/') || !weights.includes(weight) || !valid(face))
      throw Error('Invalid font profile');
    const ext = face.name.slice(-3).toLowerCase();
    return {
      ...face,
      path: root + '/w' + weight + '_' + face.id + '.' + ext,
      family: 'breeze-font-' + weight + '-' + face.id,
    };
  }
  async function start() {
    if (initialized) return;
    saved = stored(port.storage);
    const next: Profiles = {};
    for (const weight of weights) {
      const face = saved[weight];
      if (!face) continue;
      try {
        const item = identify(weight, face);
        await port.load(item.family, item.path);
        next[weight] = item;
      } catch {
        /* Fall back to w400 or system, retry on the next launch. */
      }
    }
    initialized = true;
    publish(next);
  }
  function run<T>(task: () => Promise<T>) {
    const result = queue.then(start).then(task);
    queue = result.then(
      () => {},
      () => {},
    );
    return result;
  }
  const discard = (path: string) => port.remove(path).catch(() => {});
  function commit(next: Saved) {
    port.storage.set(fontKey, JSON.stringify(next));
    saved = next;
  }
  return {
    snapshot: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    init: () => run(async () => {}),
    choose: (weight: Weight) =>
      run(async () => {
        if (!weights.includes(weight)) throw Error('Invalid font weight');
        const file = await port.pick();
        if (!file) return false;
        const face = { id: port.id(), name: file.name };
        const item = identify(weight, face),
          previous = saved[weight];
        if (previous?.id === face.id) throw Error('Duplicate font identity');
        try {
          await port.copy(file.uri, item.path, file.size);
          await port.load(item.family, item.path);
          commit({ ...saved, [weight]: face });
        } catch (error) {
          await discard(item.path);
          throw error;
        }
        publish({ ...current, [weight]: item });
        if (previous) await discard(identify(weight, previous).path);
        return true;
      }),
    clear: (weight?: Weight) =>
      run(async () => {
        const next = { ...saved },
          profiles = { ...current },
          paths: string[] = [];
        for (const w of weights) {
          if (weight !== undefined && w !== weight) continue;
          const old = next[w];
          if (old) paths.push(identify(w, old).path);
          delete next[w];
          delete profiles[w];
        }
        commit(next);
        publish(profiles);
        for (const path of paths) await discard(path);
      }),
  };
}
export type FontProfile = ReturnType<typeof createFontProfile>;
