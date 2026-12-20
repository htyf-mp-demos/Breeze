import {test} from 'node:test';
import assert from 'node:assert/strict';
import {hasHomeCapability} from '../src/plugin/homeCapabilities';

test('首页候选仅接受 getInfo 中明确的 haveHome true',()=>{
 assert.equal(hasHomeCapability({haveHome:true}),true);
 assert.equal(hasHomeCapability({data:{haveHome:true}}),true);
 assert.equal(hasHomeCapability({haveHome:false,data:{haveHome:true}}),false);
 assert.equal(hasHomeCapability({haveHome:'true'}),false);
 assert.equal(hasHomeCapability({}),false);
 assert.equal(hasHomeCapability(null),false);
});
