import {downloadAssetCandidates, type AssetPathsInput} from './assetPaths';
import {encodeAssetPath} from './encodeAssetPath';
import {JM_SOURCE_ID} from './imageRevision';

/** 使用源端 XXH3-128 路径编码生成下载资源候选。 */
export function htyfDownloadAssetCandidates(input: Omit<AssetPathsInput, 'encode'>) {
  const root=(input.from.trim()===JM_SOURCE_ID||input.jmDecoded===true)&&!input.isCover?`${input.root.replace(/\/+$/,'')}/jm-decoder-v2`:input.root;
  return downloadAssetCandidates({...input,root,encode: encodeAssetPath});
}

/** 整本删除仅使用哈希目录；普通和 JM 解码资源可能同时存在。 */
export function htyfComicDownloadDirectories(input:{root:string;from:string;comicId:string}):string[]{
  if(!input.from.trim()||!input.comicId.trim())throw new Error('图源和漫画 ID 不能为空');
  return [...new Set([false,true].map(jmDecoded=>{
    const candidate=htyfDownloadAssetCandidates({...input,path:'directory-probe',chapterId:'',isCover:!jmDecoded,jmDecoded})[0];
    if(!candidate)throw new Error('下载目录无效');
    return candidate.path.split('/').slice(0,-2).join('/');
  }))];
}
