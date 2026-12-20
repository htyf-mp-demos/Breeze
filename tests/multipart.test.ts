import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
import {encodeHostFormData,sendPluginHttpRequest} from '../src/plugin/httpTransport';
const signal=new AbortController().signal;
test('二进制表单保留顺序、中文、文件名和全部字节',async()=>{
 const plan={kind:'rquickjs-formdata-v1',entries:[{name:'标题',kind:'text',value:'漫画'},{name:'upload',kind:'binary',dataB64:'AP+A',filename:'a"b.png',contentType:'image/png'}]};
 const encoded=encodeHostFormData(Buffer.from(JSON.stringify(plan)),'test-boundary');const bytes=Buffer.from(encoded.body),text=bytes.toString('latin1');
 assert.equal(encoded.contentType,'multipart/form-data; boundary=test-boundary');assert.ok(bytes.includes(Buffer.from('漫画')));assert.ok(text.includes('filename="a%22b.png"'));assert.ok(text.includes('Content-Type: image/png'));assert.ok(bytes.includes(Buffer.from([0,255,128])));assert.ok(text.endsWith('--test-boundary--\r\n'));
});
test('传输只在标记为真时转换并移除内部请求头',async()=>{
 const plan={entries:[{name:'file',kind:'binary',dataB64:'AP8=',filename:'1.bin'}]},calls:RequestInit[]=[];
 const fetchImpl:typeof fetch=async(_input,options)=>{calls.push(options!);return new Response('ok');};
 await sendPluginHttpRequest({method:'POST',url:'https://example.test',headers:{'X-RQuickJS-Host-Body-FormData-V1':'yes','Content-Type':'application/json','X-Test':'1'},body:[...Buffer.from(JSON.stringify(plan))]},signal,fetchImpl);
 const h=calls[0].headers as Record<string,string>;assert.equal(h['X-Test'],'1');assert.equal(h['X-RQuickJS-Host-Body-FormData-V1'],undefined);assert.equal(h['Content-Type'],undefined);assert.match(h['content-type'],/^multipart\/form-data; boundary=/);assert.ok(Buffer.from(calls[0].body as ArrayBuffer).includes(Buffer.from([0,255])));
 await sendPluginHttpRequest({method:'POST',url:'https://example.test',headers:{'x-rquickjs-host-body-formdata-v1':'false'},body:[42]},signal,fetchImpl);assert.deepEqual([...new Uint8Array(calls[1].body as ArrayBuffer)],[42]);assert.deepEqual(calls[1].headers,{});
 await assert.rejects(sendPluginHttpRequest({method:'POST',url:'https://example.test',headers:{'x-rquickjs-host-body-formdata-v1':'1'},body:null},signal,fetchImpl),/缺少数据/);
});
test('拒绝无效表单计划和注入字段',()=>{
 for(const p of [{kind:'other',entries:[]},{entries:[{name:'a',kind:'binary',dataB64:'!'}]},{entries:[{name:'a',kind:'binary',dataB64:'AA==',contentType:'text/plain\r\nX: y'}]},{entries:[{name:'a',kind:'unknown'}]}])assert.throws(()=>encodeHostFormData(Buffer.from(JSON.stringify(p))));
});
