import {resolve} from 'node:path';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createPluginConfigRoutes} from '../src/plugin/configRoutes';
import {SOURCE_POLYFILLS} from '../src/plugin/sourcePolyfills.generated';
import {PluginRuntime, type RuntimeSandbox} from '../src/plugin/pluginRuntime';
import {PluginUnauthorizedError, UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';
import {PluginInvocationError} from '../src/plugin/bundleDispatcher';

function mockSandbox() {
  const contexts = new Map<string, vm.Context>();
  const closed: string[] = [];
  const sandbox: RuntimeSandbox = {
    createContext(id) { contexts.set(id, vm.createContext({})); return true; },
    disposeContext(id) { contexts.delete(id); closed.push(id); },
    registerHostCallback(id, callback) { contexts.get(id)!.__nativeCall = callback; },
    evalCode(id, code, filename) { return vm.runInContext(code, contexts.get(id)!, {filename}); },
    executePendingJobs() { return false; },
  };
  return {sandbox, contexts, closed};
}

test('插件抛出的登录错误经隔离运行时保留原文并转换为结构化异常', async () => {
  const {sandbox} = mockSandbox();
  const runtime = new PluginRuntime(sandbox, 'fallback', new Map(), []);
  runtime.load(`module.exports = {
    expired() { throw new Error(JSON.stringify({type:'unauthorized',source:'real-source',message:'请重新登录'})); },
    fallback() { throw new Error(JSON.stringify({type:'unauthorized'})); },
    ordinary() { throw new Error('network error'); }
  }`);
  const plugin = new UnifiedComicPlugin('fallback', runtime);
  await assert.rejects(plugin.call('expired', [{}]), (error: unknown) => error instanceof PluginUnauthorizedError && error.pluginId === 'real-source' && error.message === '请重新登录');
  await assert.rejects(plugin.call('fallback', [{}]), (error: unknown) => error instanceof PluginUnauthorizedError && error.pluginId === 'fallback' && error.message === '登录过期，请重新登录');
  await assert.rejects(plugin.call('ordinary', [{}]), (error: unknown) => error instanceof PluginInvocationError && error.rawMessage === 'network error');
  runtime.dispose();
});

test('普通宿主异常不误判为插件登录异常', async () => {
  const original = new Error('{"type":"unauthorized"}');
  const plugin = new UnifiedComicPlugin('fallback', {call: async () => {throw original;}});
  await assert.rejects(plugin.call('searchComic', [{}]), (error: unknown) => error === original);
});

test('两个插件实例独立运行并关闭时拒绝悬挂调用', async () => {
  const {sandbox, contexts, closed} = mockSandbox();
  const a = new PluginRuntime(sandbox, 'same', new Map(), []);
  const b = new PluginRuntime(sandbox, 'same', new Map(), []);
  a.load('module.exports = {value: () => 1, wait: () => new Promise(() => {})}');
  b.load('module.exports = {value: () => 2}');
  assert.equal(await a.call('value', []), 1);
  assert.equal(await b.call('value', []), 2);
  const pending = a.call('wait', []);
  a.dispose(); a.dispose();
  await assert.rejects(pending, /disposed/);
  assert.equal(contexts.size, 1);
  assert.equal(await b.call('value', []), 2);
  b.dispose();
  assert.equal(closed.length, 2);
});

test('polyfill 安装失败后释放已创建的上下文', () => {
  const {sandbox, contexts, closed} = mockSandbox();
  assert.throws(() => new PluginRuntime(sandbox, 'x', new Map(), ['throw new Error("bad polyfill")']), /bad polyfill/);
  assert.equal(contexts.size, 0);
  assert.equal(closed.length, 1);
});


test('插件调用经桥接路由读写其配置', async () => {
  const {sandbox} = mockSandbox();
  const data = new Map<string, string>();
  const storage = {getString: (key: string) => data.get(key), set: (key: string, value: string) => {data.set(key, value);}};
  const sourceBridge = readFileSync(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/js/62_bridge.js'), 'utf8');
  const runtime = new PluginRuntime(sandbox, 'plugin', createPluginConfigRoutes(storage, 'plugin'), ['globalThis.__web = {}', sourceBridge]);
  runtime.load(`module.exports = {async save() { await __web.bridge.call('save_plugin_config', 'token', '\"abc\"'); return JSON.parse(await __web.bridge.call('load_plugin_config', 'token', 'null')).value; }}`);
  assert.equal(await runtime.call('save', []), 'abc');
  runtime.dispose();
});

test('源 bridge 的同步缓存调用与异步配置调用在同一上下文共存', async () => {
  const {PluginCache} = await import('../src/plugin/cacheRoutes');
  const {sandbox} = mockSandbox();
  const data = new Map<string, string>();
  const storage = {getString: (key: string) => data.get(key), set: (key: string, value: string) => {data.set(key, value);}};
  const sourceBridge = readFileSync(resolve(process.env.BREEZE_SOURCE || '.', 'rust/rquickjs_playground/js/62_bridge.js'), 'utf8');
  const sync = new PluginCache().routes('plugin');
  const runtime = new PluginRuntime(sandbox, 'plugin', createPluginConfigRoutes(storage, 'plugin'), ['globalThis.__web = {}', sourceBridge], sync);
  runtime.load(`module.exports = {async run() { __web.bridge.callSync('cache.set', 'x', {a: 1}); const value = await __web.bridge.call('cache.get', 'x'); await __web.bridge.call('save_plugin_config', 'k', '2'); return value; }}`);
  assert.deepEqual(await runtime.call('run', []), {a: 1});
  runtime.dispose();
});

test('HTTP 桥接传输响应字节到隔离缓冲池并支持释放', async () => {
  const {HTTP_BOOTSTRAP, HTTP_ROUTE, createHttpRoute} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  const fakeFetch: typeof fetch = async () => new Response(new Uint8Array([0, 128, 255]), {status: 404, statusText: 'Not Found'});
  const runtime = new PluginRuntime(sandbox, 'http', new Map([[HTTP_ROUTE, createHttpRoute(fakeFetch)]]), [HTTP_BOOTSTRAP]);
  runtime.load(`module.exports = {async run() { const p = __http_request_promise('GET', 'https://example.test/', '{}', null, null); const r = JSON.parse(await p); const cloned = Array.from(new Uint8Array(__native_buffer_clone_typed(r.nativeBufferId))); const taken = Array.from(new Uint8Array(__native_buffer_take_typed(r.nativeBufferId))); let missing = false; try { __native_buffer_take_typed(r.nativeBufferId); } catch (_) { missing = true; } return {status:r.status, cloned, taken, missing}; }}`);
  assert.deepEqual(await runtime.call('run', []), {status: 404, cloned: [0, 128, 255], taken: [0, 128, 255], missing: true});
  runtime.dispose();
});

test('HTTP 取消中断宿主请求并返回取消状态', async () => {
  const {HTTP_BOOTSTRAP, HTTP_ROUTE, createHttpRoute} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  let aborted = false;
  const fakeFetch: typeof fetch = async (_, options) => new Promise((_, reject) => {
    options!.signal!.addEventListener('abort', () => {aborted = true; reject(new Error('aborted'));});
  });
  const runtime = new PluginRuntime(sandbox, 'http', new Map([[HTTP_ROUTE, createHttpRoute(fakeFetch)]]), [HTTP_BOOTSTRAP]);
  runtime.load(`module.exports = {async run() { const p = __http_request_promise('GET', 'https://example.test/', '{}', null, null); await new Promise(resolve => setTimeout(resolve, 5)); __http_request_cancel(p.__hostRequestId); return JSON.parse(await p); }}`);
  assert.equal((await runtime.call('run', []) as {canceled: boolean}).canceled, true);
  assert.equal(aborted, true);
  runtime.dispose();
});

test('源 fetch polyfill 经 HTTP 桥读取响应文本和克隆二进制', async () => {
  const {HTTP_BOOTSTRAP, HTTP_ROUTE, createHttpRoute} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  const fakeFetch: typeof fetch = async () => new Response(new Uint8Array([104, 105, 33]), {status: 200, headers: {'content-type': 'text/plain'}});
  const runtime = new PluginRuntime(sandbox, 'http', new Map([[HTTP_ROUTE, createHttpRoute(fakeFetch)]]), [HTTP_BOOTSTRAP, ...SOURCE_POLYFILLS]);
  runtime.load(`module.exports = {async run() { const r = await fetch('https://example.test/'); const copy = r.clone(); const text = await r.text(); const bytes = Array.from(new Uint8Array(await copy.arrayBuffer())); let used = false; try { await r.text(); } catch (_) { used = true; } return {text, bytes, used}; }}`);
  assert.deepEqual(await runtime.call('run', []), {text: 'hi!', bytes: [104, 105, 33], used: true});
  runtime.dispose();
});

test('大 UTF-8 响应在 QuickJS 参数上限下完整解码', async () => {
  const {HTTP_BOOTSTRAP, HTTP_ROUTE, createHttpRoute} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  const expected = 'a'.repeat(70000) + '漫画';
  const fakeFetch: typeof fetch = async () => new Response(expected, {status: 200});
  const limit = `(() => { const original = String.fromCharCode; String.fromCharCode = function(...args) { if (args.length > 65534) throw new RangeError('too many arguments in function call'); return original.apply(this, args); }; })();`;
  const runtime = new PluginRuntime(sandbox, 'large-http', new Map([[HTTP_ROUTE, createHttpRoute(fakeFetch)]]), [limit, HTTP_BOOTSTRAP, ...SOURCE_POLYFILLS]);
  try {
    runtime.load(`module.exports = {async run() { const response = await fetch('https://example.test/large'); const text = await response.text(); return {length:text.length, end:text.slice(-2)}; }}`);
    assert.deepEqual(await runtime.call('run', []), {length: expected.length, end: '漫画'});
  } finally { runtime.dispose(); }
});

test('fetch 状态按源协议限制克隆和重复消费', async () => {
  const {HTTP_BOOTSTRAP} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  const runtime = new PluginRuntime(sandbox, 'state', new Map(), [HTTP_BOOTSTRAP]);
  runtime.load(`module.exports = {run() { const a = __fetch_state_register(false, false); const b = __fetch_state_register(true, false); return [__fetch_state_can_clone(a), __fetch_state_try_consume(a), __fetch_state_try_consume(a), __fetch_state_can_clone(b), __fetch_state_take_offloaded(b), __fetch_state_take_offloaded(b), __fetch_state_try_consume(b)]; }}`);
  assert.deepEqual(await runtime.call('run', []), [true, true, false, false, true, false, false]);
  runtime.dispose();
});

test('HTYF 原始 JSI 回调适配时剥离上下文 ID，缺少绑定明确失败', async () => {
  const {adaptNativeSandbox} = await import('../src/plugin/nativeSandbox');
  assert.throws(() => adaptNativeSandbox(undefined), /尚未安装/);
  let registered: ((id: string, action: string, args: string) => string | undefined) | undefined;
  const port = adaptNativeSandbox({
    createContext: () => true, disposeContext: () => {}, evalCode: () => '', executePendingJobs: () => false,
    registerHostCallback: (_id: string, callback: typeof registered) => {registered = callback;},
  });
  port.registerHostCallback('ctx', (action, args) => `${action}:${args}`);
  assert.equal(registered!('ctx', 'save', '[]'), 'save:[]');
});

test('运行时装配执行 init，缺少 init 时跳过，失败时释放上下文', async () => {
  const {openPluginRuntime} = await import('../src/plugin/openPluginRuntime');
  const {PluginCache} = await import('../src/plugin/cacheRoutes');
  const {sandbox, contexts} = mockSandbox();
  const storage = {getString: (_key: string) => undefined, set: (_key: string, _value: string) => {}};
  const options = {sandbox, pluginId: 'x', storage, cache: new PluginCache()};
  const runtime = await openPluginRuntime({...options, bundle: 'module.exports={init: async () => {globalThis.count=1}, get: () => count}'});
  assert.equal(await runtime.call('get', []), 1);
  runtime.dispose();
  const noInit = await openPluginRuntime({...options, bundle: 'module.exports={get: () => 2}'});
  assert.equal(await noInit.call('get', []), 2);
  noInit.dispose();
  await assert.rejects(openPluginRuntime({...options, bundle: 'module.exports={init: () => {throw new Error("init failed")}}'}), /init failed/);
  assert.equal(contexts.size, 0);
});

test('取消挂起的图源初始化时释放上下文，不影响其他实例',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');
 const {sandbox,contexts}=mockSandbox(),storage={getString:()=>undefined,set:()=>{}},controller=new AbortController(),common={sandbox,storage,cache:new PluginCache()};
 const other=await openPluginRuntime({...common,pluginId:'other',bundle:'module.exports={get:()=>7}'});
 const pending=openPluginRuntime({...common,pluginId:'slow',bundle:'module.exports={init:()=>new Promise(()=>{})}',signal:controller.signal});
 assert.equal(contexts.size,2);controller.abort();await assert.rejects(pending,/disposed|取消/);assert.equal(contexts.size,1);assert.equal(await other.call('get',[]),7);other.dispose();assert.equal(contexts.size,0);
});

test('离开正在初始化的图源会中止其网络并保留其他图源',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');
 const {sandbox,contexts}=mockSandbox(),controller=new AbortController();let requestSignal:AbortSignal|undefined,ready!:()=>void;const started=new Promise<void>(resolve=>{ready=resolve;});
 const fetchImpl=async(_url:RequestInfo|URL,init?:RequestInit)=>{requestSignal=init?.signal as AbortSignal;ready();return await new Promise<Response>((_,reject)=>requestSignal!.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));};
 const common={sandbox,storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),fetchImpl:fetchImpl as typeof fetch};
 const other=await openPluginRuntime({...common,pluginId:'other',bundle:'module.exports={get:()=>7}'});
 const pending=openPluginRuntime({...common,pluginId:'slow',signal:controller.signal,bundle:"module.exports={async init(){await fetch('https://example.test/slow')}}"});
 await started;controller.abort();await assert.rejects(pending,/disposed|取消/);assert.equal(requestSignal?.aborted,true);assert.equal(contexts.size,1);assert.equal(await other.call('get',[]),7);other.dispose();assert.equal(contexts.size,0);
});

