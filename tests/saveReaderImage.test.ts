import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readerAlbumPermissions,readerImageExtension,saveReaderImageToAlbum,type ReaderImageAlbumBackend} from '../src/reader/saveReaderImage';
import {longPressPage} from '../src/reader/longPressPage';

test('相册保存权限随平台和 Android 版本变化',()=>{
 const p={ios:'ios',readImages:'images',readStorage:'read',writeStorage:'write'};
 assert.deepEqual(readerAlbumPermissions('ios',17,p),['ios']);
 assert.deepEqual(readerAlbumPermissions('android',28,p),['read','write']);
 assert.deepEqual(readerAlbumPermissions('android',29,p),['read']);
 assert.deepEqual(readerAlbumPermissions('android',32,p),['read']);
 assert.deepEqual(readerAlbumPermissions('android',33,p),['images']);
});

test('按图片字节识别格式而非无后缀缓存路径',()=>{
 assert.equal(readerImageExtension(Uint8Array.of(0xff,0xd8,0xff)),'.jpg');assert.equal(readerImageExtension(Uint8Array.of(0x89,80,78,71,13,10,26,10)),'.png');
 assert.equal(readerImageExtension(new TextEncoder().encode('RIFFxxxxWEBP')),'.webp');assert.equal(readerImageExtension(Uint8Array.of(1,2)),'.img');assert.equal(readerImageExtension(Uint8Array.of(1,2),'/cache/a.WEBP'),'.webp');
});
test('相册保存先请求权限，使用正确后缀并在成功和失败时清理',async()=>{
 const events:string[]=[];let granted=true,fail=false;
 const backend:ReaderImageAlbumBackend={requestPermission:async()=>{events.push('permission');return granted;},readHeader:async p=>{events.push(`read:${p}`);return Uint8Array.of(0xff,0xd8,0xff);},temporaryPath:ext=>`/tmp/image${ext}`,copy:async(a,b)=>{events.push(`copy:${a}:${b}`);},save:async p=>{events.push(`save:${p}`);if(fail)throw Error('album');},remove:async p=>{events.push(`remove:${p}`);}};
 await saveReaderImageToAlbum('file:///cache/a',backend);assert.deepEqual(events,['permission','read:/cache/a','copy:/cache/a:/tmp/image.jpg','save:/tmp/image.jpg','remove:/tmp/image.jpg']);
 events.length=0;fail=true;await assert.rejects(saveReaderImageToAlbum('/cache/a',backend),/album/);assert.equal(events.at(-1),'remove:/tmp/image.jpg');
 events.length=0;granted=false;await assert.rejects(saveReaderImageToAlbum('/cache/a',backend),/权限/);assert.deepEqual(events,['permission']);
});
test('双页按物理位置选择长按图片，空白与边距不选中',()=>{
 const page=(id:string)=>({id,path:id,originalName:'',fileServer:'',storageChapterId:'',extern:{}}),left=page('left'),right=page('right');
 assert.equal(longPressPage([left,right],25,400,300),undefined);assert.equal(longPressPage([left,right],100,400,300),left);assert.equal(longPressPage([left,right],300,400,300),right);assert.equal(longPressPage([left,undefined],300,400,300),undefined);
});


test('识别源支持的其他图片及未知数据的安全后缀',()=>{
 const bytes=(...x:number[])=>Uint8Array.of(...x);
 assert.equal(readerImageExtension(bytes(0xff,0x0a)),'.jxl');
 assert.equal(readerImageExtension(bytes(0,0,0,12,0x6a,0x50,0x20,0x20,13,10,0x87,10)),'.jp2');
 assert.equal(readerImageExtension(bytes(0,0,1,0)),'.ico');
 assert.equal(readerImageExtension(new TextEncoder().encode('8BPS')),'.psd');
 for(const [magic,ext] of [['P1','.pbm'],['P2','.pgm'],['P3','.ppm'],['P4','.pbm'],['P5','.pgm'],['P6','.ppm']]) assert.equal(readerImageExtension(new TextEncoder().encode(magic+'\n')),ext);
 assert.equal(readerImageExtension(bytes(1),'/cache/photo.Bad-$'),'.bad');
 assert.equal(readerImageExtension(bytes(1),'/cache/.hidden'),'.img');
 assert.equal(readerImageExtension(bytes(1),'/cache/a.toolongextension'),'.img');
});

test('未知格式使用 .img 交由相册处理并清理临时文件',async()=>{
 const events:string[]=[];
 const backend:ReaderImageAlbumBackend={requestPermission:async()=>true,readHeader:async()=>Uint8Array.of(1,2),temporaryPath:ext=>`/tmp/a${ext}`,copy:async(_a,b)=>{events.push(`copy:${b}`);},save:async p=>{events.push(`save:${p}`);},remove:async p=>{events.push(`remove:${p}`);}};
 await saveReaderImageToAlbum('/cache/image',backend);
 assert.deepEqual(events,['copy:/tmp/a.img','save:/tmp/a.img','remove:/tmp/a.img']);
});
