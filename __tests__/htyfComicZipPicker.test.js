const mockValues=new Map(),mockFiles=new Set();
const mockDir='11111111-1111-1111-1111-111111111111',mockId='22222222-2222-2222-2222-222222222222';
const mockPath=`/cache/${mockDir}/breeze-comic-${mockId}.zip`;
const mockUnlink=jest.fn(async path=>{mockFiles.delete(path);});
jest.mock('react-native',()=>({Platform:{OS:'ios'}}));
jest.mock('@htyf-mp/js-sdk',()=>({__esModule:true,default:{pickDocument:jest.fn(async()=>[{uri:'file:///input'}])}}));
jest.mock('@react-native-documents/picker',()=>({keepLocalCopy:jest.fn(async()=>{mockFiles.add(mockPath);return [{status:'success',localUri:`file://${mockPath}`}];})}));
jest.mock('@dr.pogodin/react-native-fs',()=>({CachesDirectoryPath:'/cache',exists:jest.fn(async path=>mockFiles.has(path)),unlink:mockUnlink}));
jest.mock('../src/plugin/quickCryptoBackend',()=>({quickCryptoBackend:{randomUUID:()=>mockId}}));
jest.mock('../src/storage/storage',()=>({breezeStorage:{getString:key=>mockValues.get(key),set:(key,value)=>mockValues.set(key,value)}}));
const {pickHtyfComicZip,recoverHtyfComicZipCopies}=require('../src/reader/htyfComicZipPicker');
beforeEach(()=>{mockValues.clear();mockFiles.clear();mockUnlink.mockClear();});
test('文件副本被登记，使用结束时只删除 ZIP 而不删除同目录其他文件',async()=>{
 const other=`/cache/${mockDir}/other`;mockFiles.add(other);const result=await pickHtyfComicZip();expect(result.path).toBe(mockPath);expect(JSON.parse(mockValues.get('reader:comic-import:picker-copies:v1'))).toEqual([`${mockDir}/breeze-comic-${mockId}.zip`]);
 await result.dispose();expect(mockFiles.has(mockPath)).toBe(false);expect(mockFiles.has(other)).toBe(true);expect(mockUnlink).toHaveBeenCalledWith(mockPath);
});
test('清理失败后登记保留，下次恢复只清理目标 ZIP',async()=>{
 const result=await pickHtyfComicZip();mockUnlink.mockRejectedValueOnce(Error('busy'));await expect(result.dispose()).rejects.toThrow('busy');expect(mockFiles.has(mockPath)).toBe(true);
 expect(await recoverHtyfComicZipCopies()).toBe(0);expect(mockFiles.has(mockPath)).toBe(false);expect(JSON.parse(mockValues.get('reader:comic-import:picker-copies:v1'))).toEqual([]);
});