test('取消聚合搜索会释放隔离图源并中断其宿主网络请求',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {searchAggregateSource}=await import('../src/plugin/aggregateSearch');
 const {sandbox,contexts}=mockSandbox(),controller=new AbortController();let requestSignal:AbortSignal|undefined,ready!:()=>void;const started=new Promise<void>(resolve=>{ready=resolve;});
 const fetchImpl=async(_url:RequestInfo|URL,init?:RequestInit)=>{requestSignal=init?.signal as AbortSignal;ready();return await new Promise<Response>((_,reject)=>requestSignal!.addEventListener('abort',()=>reject(Error('aborted')),{once:true}));};
 const task=searchAggregateSource({id:'slow',name:'慢'},'x',{},async(source,signal)=>{const runtime=await openPluginRuntime({sandbox,pluginId:source.id,storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),fetchImpl:fetchImpl as typeof fetch,signal,bundle:"module.exports={async searchComic(){await fetch('https://example.test/slow');return {data:{items:[]}}}}"});return {plugin:new UnifiedComicPlugin(source.id,runtime),dispose:()=>runtime.dispose()};},controller.signal);
 await started;controller.abort();await assert.rejects(task,{name:'AbortError'});assert.equal(requestSignal?.aborted,true);assert.equal(contexts.size,0);
});

