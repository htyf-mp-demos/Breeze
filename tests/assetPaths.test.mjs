import {test} from 'node:test';
import assert from 'node:assert/strict';
import {downloadAssetCandidates,normalizeStoredAssetPath} from '../src/reader/assetPaths.ts';
const encode = value => 'f_' + [...new TextEncoder().encode(value)].reduce((n,b) => n*257n+BigInt(b),0n);

test('文件名标准化与规范目录仅包含哈希片段', () => {
  assert.equal(normalizeStoredAssetPath('/remote/f older/x.jpg'),'x.jpg');
  assert.equal(normalizeStoredAssetPath('a/b?c.jpg'),'a_b_c.jpg');
  const result=downloadAssetCandidates({root:'/downloads',from:'plugin',comicId:'comic',chapterId:'chapter',storageChapterId:'storage',path:'a/b.jpg',isCover:false,encode});
  assert.equal(result[0].path,`/downloads/${encode('plugin')}/${encode('comic')}/${encode('storage')}/${encode('a_b.jpg')}`);
  assert.ok(result.some(x=>x.path.includes(`/${encode('chapter')}/`)));
});

test('历史路径越界时不返回；封面历史目录不含章节', () => {
  const escaped=downloadAssetCandidates({root:'/downloads',from:'../../outside',comicId:'comic',chapterId:'1',path:'p.jpg',isCover:false,encode});
  assert.equal(escaped.length,1);
  const cover=downloadAssetCandidates({root:'/downloads',from:'p',comicId:'c',chapterId:'e',path:'p.jpg',isCover:true,encode});
  assert.ok(cover.slice(1).every(x=>!x.path.includes('/e/')));
  assert.throws(()=>normalizeStoredAssetPath(' '),/non-empty/);
});
