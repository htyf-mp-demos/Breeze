import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ReaderImageLoadSession} from '../src/reader/readerImageLoadSession';
import {ReadyReaderImages} from '../src/reader/readyReaderImages';

test('原生加载可补足尺寸探测失败的图片比例与预览资格',()=>{
 const page={},ready=new ReadyReaderImages<object>(),ratios:number[]=[];
 const session=new ReaderImageLoadSession(page,ready,ratio=>ratios.push(ratio));
 session.success('/image',0,0);assert.equal(ready.get(page),undefined);
 session.success('/image',400,800);assert.equal(ready.get(page),'/image');assert.deepEqual(ratios,[2]);
 session.success('/image',400,800);session.dispose();assert.equal(ready.get(page),undefined);
});

test('失败或销毁后的迟到回调不能更新图片或移除另一实例的预览',()=>{
 const page={},ready=new ReadyReaderImages<object>(),ratios:number[]=[];
 const old=new ReaderImageLoadSession(page,ready,ratio=>ratios.push(ratio)),current=new ReaderImageLoadSession(page,ready,ratio=>ratios.push(ratio));
 old.success('/old',1,1);current.success('/new',1,2);assert.equal(old.fail(),true);assert.equal(ready.get(page),'/new');
 old.success('/old',1,3);assert.equal(old.fail(),false);old.dispose();assert.equal(ready.get(page),'/new');
 current.dispose();current.success('/new',1,4);assert.equal(current.fail(),false);assert.equal(ready.get(page),undefined);assert.deepEqual(ratios,[1,2]);
});
