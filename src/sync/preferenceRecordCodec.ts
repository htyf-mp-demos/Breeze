import type {ComicPreference} from '../reader/comicPreference';
import {sourcePreferenceToTarget} from './readerPreferenceCodec';

type JsonObject=Record<string,unknown>;
export interface SyncedPreferencePreview {
  source:string;comicId:string;updatedAt:string;deleted:boolean;
  preference:ComicPreference;unmapped:JsonObject;sourcePatch:JsonObject;
}

/** 源偏好墓碑不生效，但仍保留原始 patch 供后续安全合并。 */
export function preferenceFromSync(value:JsonObject):SyncedPreferencePreview {
  const {source,comicId,uniqueKey,updatedAt}=value;
  if(typeof source!=='string'||!source||source.trim()!==source||typeof comicId!=='string'||!comicId||uniqueKey!==`${source}:${comicId}`||typeof updatedAt!=='string'||!Number.isFinite(Date.parse(updatedAt)))throw new Error('同步阅读偏好记录无效');
  const deleted=value.deleted??false;if(typeof deleted!=='boolean')throw new Error('同步阅读偏好删除标记无效');
  // 源模型在缺少 overridesJson 时把旧 readMode 列迁入稀疏 patch；
  // 两个字段均缺少时，源模型先为旧列补 0。显式 null 的 overridesJson 则使用空 patch。
  const legacyMode=Object.prototype.hasOwnProperty.call(value,'readMode')?value.readMode:0;
  const legacyPatch=!Object.prototype.hasOwnProperty.call(value,'overridesJson')&&typeof legacyMode==='number'&&Number.isFinite(legacyMode)
    ? JSON.stringify({readMode:Math.max(0,Math.min(2,Math.trunc(legacyMode)))}) : '{}';
  const raw=value.overridesJson??legacyPatch;if(typeof raw!=='string')throw new Error('同步阅读偏好格式无效');
  let patch:unknown;try{patch=JSON.parse(raw);}catch{throw new Error('同步阅读偏好格式无效');}
  if(!patch||typeof patch!=='object'||Array.isArray(patch))throw new Error('同步阅读偏好格式无效');
  const sourcePatch=patch as JsonObject,mapped=sourcePreferenceToTarget(sourcePatch);
  return {source,comicId,updatedAt,deleted,preference:deleted?{}:mapped.preference,unmapped:mapped.unmapped,sourcePatch};
}
