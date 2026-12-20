import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boundZoom,doubleTapZoom,pinchZoom} from '../src/reader/zoomGeometry';

test('缩放范围为 1 至 4，平移不能超过视口边界',()=>{
  const size={width:200,height:400};
  assert.deepEqual(boundZoom({scale:0.5,x:100,y:-100},size),{scale:1,x:0,y:0});
  assert.deepEqual(boundZoom({scale:8,x:500,y:-800},size),{scale:4,x:300,y:-600});
});
test('双指中心作为缩放锚点，并随手指中心移动',()=>{
  const size={width:200,height:200};
  assert.deepEqual(pinchZoom({scale:1,x:0,y:0},size,{x:125,y:100},{x:125,y:100},2),{scale:2,x:-25,y:0});
  assert.deepEqual(pinchZoom({scale:2,x:0,y:0},size,{x:100,y:100},{x:110,y:120},1),{scale:2,x:10,y:20});
  assert.deepEqual(pinchZoom({scale:2,x:20,y:10},size,{x:100,y:100},{x:100,y:100},0.1),{scale:1,x:0,y:0});
});

test('双击边缘按源端矩阵将点击点移到视口中心',()=>{
  const size={width:200,height:400},point={x:10,y:350},zoom=doubleTapZoom(size,point);
  assert.deepEqual(zoom,{scale:2.5,x:225,y:-375});
  assert.equal(size.width/2+(point.x-size.width/2)*zoom.scale+zoom.x,size.width/2);
  assert.equal(size.height/2+(point.y-size.height/2)*zoom.scale+zoom.y,size.height/2);
});
