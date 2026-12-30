import { normalizePluginId } from '../plugin/unifiedComicPlugin';
import {
  parsePluginInfo,
  type InstalledPlugin,
} from '../plugin/pluginRegistry';
import { writePluginDebug } from '../plugin/pluginDebug';
import { localComicSource } from '../reader/localComicEntry';
import type { BatchStorage } from '../sync/recoverableBatch';

const plugins = 'reader:installedPlugins:v1',
  order = 'reader:pluginOrder:v1';
const config = 'plugin-config:',
  debug = 'reader:pluginDebug:v1:';
type Row = Record<string, unknown>;
function object(v: unknown): Row {
  if (!v || typeof v !== 'object' || Array.isArray(v))
    throw Error('Invalid source data');
  return v as Row;
}
function rows(value: unknown) {
  if (!Array.isArray(value)) throw Error('Missing source table');
  return value.map(object);
}
function text(value: unknown) {
  if (typeof value !== 'string') throw Error('Invalid source text');
  return value;
}
function flag(value: unknown) {
  if (typeof value !== 'boolean') throw Error('Invalid source flag');
  return value;
}
function identity(value: unknown) {
  const id = normalizePluginId(text(value));
  if (!id || /[\u0000-\u001f]/.test(id)) throw Error('Invalid source identity');
  return id;
}
export function captureSources(storage: BatchStorage) {
  const result = new Map<string, string>();
  for (const key of storage.getAllKeys()) {
    if (
      key !== plugins &&
      key !== order &&
      !key.startsWith(config) &&
      !key.startsWith(debug)
    )
      continue;
    const value = storage.getString(key);
    if (value !== undefined) result.set(key, value);
  }
  return result;
}
export function exportSources(storage: BatchStorage) {
  const saved = captureSources(storage);
  const ids: unknown = JSON.parse(saved.get(order) ?? '[]');
  if (!Array.isArray(ids)) throw Error('Invalid source order');
  const positions = new Map(ids.map((id, i) => [identity(id), i]));
  const pluginInfo = rows(JSON.parse(saved.get(plugins) ?? '[]')).map(row => {
    const uuid = identity(row.id),
      name = text(row.name),
      version = text(row.version);
    const mode = object(
      JSON.parse(saved.get(debug + encodeURIComponent(uuid)) || '{}'),
    );
    return {
      uuid,
      version,
      originScript: text(row.bundle),
      isEnabled: flag(row.enabled),
      isDeleted: false,
      getInfoJson: JSON.stringify({ name, version, uuid }),
      sortOrder: positions.get(uuid) ?? null,
      debug: flag(mode.enabled ?? false),
      debugUrl: text(mode.url ?? ''),
      sourceUrl: text(row.sourceUrl),
    };
  });
  const pluginConfig = [];
  for (const [key, value] of saved) {
    if (!key.startsWith(config) || !value) continue;
    const name = identity(decodeURIComponent(key.slice(config.length)));
    pluginConfig.push({ name, config: value });
  }
  const data = { pluginInfo, pluginConfig };
  stageSources(data);
  return data;
}
// Only decode metadata. Never evaluate scripts or contact a debug URL during preview.
export function stageSources(data: Row) {
  const values = new Map<string, string>(),
    seen = new Set<string>();
  const target = {
    getString: (key: string) => values.get(key),
    set: (key: string, value: string) => {
      values.set(key, value);
    },
  };
  const entries: InstalledPlugin[] = [],
    ordered: { id: string; position: number }[] = [];
  for (const row of rows(data.pluginInfo)) {
    const id = identity(row.uuid);
    if (id === localComicSource || flag(row.isDeleted ?? false)) continue;
    if (seen.has(id)) throw Error('Duplicate source');
    seen.add(id);
    const info = object(JSON.parse(text(row.getInfoJson ?? '') || '{}'));
    const parsed = parsePluginInfo({
      ...info,
      uuid: info.uuid ?? object(info.data ?? {}).uuid ?? id,
    });
    if (parsed.id !== id) throw Error('Source identity mismatch');
    const bundle = text(row.originScript);
    if (!bundle.trim()) throw Error('Missing source script');
    const enabled = flag(row.isEnabled),
      version = text(row.version ?? parsed.version),
      sourceUrl = text(row.sourceUrl ?? '');
    entries.push({
      id,
      name: parsed.name,
      version,
      enabled,
      bundle,
      sourceUrl,
    });
    if (row.sortOrder != null) {
      if (
        typeof row.sortOrder !== 'number' ||
        !Number.isSafeInteger(row.sortOrder)
      )
        throw Error('Invalid sort order');
      ordered.push({ id, position: row.sortOrder });
    }
    const debugMode = flag(row.debug ?? false),
      url = text(row.debugUrl ?? '');
    if (debugMode || url)
      writePluginDebug(target, id, { enabled: debugMode, url });
  }
  for (const row of rows(data.pluginConfig)) {
    const id = identity(row.name);
    if (id === localComicSource) continue;
    const key = config + encodeURIComponent(id);
    if (values.has(key)) throw Error('Duplicate source config');
    const value = text(row.config);
    object(JSON.parse(value));
    values.set(key, value);
  }
  values.set(plugins, JSON.stringify(entries));
  values.set(
    order,
    JSON.stringify(
      ordered.sort((a, b) => a.position - b.position).map(x => x.id),
    ),
  );
  return {
    values,
    async verify(inspect: (bundle: string) => Promise<unknown>) {
      for (const entry of entries) {
        const info = parsePluginInfo(await inspect(entry.bundle));
        if (info.id !== entry.id) throw Error('Restored script UUID mismatch');
      }
    },
    count: entries.length,
    enabled: entries.filter(item => item.enabled).length,
  };
}