test('源 crypto polyfill 的 SHA、HMAC 和随机数调用同步宿主路由', async () => {
  const {openPluginRuntime} = await import('../src/plugin/openPluginRuntime');
  const {PluginCache} = await import('../src/plugin/cacheRoutes');
  const crypto = await import('node:crypto');
  const {sandbox} = mockSandbox();
  const storage = {getString: (_key: string) => undefined, set: (_key: string, _value: string) => {}};
  const backend = {
    digest(alg: string, bytes: Uint8Array) { const result = crypto.createHash(alg).update(bytes).digest(); return {hex: result.toString('hex'), base64: result.toString('base64')}; },
    hmac(alg: string, key: Uint8Array, bytes: Uint8Array) { const result = crypto.createHmac(alg, key).update(bytes).digest(); return {hex: result.toString('hex'), base64: result.toString('base64')}; },
    randomBytes(size: number) { return new Uint8Array(size).fill(7); },
    randomUUID() { return '00000000-0000-4000-8000-000000000000'; },
    pbkdf2() { throw new Error('unused'); },
    timingSafeEqual() { throw new Error('unused'); },
    aes() { throw new Error('unused'); },
  };
  const runtime = await openPluginRuntime({sandbox, pluginId: 'x', storage, cache: new PluginCache(), crypto: backend,
    bundle: `module.exports={run() { const c=require('crypto'); return {hash:c.createHash('sha256').update('abc').digest('hex'), hmac:c.createHmac('sha256','key').update('data').digest('hex'), random:Array.from(c.randomBytes(3)), uuid:c.randomUUID()}; }}`});
  assert.deepEqual(await runtime.call('run', []), {
    hash: crypto.createHash('sha256').update('abc').digest('hex'),
    hmac: crypto.createHmac('sha256', 'key').update('data').digest('hex'),
    random: [7, 7, 7], uuid: '00000000-0000-4000-8000-000000000000',
  });
  runtime.dispose();
});

