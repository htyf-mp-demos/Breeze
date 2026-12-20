export type VersionVector=Record<string,number>;
export type VectorRelation='equal'|'leftDominates'|'rightDominates'|'conflict';

/** 与源端一致，空值或无法解析的向量按空向量处理。 */
export function parseVersionVector(raw:string):VersionVector {
  try{
    const value:unknown=JSON.parse(raw);if(!value||typeof value!=='object'||Array.isArray(value))return Object.create(null);
    const result:VersionVector=Object.create(null);
    for(const [key,item] of Object.entries(value)){if(typeof item!=='number'||!Number.isFinite(item)||!Number.isSafeInteger(Math.trunc(item)))return Object.create(null);result[key]=Math.trunc(item);}
    return result;
  }catch{return Object.create(null);}
}
export function compareVersionVectors(left:VersionVector,right:VersionVector):VectorRelation {
  let lg=false,rg=false;
  for(const key of new Set([...Object.keys(left),...Object.keys(right)])){const a=left[key]??0,b=right[key]??0;if(a>b)lg=true;if(b>a)rg=true;}
  return lg&&rg?'conflict':lg?'leftDominates':rg?'rightDominates':'equal';
}
export function mergeAndBumpVersionVectors(left:VersionVector,right:VersionVector,deviceId:string):VersionVector {
  if(!deviceId)throw new Error('同步设备 ID 为空');
  const result:VersionVector=Object.create(null);
  for(const key of new Set([...Object.keys(left),...Object.keys(right)]))result[key]=Math.max(left[key]??0,right[key]??0);
  result[deviceId]=(result[deviceId]??0)+1;if(!Number.isSafeInteger(result[deviceId]))throw new Error('版本向量计数溢出');return result;
}

/** 冲突按源端更新时间和调用方提供的源格式内容排序；返回新对象，不修改输入。 */
export function mergeVersionedRecords<T extends {versionVectorJson:string;updatedAt:number}>(local:T,cloud:T,deviceId:string,now:number,tie:(record:T)=>string):T {
  const a=parseVersionVector(local.versionVectorJson),b=parseVersionVector(cloud.versionVectorJson),relation=compareVersionVectors(a,b);
  if(relation==='leftDominates')return local;if(relation==='rightDominates')return cloud;
  const aTie=tie(local),bTie=tie(cloud);
  if(relation==='equal'&&local.updatedAt===cloud.updatedAt&&aTie===bTie)return local;
  const winner=local.updatedAt===cloud.updatedAt?(aTie>=bTie?local:cloud):local.updatedAt>cloud.updatedAt?local:cloud;
  const winnerVector=winner===local?a:b,loserVector=winner===local?b:a;
  return {...winner,versionVectorJson:JSON.stringify(mergeAndBumpVersionVectors(winnerVector,loserVector,deviceId)),updatedAt:now};
}
