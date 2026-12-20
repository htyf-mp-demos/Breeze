import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSliderChallenge,verifySliderChallenge} from '../src/plugin/sliderCaptcha';

test('取题和验证保留表单值与用户拖动轨迹',async()=>{
  const calls:Array<{path:string;payload:any}>=[];
  const plugin={async call(path:string,args:unknown[]){calls.push({path,payload:args[0]});return path==='create'?{token:' token ',bg:'data:image/png;base64, YQ==\n',piece:'Yg==',w:320,h:180,s:52,y:30}:{pass:' ok '};}};
  const challenge=await createSliderChallenge(plugin,'create',{account:'user'});
  assert.deepEqual(challenge,{token:'token',bg:'YQ==',piece:'Yg==',width:320,height:180,size:52,y:30});
  assert.deepEqual(calls[0].payload,{account:'user',values:{account:'user'},extern:{}});
  const track:[[number,number,number],[number,number,number],[number,number,number]]=[[0,0,0],[30,5,100],[60,22.5,101]];
  assert.equal(await verifySliderChallenge(plugin,'verify',challenge,22.5,track),'ok');
  assert.deepEqual(calls[1].payload,{token:'token',x:22.5,track,extern:{}});
});

test('缺少题目、轨迹或验证结果时失败',async()=>{
  await assert.rejects(createSliderChallenge({call:async()=>({bg:'YQ==',piece:'Yg=='})},'create',{}),/token/);
  const challenge={token:'t',bg:'YQ==',piece:'Yg==',width:320,height:180,size:52,y:0};
  await assert.rejects(verifySliderChallenge({call:async()=>({pass:'x'})},'verify',challenge,0,[[0,0,0]]),/轨迹/);
  await assert.rejects(verifySliderChallenge({call:async()=>({})},'verify',challenge,0,[[0,0,0],[1,1,1],[2,2,2]]),/验证失败/);
});