test('源 polyfill 的 CBC、GCM 和 PBKDF2 与 Node crypto 向量一致', async () => {
  const {openPluginRuntime} = await import('../src/plugin/openPluginRuntime');
  const {PluginCache} = await import('../src/plugin/cacheRoutes');
  const c = await import('node:crypto');
  const {sandbox} = mockSandbox();
  const storage = {getString: (_key: string) => undefined, set: (_key: string, _value: string) => {}};
  const backend = {
    digest(alg: string, input: Uint8Array) { const v = c.createHash(alg).update(input).digest(); return {hex: v.toString('hex'), base64: v.toString('base64')}; },
    hmac(alg: string, key: Uint8Array, input: Uint8Array) { const v = c.createHmac(alg, key).update(input).digest(); return {hex: v.toString('hex'), base64: v.toString('base64')}; },
    randomBytes: (n: number) => c.randomBytes(n), randomUUID: () => c.randomUUID(),
    pbkdf2(password: Uint8Array, salt: Uint8Array, iterations: number, length: number) { const v = c.pbkdf2Sync(password, salt, iterations, length, 'sha256'); return {hex: v.toString('hex'), base64: v.toString('base64')}; },
    timingSafeEqual: (a: Uint8Array, b: Uint8Array) => a.length === b.length && c.timingSafeEqual(a, b),
    aes(mode: 'cbc' | 'gcm', encrypt: boolean, data: Uint8Array, key: Uint8Array, iv: Uint8Array, aad: Uint8Array | null) {
      const name = `aes-${key.length * 8}-${mode}`;
      const cipher: any = encrypt ? c.createCipheriv(name, key, iv) : c.createDecipheriv(name, key, iv);
      const payload = Buffer.from(data);
      if (mode === 'gcm') { if (aad) cipher.setAAD(aad); if (!encrypt) cipher.setAuthTag(payload.subarray(-16)); }
      const body = mode === 'gcm' && !encrypt ? payload.subarray(0, -16) : payload;
      const parts = [cipher.update(body), cipher.final()];
      if (mode === 'gcm' && encrypt) parts.push(cipher.getAuthTag());
      return {base64: Buffer.concat(parts).toString('base64')};
    },
  };
  const runtime = await openPluginRuntime({sandbox, pluginId: 'crypto', storage, cache: new PluginCache(), crypto: backend,
    bundle: `module.exports={run() { const c=require('crypto'); const input='aGVsbG8='; const cbc=c.aesCbcPkcs7EncryptB64(input,'1234567890123456','abcdefghijklmnop'); const gcm=c.aesGcmEncryptB64(input,'1234567890123456','abcdefghijkl',null); return {cbc, plain:c.aesCbcPkcs7DecryptB64(cbc,'1234567890123456','abcdefghijklmnop'), gcm, gplain:c.aesGcmDecryptB64(gcm,'1234567890123456','abcdefghijkl',null), derived:c.pbkdf2Sync('password','salt',2,32,'sha256').toString('hex'), equal:c.timingSafeEqual(new Uint8Array([1]),new Uint8Array([1]))}; }}`});
  const out = await runtime.call('run', []) as {cbc: string; plain: string; gcm: string; gplain: string; derived: string; equal: boolean};
  const cipher = c.createCipheriv('aes-128-cbc', Buffer.from('1234567890123456'), Buffer.from('abcdefghijklmnop'));
  assert.equal(out.cbc, Buffer.concat([cipher.update('hello'), cipher.final()]).toString('base64'));
  assert.equal(out.plain, 'aGVsbG8='); assert.equal(out.gplain, 'aGVsbG8=');
  assert.equal(out.derived, c.pbkdf2Sync('password', 'salt', 2, 32, 'sha256').toString('hex'));
  assert.equal(out.equal, true);
  runtime.dispose();
});

