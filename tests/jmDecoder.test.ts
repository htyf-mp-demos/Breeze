import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createJmDecoder} from '../src/reader/jmDecoder';

test('分段按源像素行逆序重排并释放图像', async () => {
  let disposed = 0;
  const decoder = createJmDecoder(() => ({height: 13, rearrange(strips) {
    const rows = Array.from({length:13},(_, i)=>i), out = Array(13);
    for (const strip of strips) for (let i = 0; i < strip.height; i++) out[strip.destinationY+i] = rows[strip.sourceY+i];
    return Uint8Array.from(out);
  }, dispose(){disposed++;}}), ()=>'0'.repeat(32));
  assert.deepEqual([...await decoder(Uint8Array.of(1), '220980', 'https://a/1.jpg')], [9,10,11,12,8,7,6,5,4,3,2,1,0]);
  assert.equal(disposed,1);
});

test('GIF 与旧章节原样返回，编码失败也释放图像', async () => {
  let disposed=0, encoded=0;
  const decoder=createJmDecoder(()=>({height:10,rearrange(){encoded++;throw Error('encode');},dispose(){disposed++;}}),()=>'0'.repeat(32));
  const gif=new TextEncoder().encode('GIF89a');
  assert.equal(await decoder(gif,'220980','x.gif'),gif);
  const data=Uint8Array.of(2);
  assert.equal(await decoder(data,'non-numeric','x.jpg'),data);
  await assert.rejects(decoder(data,'220980','x.jpg'),/encode/);
  assert.equal(encoded,1); assert.equal(disposed,3);
});
