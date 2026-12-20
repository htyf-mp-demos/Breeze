import {timestampMicros} from '../util/timestamp';
export {timestampMicros} from '../util/timestamp';

/** 源端按 uniqueKey 与 updatedAt 合并；时间相同保留本地记录。 */
export interface SyncVersionedRecord {
  uniqueKey: string;
  updatedAt: string;
}

/** 不修改输入；保留未知字段和墓碑，写入存储前还需完成完整协议验证。 */
export function mergeByUniqueKey<T extends SyncVersionedRecord>(local: readonly T[], cloud: readonly T[]): T[] {
  const merged = new Map<string, {item:T; time:bigint}>();
  for (const item of local) merged.set(item.uniqueKey, {item, time:timestampMicros(item.updatedAt)});
  for (const item of cloud) {
    const time = timestampMicros(item.updatedAt), previous = merged.get(item.uniqueKey);
    if (!previous || time > previous.time) merged.set(item.uniqueKey, {item, time});
  }
  return [...merged.values()].map(value => value.item);
}