test('源异步加密桥传输和回收二进制参数及结果', async () => {
  const {openPluginRuntime} = await import('../src/plugin/openPluginRuntime');
  const {PluginCache} = await import('../src/plugin/cacheRoutes');
  const crypto = await import('node:crypto');
  const {sandbox} = mockSandbox();
  const storage = {getString: (_key: string) => undefined, set: (_key: string, _value: string) => {}};
  const backend = {
    digest(algorithm: string, input: Uint8Array) { const result = crypto.createHash(algorithm).update(input).digest(); return {hex: result.toString('hex'), base64: result.toString('base64')}; },
    hmac(algorithm: string, key: Uint8Array, input: Uint8Array) { const result = crypto.createHmac(algorithm, key).update(input).digest(); return {hex: result.toString('hex'), base64: result.toString('base64')}; },
    randomBytes: (n: number) => crypto.randomBytes(n), randomUUID: () => crypto.randomUUID(),
    pbkdf2() { throw new Error('unused'); }, timingSafeEqual() { throw new Error('unused'); },
    aes(mode: 'ecb' | 'cbc' | 'gcm', encrypt: boolean, input: Uint8Array, key: Uint8Array, iv: Uint8Array) {
      const actualIv = mode === 'ecb' ? null : iv;
      const cipher = encrypt ? crypto.createCipheriv(`aes-${key.length * 8}-${mode}`, key, actualIv) : crypto.createDecipheriv(`aes-${key.length * 8}-${mode}`, key, actualIv);
      return {base64: Buffer.concat([cipher.update(input), cipher.final()]).toString('base64')};
    },
  };
  const runtime = await openPluginRuntime({sandbox, pluginId: 'async-crypto', storage, cache: new PluginCache(), crypto: backend,
    bundle: `module.exports={async run() { const c=require('crypto'); const d=new Uint8Array([1,2,255]); const key=new Uint8Array(16); const iv=new Uint8Array(16); const hash=await c.md5(d); const mac=await c.hmacSha256(key,d); const encrypted=await c.aesCbcPkcs7Encrypt(d,key,iv); const plain=await c.aesCbcPkcs7Decrypt(encrypted,key,iv); const ecb=await c.aesEcbPkcs7Encrypt(d,key); const eplain=await c.aesEcbPkcs7Decrypt(ecb,key); return {hash,mac,plain:Array.from(plain),ecb:Array.from(ecb),eplain:Array.from(eplain)}; }}`});
  const result = await runtime.call('run', []) as {hash: string; mac: string; plain: number[]; ecb: number[]; eplain: number[]};
  assert.equal(result.hash, crypto.createHash('md5').update(new Uint8Array([1, 2, 255])).digest('hex'));
  assert.equal(result.mac, crypto.createHmac('sha256', new Uint8Array(16)).update(new Uint8Array([1, 2, 255])).digest('hex'));
  assert.deepEqual(result.plain, [1, 2, 255]);
  const cipher = crypto.createCipheriv('aes-128-ecb', new Uint8Array(16), null);
  assert.deepEqual(result.ecb, Array.from(Buffer.concat([cipher.update(new Uint8Array([1, 2, 255])), cipher.final()])));
  assert.deepEqual(result.eplain, [1, 2, 255]);
  runtime.dispose();
});

test('阅读快照适配器通过插件运行时调用并解析章节', async () => {
  const {fetchReadSnapshot} = await import('../src/reader/readSnapshot');
  const {sandbox} = mockSandbox();
  const runtime = new PluginRuntime(sandbox, 'reader', new Map(), []);
  runtime.load(`module.exports = {async getReadSnapshot(args) { return {data: {comic: {title:'测试'}, chapter: {id: args.chapterId, pages: [{id:'p',path:'image'}]}}}; }}`);
  const snapshot = await fetchReadSnapshot(runtime, {comicId:'c', order:1, chapters:[], requestId:'r', logicalKey:'l', storageChapterId:'s', chapterExtern:{}, hashChapterId: x => x});
  assert.equal(snapshot.epId, 'l');
  assert.equal(snapshot.docs[0].path, 'image');
  assert.equal(snapshot.docs[0].storageChapterId, 's');
  runtime.dispose();
});

