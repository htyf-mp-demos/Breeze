import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readerSyncScope,type ReaderSyncDestination} from '../src/sync/readerSyncScope';

const hash=(text:string)=>createHash('sha256').update(text).digest('hex');
const webdav:ReaderSyncDestination={type:'webdav',url:'https://EXAMPLE.com:443/dav/',username:'alice',password:'secret'};
const s3:ReaderSyncDestination={type:'s3',settings:{endpoint:'example.com',useSSL:true,pathStyle:true,bucket:'comics',accessKey:'account',secretKey:'secret'}};

test('远端标识稳定，不包含凭据，也不依赖密码变更',()=>{
 const first=readerSyncScope(webdav,hash),second=readerSyncScope({...webdav,url:'https://example.com/dav',password:'new-secret'},hash);
 assert.equal(first,second);assert.doesNotMatch(first,/alice|secret|example/);
 assert.equal(readerSyncScope(s3,hash),readerSyncScope({type:'s3',settings:{...s3.settings,secretKey:'new-secret'}},hash));
});

test('不同账号、目录和存储桶不得共用恢复标识',()=>{
 const baseline=readerSyncScope(webdav,hash);
 assert.notEqual(baseline,readerSyncScope({...webdav,username:'bob'},hash));
 assert.notEqual(baseline,readerSyncScope({...webdav,url:'https://example.com/other'},hash));
 assert.notEqual(readerSyncScope(s3,hash),readerSyncScope({type:'s3',settings:{...s3.settings,bucket:'other'}},hash));
 assert.notEqual(readerSyncScope(s3,hash),readerSyncScope({type:'s3',settings:{...s3.settings,accessKey:'other'}},hash));
});

test('不允许不完整配置或无效哈希进入恢复日志',()=>{
 assert.throws(()=>readerSyncScope({...webdav,url:'https://user:pass@example.com'},hash),/配置无效/);
 assert.throws(()=>readerSyncScope({...webdav,password:''},hash),/配置无效/);
 assert.throws(()=>readerSyncScope({type:'s3',settings:{...s3.settings,bucket:'Invalid'}},hash),/Bucket/);
 assert.throws(()=>readerSyncScope(s3,()=>''),/标识生成失败/);
});
