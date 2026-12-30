/** 文件选择器会在缓存目录中生成 UUID 子目录；只清理本次选择的目录。 */
export function comicImportCopyPath(uri:string,cacheRoot:string,fileName:string):{path:string;directory:string}{
 if(!uri.startsWith('file://'))throw new Error('漫画压缩包临时路径无效');
 let path:string;try{path=decodeURIComponent(uri.slice('file://'.length));}catch{throw new Error('漫画压缩包临时路径无效');}
 const root=cacheRoot.replace(/\/+$/,''),prefix=`${root}/`;
 if(!root.startsWith('/')||!path.startsWith(prefix)||!/^breeze-comic-[a-f0-9-]+\.(zip|tar)$/i.test(fileName))throw new Error('漫画压缩包临时路径无效');
 const parts=path.slice(prefix.length).split('/');
 if(parts.length!==2||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(parts[0])||parts[1]!==fileName)throw new Error('漫画压缩包临时路径无效');
 return {path,directory:`${root}/${parts[0]}`};
}
