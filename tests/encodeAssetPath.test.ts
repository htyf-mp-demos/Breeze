import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encodeAssetPath} from '../src/reader/encodeAssetPath';
import {htyfDownloadAssetCandidates} from '../src/reader/htyfAssetPaths';

test('XXH3-128 与 xxhsum 对照向量一致，包括 UTF-8 和长输入', () => {
  const vectors: Array<[string,string]> = [
    ['', 'f_204254712233039002205064565430793619839'],
    ['plugin', 'f_12055164966788120768176803012946929755'],
    ['a_b.jpg', 'f_206175710963998641806179987570169189004'],
    ['漫画/章节', 'f_338589704913047407145904916788844553949'],
    ['x'.repeat(241), 'f_117533787108373996132176764848792300061'],
    ['y'.repeat(1024), 'f_49806577018519182850180923398678179165'],
  ];
  for (const [input,expected] of vectors) assert.equal(encodeAssetPath(input),expected);
});
test('真实哈希接入规范下载路径', () => {
  const result=htyfDownloadAssetCandidates({root:'/downloads',from:'plugin',comicId:'漫画',chapterId:'1',path:'a/b.jpg',isCover:false});
  assert.equal(result[0].path, `/downloads/${encodeAssetPath('plugin')}/${encodeAssetPath('漫画')}/${encodeAssetPath('1')}/${encodeAssetPath('a_b.jpg')}`);
});