test('图片二进制结果保留切片和 HTTP 元信息，拒绝普通对象', async () => {
  const {HTTP_BOOTSTRAP} = await import('../src/plugin/httpBridge');
  const {sandbox} = mockSandbox();
  const runtime = new PluginRuntime(sandbox, 'image', new Map(), [HTTP_BOOTSTRAP]);
  runtime.load(`module.exports={typed() { const b = new Uint8Array([0,1,2,3]); b.buffer.__breezeHttpStatus=206; b.buffer.__breezeHttpBodyLength=4; return b.subarray(1,3); }, pooled() { const id=__native_buffer_put_raw_with_http_response(new Uint8Array([7,8]),200,2); return {nativeBufferId:id}; }, invalid() { return {value:1}; }, fail() { const e = new Error('not found'); e.status=404; throw e; }}`);
  const typed = await runtime.callImage('typed', []);
  assert.deepEqual(Array.from(typed.bytes), [1,2]); assert.equal(typed.statusCode, 206); assert.equal(typed.responseBodyLength, 4);
  const pooled = await runtime.callImage('pooled', []);
  assert.deepEqual(Array.from(pooled.bytes), [7,8]); assert.equal(pooled.statusCode, 200);
  await assert.rejects(runtime.callImage('invalid', []), /未返回二进制/);
  await assert.rejects(runtime.callImage('fail', []), (error: any) => error.statusCode === 404 && /not found/.test(error.message));
  runtime.dispose();
});

test('源 native 和 bridge 共享字节池，支持变换、链式操作和 gzip', async () => {
  const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');
  const {PluginCache}=await import('../src/plugin/cacheRoutes');
  const zlib=await import('node:zlib');
  const {sandbox}=mockSandbox();
  const runtime=await openPluginRuntime({sandbox,pluginId:'native',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),bundle:`module.exports={async run(){
    const a=await native.put(new Uint8Array([1,2,3]));
    const b=await bridge.call('native.put',new Uint8Array([3,2,1]));
    const x=await bridge.call('native.exec','xor',a,null,b);
    const xor=Array.from(await native.take(x));
    const input=await native.put(new Uint8Array([0,100,255,7,9]));
    const out=await native.execChain(input,['invert','noop']);
    const chain=Array.from(await native.take(out));
    const gz=await native.gzipCompress(new Uint8Array([4,5,6]));
    const plain=Array.from(await native.gzipDecompress(gz));
    const bzip=await bridge.gzipCompress(new Uint8Array([8,9]));
    const bplain=Array.from(await bridge.gzipDecompress(bzip));
    const external=Array.from(await native.gzipDecompress(new Uint8Array(${JSON.stringify([...zlib.gzipSync(Buffer.from([11,12,13]))])})));
    const grayId=await native.put(new Uint8Array([255,0,0,37,0,255,0,60,9]));
    const gray=Array.from(await native.take(await native.exec('grayscale_rgba',grayId)));
    return {xor,chain,plain,bplain,external,gray,compressed:Array.from(gz)};
  }}`});
  try{const result=await runtime.call('run',[]) as {xor:number[];chain:number[];plain:number[];bplain:number[];external:number[];gray:number[];compressed:number[]};assert.deepEqual(result.xor,[2,0,2]);assert.deepEqual(result.chain,[255,155,0,248,246]);assert.deepEqual(result.plain,[4,5,6]);assert.deepEqual(result.bplain,[8,9]);assert.deepEqual(result.external,[11,12,13]);assert.deepEqual(result.gray,[76,76,76,37,150,150,150,60,9]);assert.deepEqual([...zlib.gunzipSync(Buffer.from(result.compressed))],[4,5,6]);}finally{runtime.dispose();}
});

test('native 操作缺少附加输入时保留原缓冲，其他失败不伪造结果', async () => {
  const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');
  const {PluginCache}=await import('../src/plugin/cacheRoutes');
  const {sandbox}=mockSandbox();
  const runtime=await openPluginRuntime({sandbox,pluginId:'native',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),bundle:`module.exports={async run(){
    const id=await native.put(new Uint8Array([1,2]));let missing=false;
    try{await native.exec('xor',id,null,999999);}catch(_){missing=true;}
    const retained=Array.from(await native.take(id));
    const bad=await native.put(new Uint8Array([1]));let invalid=false;
    try{await native.exec('unsupported',bad);}catch(_){invalid=true;}
    let consumed=false;try{await native.take(bad);}catch(_){consumed=true;}
    const bridgeId=await native.put(new Uint8Array([7]));let bridgeError='';
    try{await bridge.call('native.exec','xor',bridgeId,null,999999);}catch(e){bridgeError=String(e.message);}
    const bridgeRetained=Array.from(await native.take(bridgeId));
    return {missing,retained,invalid,consumed,bridgeError,bridgeRetained};
  }}`});
  try{assert.deepEqual(await runtime.call('run',[]),{missing:true,retained:[1,2],invalid:true,consumed:true,bridgeError:'[BRIDGE_CALL_FAILED] extra input id does not exist',bridgeRetained:[7]});}finally{runtime.dispose();}
});

test('安装检查只读取元数据而不执行插件 init',async()=>{
  const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');
  const {PluginCache}=await import('../src/plugin/cacheRoutes');
  const {sandbox}=mockSandbox();
  const runtime=await openPluginRuntime({sandbox,pluginId:'inspect',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),initialize:false,bundle:`module.exports={init(){throw Error('should not run')},getInfo(){return {uuid:'test-source'}}}`});
  try{assert.deepEqual(await runtime.call('getInfo',[{}]),{uuid:'test-source'});}finally{runtime.dispose();}
});

