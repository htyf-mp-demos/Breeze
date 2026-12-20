/** 测试端口：让真实章节下载逻辑可在 Node 中控制文件写入时机。 */
const values=new Map<string,string>();
export const breezeStorage={getString:(key:string)=>values.get(key),set:(key:string,value:string)=>{values.set(key,value);}};
export const state={files:new Set<string>(),events:[] as string[],writeStarted:()=>{},continueWrite:Promise.resolve()};
export const htyfAssetFiles={
  read:async()=>Uint8Array.of(1),
  remove:async(path:string)=>{state.events.push(`remove:${path}`);return state.files.delete(path);},
  findDownload:async()=>null,
};
const comicKey=(id:string)=>id.trim()==='book2'?'f_22':id.trim()==='shared-book'?'f_33':'f_2';
export const htyfDownloadAssetCandidates=(input:{path:string;root:string;comicId:string;jmDecoded?:boolean})=>[{path:`${input.root}/${input.jmDecoded?'jm-decoder-v2/':''}f_1/${comicKey(input.comicId)}/f_3/f_4`}];
export async function writeTrackedHtyfAsset(input:{path:string;comicId:string},root:string,_bytes:Uint8Array,_taskId:string,checkpoint?:{beforeCreate:(path:string)=>void;undoCreate:(path:string)=>void}){
  const path=`${root}/f_1/${comicKey(input.comicId)}/f_3/f_4`;state.events.push(`write:${path}`);state.writeStarted();await state.continueWrite;
  const created=!state.files.has(path);if(created)checkpoint?.beforeCreate(path);state.files.add(path);return {path,created};
}
