import {test} from 'node:test';
import assert from 'node:assert/strict';
import {htyfComicDownloadDirectories,htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';
import {JM_SOURCE_ID} from '../src/reader/imageRevision';

test('整本下载目录覆盖普通封面和 JM 解码图片，并隔离其他漫画',()=>{
 for(const from of ['source',JM_SOURCE_ID]){
  const input={root:'/sandbox/download',from,comicId:'comic'},directories=htyfComicDownloadDirectories(input);
  const cover=htyfDownloadAssetCandidates({...input,path:'cover.jpg',chapterId:'',isCover:true})[0].path;
  const image=htyfDownloadAssetCandidates({...input,path:'page.jpg',chapterId:'ep',isCover:false,jmDecoded:true})[0].path;
  assert.equal(directories.length,2);assert.ok(directories.some(path=>cover.startsWith(path+'/')));assert.ok(directories.some(path=>image.startsWith(path+'/')));
  assert.ok(htyfComicDownloadDirectories({...input,comicId:'other'}).every(path=>!directories.includes(path)));
 }
 assert.throws(()=>htyfComicDownloadDirectories({root:'/sandbox/download',from:'',comicId:'comic'}));
});