test('HTTP 等待宿主完成事件而不持续创建轮询定时器',async()=>{
  const {HTTP_BOOTSTRAP,HTTP_ROUTE,createHttpRoute}=await import('../src/plugin/httpBridge');
  const {sandbox}=mockSandbox();let timers=0;const register=sandbox.registerHostCallback.bind(sandbox);
  sandbox.registerHostCallback=(id,callback)=>register(id,(action,args)=>{if(action==='timer.start')timers++;return callback(action,args);});
  let release!:(response:Response)=>void;
  const fetchImpl:typeof fetch=async()=>new Promise<Response>(resolve=>{release=resolve;});
  const runtime=new PluginRuntime(sandbox,'event-http',new Map([[HTTP_ROUTE,createHttpRoute(fetchImpl)]]),[HTTP_BOOTSTRAP]);
  runtime.load(`module.exports={async run(){const r=JSON.parse(await __http_request_promise('GET','https://example.test','{}',null,null));return r.status}}`);
  const pending=runtime.call('run',[]);await new Promise(resolve=>setTimeout(resolve,25));
  assert.equal(timers,0);release(new Response('ok',{status:200}));assert.equal(await pending,200);assert.equal(timers,0);runtime.dispose();
});

test('多个 HTTP 任务可乱序完成，失败唤醒各自请求',async()=>{
  const {HTTP_BOOTSTRAP,HTTP_ROUTE,createHttpRoute}=await import('../src/plugin/httpBridge');
  const {sandbox}=mockSandbox();const pending=new Map<string,{resolve:(r:Response)=>void;reject:(e:Error)=>void}>();
  const fetchImpl:typeof fetch=async input=>new Promise<Response>((resolve,reject)=>{pending.set(String(input),{resolve,reject});});
  const runtime=new PluginRuntime(sandbox,'parallel-http',new Map([[HTTP_ROUTE,createHttpRoute(fetchImpl)]]),[HTTP_BOOTSTRAP]);
  runtime.load(`module.exports={async run(){const go=url=>__http_request_promise('GET',url,'{}',null,null).then(JSON.parse);return await Promise.all([go('https://a.test/'),go('https://b.test/')])}}`);
  const result=runtime.call('run',[]);await new Promise(resolve=>setTimeout(resolve,0));
  pending.get('https://b.test/')!.reject(Error('network failed'));pending.get('https://a.test/')!.resolve(new Response('ok',{status:201}));
  const values=await result as Array<{ok:boolean;status?:number;error?:string}>;assert.equal(values[0].status,201);assert.equal(values[1].ok,false);assert.match(values[1].error??'',/network failed/);runtime.dispose();
});

test('无 init 的图源正常打开，QuickJS 仅有栈时使用原始消息识别',async()=>{
 const {openPluginRuntime,isMissingPluginInit}=await import('../src/plugin/openPluginRuntime');
 const {PluginCache}=await import('../src/plugin/cacheRoutes');
 assert.equal(isMissingPluginInit(new PluginInvocationError('    at <anonymous> (bundle.js:1)',null,null,'target is not function: init')),true);
 assert.equal(isMissingPluginInit(new PluginInvocationError('    at <anonymous> (bundle.js:1)',null,null,'connection failed')),false);
 const {sandbox}=mockSandbox(),options={sandbox,pluginId:'no-init',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache()};
 const runtime=await openPluginRuntime({...options,bundle:'module.exports={getInfo(){return {uuid:"no-init"}}}'});
 try{assert.deepEqual(await runtime.call('getInfo',[{}]),{uuid:'no-init'});}finally{runtime.dispose();}
 await assert.rejects(openPluginRuntime({...options,bundle:'module.exports={init(){throw Error("broken init")}}'}),/broken init/);
});

test('图源经源 bridge 调用宿主 toast 并继续执行',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {createDartToolRoutes}=await import('../src/plugin/dartToolRoutes');
 const messages:unknown[]=[],{sandbox}=mockSandbox();
 const hostRoutes=createDartToolRoutes({appVersion:'3',locales:()=>[],timeZone:()=>'',offsetMinutes:()=>0,showToast:async value=>{messages.push(value);}});
 const runtime=await openPluginRuntime({sandbox,pluginId:'toast',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),hostRoutes,bundle:`module.exports={async run(){await bridge.call('flutter.showToast',JSON.stringify({message:'图源提示',level:'success'}));return {ok:true}}}`});
 try{assert.deepEqual(await runtime.call('run',[{}]),{ok:true});assert.deepEqual(messages,[{title:'图源提示',type:'success',duration:2000}]);}finally{runtime.dispose();}
});

