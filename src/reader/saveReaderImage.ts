/** 图片缓存文件通常没有扩展名；按内容识别相册保存需要的类型。 */
export function readerImageExtension(header:Uint8Array, path = ''):string {
  const starts=(...bytes:number[])=>bytes.every((byte,index)=>header[index]===byte);
  const text=(start:number,length:number)=>String.fromCharCode(...header.slice(start,start+length));
  if(starts(0xff,0xd8,0xff))return '.jpg';
  if(starts(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a))return '.png';
  if(text(0,6)==='GIF87a'||text(0,6)==='GIF89a')return '.gif';
  if(text(0,4)==='RIFF'&&text(8,4)==='WEBP')return '.webp';
  if(text(4,4)==='ftyp'){
    const brand=text(8,4);if(brand==='avif'||brand==='avis')return '.avif';
    if(['heic','heix','hevc','hevx','mif1','msf1'].includes(brand))return '.heic';
  }
  if(starts(0xff,0x0a)||starts(0x00,0x00,0x00,0x0c,0x4a,0x58,0x4c,0x20,0x0d,0x0a,0x87,0x0a))return '.jxl';
  if(starts(0x00,0x00,0x00,0x0c,0x6a,0x50,0x20,0x20,0x0d,0x0a,0x87,0x0a))return '.jp2';
  if(starts(0x00,0x00,0x01,0x00))return '.ico';
  if(text(0,4)==='8BPS')return '.psd';
  if(starts(0x59,0xa6,0x6a,0x95))return '.ras';
  if(starts(0xb1,0x68,0xde,0x3a))return '.dcx';
  if(starts(0xd7,0xcd,0xc6,0x9a))return '.wmf';
  if(starts(0x01,0xda))return '.rgb';
  if(starts(0x0a)&&[0,2,3,4,5].includes(header[1])&&header[2]===1)return '.pcx';
  if(header[0]===0x50&&header[1]>=0x31&&header[1]<=0x36&&[9,10,13,32].includes(header[2]))return header[1]===0x31||header[1]===0x34?'.pbm':header[1]===0x32||header[1]===0x35?'.pgm':'.ppm';
  if(text(0,9)==='/* XPM */')return '.xpm';
  if(text(0,4)==='<svg'||text(0,5)==='<?xml'&&text(0,32).includes('<svg'))return '.svg';
  if(starts(0x42,0x4d))return '.bmp';
  if(starts(0x49,0x49,0x2a,0x00)||starts(0x4d,0x4d,0x00,0x2a))return '.tiff';
  // 对照源端 _safeExportExtension：未知字节保留安全文件后缀，否则使用 .img。
  const name=path.split('/').pop() ?? '';
  const dot=name.lastIndexOf('.');
  const raw=dot>0?name.slice(dot).toLowerCase():'';
  const extension=raw.replace(/[^a-z0-9.]/g,'');
  return /^\.[a-z0-9]{1,10}$/.test(extension)?extension:'.img';
}
/** Android 9 及以下写入公共相册还需要旧版外部存储写入权限。 */
export function readerAlbumPermissions<T extends string>(platform:string,version:number,permissions:{ios:T;readImages:T;readStorage:T;writeStorage:T}):T[] {
  if(platform==='ios')return [permissions.ios];
  if(version>=33)return [permissions.readImages];
  return version<=28?[permissions.readStorage,permissions.writeStorage]:[permissions.readStorage];
}
export interface ReaderImageAlbumBackend {
  requestPermission():Promise<boolean>;
  readHeader(path:string):Promise<Uint8Array>;
  temporaryPath(extension:string):string;
  copy(source:string,destination:string):Promise<void>;
  save(path:string):Promise<void>;
  remove(path:string):Promise<void>;
}
/** 只在用户点击保存后申请权限；临时文件成功或失败后都清理。 */
export async function saveReaderImageToAlbum(path:string,backend:ReaderImageAlbumBackend):Promise<void> {
  if(!path)throw new Error('图片路径为空');
  if(!await backend.requestPermission())throw new Error('相册权限未允许');
  const source=path.startsWith('file://')?path.slice(7):path;
  const extension=readerImageExtension(await backend.readHeader(source),source);
  const temp=backend.temporaryPath(extension);
  try{await backend.copy(source,temp);await backend.save(temp);}finally{try{await backend.remove(temp);}catch{/* 临时文件清理失败不覆盖保存结果。 */}}
}
