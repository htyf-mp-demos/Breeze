import {comicImportCopyPath} from '../src/reader/comicImportCopyPath';
const root='/app/Library/Caches',dir='12345678-1234-1234-1234-123456789ABC',name='breeze-comic-12345678-1234-1234-1234-123456789abc.zip';
test('接收选择器 UUID 子目录并返回可清理范围',()=>expect(comicImportCopyPath(`file://${root}/${dir}/${name}`,root,name)).toEqual({path:`${root}/${dir}/${name}`,directory:`${root}/${dir}`}));
test('拒绝目录穿越、其他缓存文件和不合法 URI',()=>{for(const uri of [`file://${root}/../${dir}/${name}`,`file://${root}/${dir}/other.zip`,`file://${root}/other/${name}`,`content://${root}/${dir}/${name}`,`file://${root}/${dir}/%zz`])expect(()=>comicImportCopyPath(uri,root,name)).toThrow();});