test('图源通过原始 fetch polyfill 发送含文件的 multipart 请求',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {sandbox}=mockSandbox();
 let contentType='',body=Buffer.alloc(0);
 const fetchImpl:typeof fetch=async(_input,init)=>{contentType=String((init?.headers as Record<string,string>)['content-type']);body=Buffer.from(init?.body as ArrayBuffer);return new Response('ok');};
 const runtime=await openPluginRuntime({sandbox,pluginId:'multipart',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),fetchImpl,bundle:`module.exports={async run(){const data=new FormData();data.append('title','hello');data.append('upload',new File([new Uint8Array([0,255,128])],'x.bin',{type:'application/octet-stream'}));const r=await fetch('https://example.test/upload',{method:'POST',body:data});return {result:await r.text()};}}`});
 try{assert.deepEqual(await runtime.call('run',[{}]),{result:'ok'});assert.match(contentType,/^multipart\/form-data; boundary=/);assert.ok(body.includes(Buffer.from([0,255,128])));assert.ok(body.includes(Buffer.from('filename="x.bin"')));assert.ok(body.includes(Buffer.from('hello')));}finally{runtime.dispose();}
});

test('图源调用 OpenCC 桥并按内置配置转换，非法配置报错',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {sandbox}=mockSandbox();
 const runtime=await openPluginRuntime({sandbox,pluginId:'opencc',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),bundle:`module.exports={async run(){return await bridge.call('opencc.convert',{text:'繁體中文',config:'t2s.json'})},async invalid(){return await bridge.call('opencc.convert',{text:'x',config:'bad.json'})}}`});
 try{assert.equal(await runtime.call('run',[]),'繁体中文');await assert.rejects(runtime.call('invalid',[]),/unsupported opencc/);}finally{runtime.dispose();}
});

test('OpenCC 支持源端各内置配置及参数校验',async()=>{
 const {openccRoute}=await import('../src/plugin/openccRoute');const signal=new AbortController().signal;
 const cases:Record<string,[string,string]>={'s2t.json':['开放中文转换','開放中文轉換'],'t2s.json':['繁體中文','繁体中文'],'s2tw.json':['开放','開放'],'tw2s.json':['開放','开放'],'s2hk.json':['开放','開放'],'hk2s.json':['開放','开放'],'s2twp.json':['软件','軟體'],'tw2sp.json':['軟體','软件'],'t2tw.json':['繁體','繁體'],'tw2t.json':['繁體','繁體'],'t2hk.json':['繁體','繁體'],'hk2t.json':['繁體','繁體'],'jp2t.json':['漢字','漢字'],'t2jp.json':['漢字','漢字']};
 for(const [config,[input,expected]] of Object.entries(cases))assert.equal(await openccRoute([{text:input,config}],signal),expected,config);
 assert.throws(()=>openccRoute([null],signal),/object/);assert.throws(()=>openccRoute([{config:'t2s.json'}],signal),/text/);assert.throws(()=>openccRoute([{text:'x'}],signal),/config/);assert.throws(()=>openccRoute([{text:'x',config:'toString'}],signal),/unsupported/);
});

test('图片任务取消后图源可同步观察其任务组标记，重新开始会清除',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {sandbox}=mockSandbox();
 const runtime=await openPluginRuntime({sandbox,pluginId:'groups',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),bundle:`module.exports={async image(){await new Promise(r=>setTimeout(r,20));return new Uint8Array([1])},check(key){return bridge.call('runtime.is_task_group_cancelled',key)}}`});
 const controller=new AbortController();
 try{const pending=runtime.callImage('image',[],{signal:controller.signal,taskGroupKey:'group-a'});assert.equal(await runtime.call('check',['group-a']),false);controller.abort();await assert.rejects(pending,/取消/);assert.equal(await runtime.call('check',['group-a']),true);assert.equal(await runtime.call('check',['other']),false);await runtime.callImage('image',[],{taskGroupKey:'group-a'});assert.equal(await runtime.call('check',['group-a']),false);}finally{runtime.dispose();}
});

test('任务组取消标记在源端同样的 120 秒后过期',async()=>{
 const {TaskGroups}=await import('../src/plugin/taskGroups');let now=0;const groups=new TaskGroups(()=>now);groups.cancel('x');assert.equal(groups.isCancelled('x'),true);now=120000;assert.equal(groups.isCancelled('x'),false);groups.cancel(' ');assert.equal(groups.isCancelled(' '),false);
});

test('图源二进制输入经过裁剪桥并得到普通字节数组',async()=>{
 const {openPluginRuntime}=await import('../src/plugin/openPluginRuntime');const {PluginCache}=await import('../src/plugin/cacheRoutes');const {createImageCropRoute}=await import('../src/plugin/imageCropRoute');const {sandbox}=mockSandbox();
 const route=createImageCropRoute(bytes=>({width:2,height:1,crop:r=>Uint8Array.of(bytes[r.x]),dispose(){}}));
 const runtime=await openPluginRuntime({sandbox,pluginId:'crop',storage:{getString:()=>undefined,set:()=>{}},cache:new PluginCache(),hostRoutes:new Map([['image.crop_by_regions',route]]),bundle:`module.exports={async run(){return await bridge.call('image.crop_by_regions',new Uint8Array([17,29]),[{number:2,x:1,y:0,width:1,height:1},{number:1,x:0,y:0,width:1,height:1}])}}`});
 try{assert.deepEqual(await runtime.call('run',[]),[{number:2,imgData:[29]},{number:1,imgData:[17]}]);}finally{runtime.dispose();}
});
