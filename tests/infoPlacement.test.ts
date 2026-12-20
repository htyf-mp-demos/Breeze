import {test} from 'node:test';
import assert from 'node:assert/strict';
import {infoCapsuleOffset,infoVerticalOffset} from '../src/reader/infoPlacement';

test('信息栏仅在与有效胶囊两轴相交时向下避让',()=>{
 const cap={left:300,top:30,right:390,bottom:60};
 assert.equal(infoCapsuleOffset({left:0,right:100,top:40,bottom:60},cap),0);
 assert.equal(infoCapsuleOffset({left:310,right:380,top:80,bottom:100},cap),0);
 assert.equal(infoCapsuleOffset({left:310,right:380,top:40,bottom:55},cap),28);
 assert.equal(infoCapsuleOffset({left:310,right:380,top:40,bottom:55},null),0);
 assert.equal(infoCapsuleOffset({left:310,right:380,top:40,bottom:55},{...cap,right:299}),0);
});
test('状态栏内外的位置扣除已应用的安全区',()=>{
 assert.equal(infoVerticalOffset(true,true,12,50,34,false,true),12);
 assert.equal(infoVerticalOffset(true,true,12,50,34,true,true),-38);
 assert.equal(infoVerticalOffset(true,false,12,50,34,false,true),68);
 assert.equal(infoVerticalOffset(true,false,12,50,34,true,true),18);
 assert.equal(infoVerticalOffset(false,false,12,50,34,false,true),52);
});
