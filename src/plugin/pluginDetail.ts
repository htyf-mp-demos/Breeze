import type { ComicPluginRuntime } from './unifiedComicPlugin';

// Only the serializable owner key crosses the navigation boundary. The settings
// page owns this runtime even when it belongs to a disabled source.
const owners = new Map<string, ComicPluginRuntime>();
export function registerDetailOwner(key: string, plugin: ComicPluginRuntime) {
  owners.set(key, plugin);
  return () => {
    if (owners.get(key) === plugin) owners.delete(key);
  };
}
export function detailOwner(key: string) {
  return owners.get(key);
}
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
const text = (value: unknown) => String(value ?? '').trim();
export async function loadPluginDetail(plugin: ComicPluginRuntime, id: string) {
  const response = record(
    await plugin.call('getPluginDetail', [{ extern: {} }]),
  );
  const data = record(response.data),
    creator = record(data.creator);
  // Older installations store only name/version in the local registry.
  let info: Record<string, unknown> = {};
  try {
    const result = record(await plugin.call('getInfo', [{ extern: {} }]));
    info = { ...record(result.data), ...result };
  } catch {
    /* Details are still useful without optional icon and homepage. */
  }
  return {
    source: id,
    description: text(data.describe),
    creator: text(creator.name),
    bio: text(creator.describe),
    avatar: text(creator.iconUrl),
    home: text(data.home) || text(info.home),
    icon: text(info.iconUrl),
  };
}
