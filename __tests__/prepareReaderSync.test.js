import {createCipheriv,createDecipheriv,createHash} from 'crypto';
import {brotliCompressSync} from 'zlib';
import {assertReaderSyncRemoteUnchanged,prepareReaderSync} from '../src/sync/prepareReaderSync';
import {ReadHistoryStore} from '../src/reader/readHistory';
import {FolderShelfStore} from '../src/reader/folderShelfStore';
import {FollowStore} from '../src/reader/followStore';
import {historyToSync} from '../src/sync/comicRecordCodec';
const decrypt=(data,key,iv)=>{const cipher=createDecipheriv('aes-256-ctr',key,iv);return Buffer.concat([cipher.update(data),cipher.final()]);};
const checksum=data=>createHash('md5').update(data).digest('hex');
const encrypt=data=>{const cipher=createCipheriv('aes-256-ctr',Buffer.from('XY!Ex3j3hP^BGPFanYEjBA!L!oD2kkCN'),Buffer.from('7qFwTxwH&iyuw35f'));return Buffer.concat([cipher.update(brotliCompressSync(Buffer.from(JSON.stringify(data)))),cipher.final()]);};
const clock={deviceId:'dev',mergeNow:100,conflictNow:101,linkNow:102,folderNow:103,newSyncId:()=> 'new-folder'};
function setup(){const map=new Map(),storage={getString:key=>map.get(key),set:(key,value)=>map.set(key,value),getAllKeys:()=>[...map.keys()]};const history=new ReadHistoryStore(storage);const local=history.save({source:'p',comicId:'c',title:'书',description:'',cover:{},creator:{},titleMeta:[],metadata:[],chapterId:'1',chapterTitle:'一',chapterOrder:1,pageIndex:3},new Date('2026-01-01T00:00:00Z'));const shelf=new FolderShelfStore(storage,'dev',()=> 'folder',()=>10);const folder=shelf.create('favorite',null,'收藏');shelf.addComic('favorite',folder.syncId,'p:c');new FollowStore(storage).add({source:'p',comicId:'c',title:'书',description:'',cover:{},creator:{},titleMeta:[],metadata:[],chapterCount:1,latestTitle:'一'},new Date('2026-01-01T00:00:00Z'));return {map,storage,local};}
test('用实际书架、追更和阅读记录规划远端较新进度，期间不修改本地或远端',async()=>{
 const {map,storage,local}=setup();const remoteHistory=historyToSync({...local,pageIndex:7,updatedAt:'2099-01-01T00:00:00.000Z'});const bytes=encrypt({version:'v1',histories:[remoteHistory],favorites:[],follows:[],folders:[],links:[],readPreferences:[]});
 const remote={listFiles:jest.fn(async()=>['/Breeze_v1/comic_1.bin']),readMd5:jest.fn(async()=>checksum(bytes)),readFile:jest.fn(async()=>bytes)};const before=[...map];
 const plan=await prepareReaderSync({storage,remote,decrypt,checksum,clock});
 expect([...map]).toEqual(before);expect(plan.payload.histories[0].pageIndex).toBe(7);expect(plan.payload.follows).toHaveLength(1);expect(plan.payload.folders).toHaveLength(1);expect(plan.payload.links).toHaveLength(1);expect(plan.remotePath).toBe('/Breeze_v1/comic_1.bin');expect(remote.listFiles).toHaveBeenCalledTimes(1);expect(remote.readMd5).toHaveBeenCalledTimes(1);
});
test.each([{paths:['/Breeze_v1/comic_1.bin'],md5:''},{paths:[],md5:'known'},{paths:['/Breeze_v1/comic_1.bin'],md5:'wrong'}])('远端不完整或损坏时拒绝计划 %p',async({paths,md5})=>{
 const {map,storage}=setup(),before=[...map],remote={listFiles:async()=>paths,readMd5:async()=>md5,readFile:async()=>Buffer.from('bad')};
 await expect(prepareReaderSync({storage,remote,decrypt,checksum,clock})).rejects.toThrow(/远端同步文件/);expect([...map]).toEqual(before);
});
test('真正空的远端可生成包含本地数据的计划',async()=>{
 const {storage}=setup(),remote={listFiles:async()=>[],readMd5:async()=>'',readFile:async()=>{throw Error('unexpected');}};
 const plan=await prepareReaderSync({storage,remote,decrypt,checksum,clock});expect(plan.remotePath).toBeNull();expect(plan.payload.histories).toHaveLength(1);
});

test('准备后远端变更时阻止提交前检查',async()=>{
 const {storage}=setup();let paths=[],md5='';const remote={listFiles:async()=>paths,readMd5:async()=>md5,readFile:async()=>Buffer.alloc(0)};
 const plan=await prepareReaderSync({storage,remote,decrypt,checksum,clock});await expect(assertReaderSyncRemoteUnchanged(remote,plan)).resolves.toBeUndefined();
 paths=['/Breeze_v1/comic_2.bin'];await expect(assertReaderSyncRemoteUnchanged(remote,plan)).rejects.toThrow('远端同步数据已变化');
 paths=[];md5='changed';await expect(assertReaderSyncRemoteUnchanged(remote,plan)).rejects.toThrow('远端同步数据已变化');
});
