import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createImageCropRoute,type CropRegion} from '../src/plugin/imageCropRoute';

test('裁剪保持区域顺序、编号及字节并释放图片',async()=>{
  const seen:CropRegion[]=[];let disposed=0;
  const route=createImageCropRoute(bytes=>{assert.deepEqual([...bytes],[1,2,255]);return {width:10,height:6,crop(region){seen.push(region);return Uint8Array.of(region.x,region.y);},dispose(){disposed++;}};});
  const regions=[{number:2,x:4,y:1,width:3,height:5},{number:-1,x:0,y:0,width:4,height:6}];
  assert.deepEqual(await route([[1,2,255],regions],new AbortController().signal),[{number:2,imgData:[4,1]},{number:-1,imgData:[0,0]}]);assert.deepEqual(seen,regions);assert.equal(disposed,1);
});

test('非法输入、零尺寸和越界区域报错，异常也释放图片',()=>{
  let disposed=0;const route=createImageCropRoute(()=>({width:10,height:10,crop:()=>Uint8Array.of(1),dispose:()=>{disposed++;}}));const signal=new AbortController().signal;
  assert.throws(()=>route([[1]],signal),/两个参数/);assert.throws(()=>route([[256],[]],signal),/字节数组/);assert.throws(()=>route([[1],[{number:1,x:-1,y:0,width:1,height:1}]],signal),/格式无效/);
  assert.throws(()=>route([[1],[{number:1,x:0,y:0,width:0,height:1}]],signal),/non-zero/);assert.throws(()=>route([[1],[{number:1,x:10,y:0,width:1,height:1}]],signal),/outside/);assert.throws(()=>route([[1],[{number:1,x:4294967295,y:0,width:1,height:1}]],signal),/overflowing/);assert.equal(disposed,3);
});
