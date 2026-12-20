import type {BridgeRoute} from './bridgeTasks';
import {sendPluginHttpRequest, type PluginHttpRequest} from './httpTransport';

/** 内部路由名，仅供 __http_request_promise 适配器调用。 */
export const HTTP_ROUTE = '__breeze.http';

/** 使用可注入 fetch 的 HTTP 路由；调用方须并入 PluginRuntime 的异步 routes。 */
export function createHttpRoute(fetchImpl: typeof fetch = fetch): BridgeRoute {
  return async (args, signal) => {
    const request = args[0];
    if (!request || typeof request !== 'object') throw new TypeError('HTTP 请求无效');
    const r = request as PluginHttpRequest;
    if (typeof r.method !== 'string' || typeof r.url !== 'string' || !r.headers || typeof r.headers !== 'object' || Array.isArray(r.headers)) {
      throw new TypeError('HTTP 请求字段无效');
    }
    return sendPluginHttpRequest(r, signal, fetchImpl);
  };
}

/**
 * 供隔离上下文执行的 HTTP/字节池适配脚本。
 * 内存池与上下文同寿命；网络配置仍需与源端逐项对齐。
 */
export const HTTP_BOOTSTRAP = `(() => {
  const buffers = new Map();
  const requests = new Map();
  const fetchStates = new Map();
  let stateId = 1;
  let stateOps = 0;
  let bufferId = 1;
  function collectStates() {
    const now = Date.now();
    for (const [id, state] of fetchStates) if (now - state.createdAt > 1800000) fetchStates.delete(id);
  }
  function stateFor(id) {
    if (stateOps++ % 256 === 0) collectStates();
    return fetchStates.get(Number(id));
  }
  globalThis.__fetch_state_register = (offloaded, nativeBody) => {
    collectStates();
    const id = stateId++;
    fetchStates.set(id, {offloaded, nativeBody, consumed: false, offloadTaken: false, createdAt: Date.now()});
    return id;
  };
  globalThis.__fetch_state_try_consume = id => {
    const state = stateFor(id);
    if (!state || state.consumed) return false;
    state.consumed = true;
    return true;
  };
  globalThis.__fetch_state_can_clone = id => {
    const state = stateFor(id);
    return !!state && !state.consumed && !state.offloaded && !state.nativeBody;
  };
  globalThis.__fetch_state_take_offloaded = id => {
    const state = stateFor(id);
    if (!state || !state.offloaded || state.offloadTaken || state.consumed) return false;
    state.offloadTaken = true;
    state.consumed = true;
    return true;
  };
  function bytes(input) {
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if (Array.isArray(input)) return Uint8Array.from(input);
    throw new TypeError('buffer input invalid');
  }
  function put(input, status, length) {
    const copy = Uint8Array.from(bytes(input));
    if (status !== undefined) {
      copy.buffer.__breezeHttpStatus = status;
      copy.buffer.__breezeHttpBodyLength = length;
    }
    const id = bufferId++;
    buffers.set(id, copy);
    return id;
  }
  function clone(id) {
    const item = buffers.get(Number(id));
    if (!item) throw new Error('native buffer not found');
    const copy = item.slice();
    if (item.buffer.__breezeHttpStatus !== undefined) {
      copy.buffer.__breezeHttpStatus = item.buffer.__breezeHttpStatus;
      copy.buffer.__breezeHttpBodyLength = item.buffer.__breezeHttpBodyLength;
    }
    return copy;
  }
  globalThis.__native_buffer_put_raw = input => put(input);
  globalThis.__native_buffer_put_binary = globalThis.__native_buffer_put_raw;
  globalThis.__native_buffer_put_raw_with_http_response = (input, status, length) => put(input, status, length);
  globalThis.__native_buffer_clone_typed = id => clone(id).buffer;
  globalThis.__native_buffer_clone_raw = id => clone(id);
  globalThis.__native_buffer_take_typed = id => { const out = clone(id); buffers.delete(Number(id)); return out.buffer; };
  globalThis.__native_buffer_take_raw = id => { const out = clone(id); buffers.delete(Number(id)); return out; };
  globalThis.__native_buffer_free = id => JSON.stringify({ok: true, freed: buffers.delete(Number(id))});
  globalThis.__native_buffer_put = raw => { try { return JSON.stringify({ok:true,id:put(JSON.parse(raw))}); } catch (e) { return JSON.stringify({ok:false,error:String(e.message || e)}); } };
  globalThis.__native_buffer_take = id => { try { const data=Array.from(__native_buffer_take_raw(id)); return JSON.stringify({ok:true,data}); } catch (e) { return JSON.stringify({ok:false,error:String(e.message || e)}); } };
  function applyNative(op, input, extra) {
    const out=Uint8Array.from(input);
    if(op==='noop')return out;
    if(op==='invert'){for(let i=0;i<out.length;i++)out[i]=255-out[i];return out;}
    if(op==='grayscale_rgba'){for(let i=0;i+3<out.length;i+=4){const r=Math.fround(Math.fround(.299)*out[i]),g=Math.fround(Math.fround(.587)*out[i+1]),b=Math.fround(Math.fround(.114)*out[i+2]);const y=Math.round(Math.fround(Math.fround(r+g)+b));out[i]=y;out[i+1]=y;out[i+2]=y;}return out;}
    if(op==='xor'){if(!extra)throw new Error('xor requires a second input');if(extra.length!==out.length)throw new Error('xor inputs must have the same length');for(let i=0;i<out.length;i++)out[i]^=extra[i];return out;}
    if(op==='gzip_compress')return globalThis.fflate.gzipSync(out,{mtime:0});
    if(op==='gzip_decompress')return globalThis.fflate.gunzipSync(out);
    throw new Error('unsupported native op: '+op);
  }
  function nativeRun(op,inputId,extraId) {
    const input=buffers.get(Number(inputId));if(!input)throw new Error('input id does not exist');
    buffers.delete(Number(inputId));
    let extra;
    if(extraId!==null&&extraId!==undefined){extra=buffers.get(Number(extraId));if(!extra){buffers.set(Number(inputId),input);throw new Error('extra input id does not exist');}buffers.delete(Number(extraId));}
    return put(applyNative(String(op),input,extra));
  }
  globalThis.__native_exec=(op,inputId,_args,extraId)=>{try{return JSON.stringify({ok:true,id:nativeRun(op,inputId,extraId)});}catch(e){return JSON.stringify({ok:false,error:String(e.message || e)});}};
  globalThis.__native_exec_chain=(inputId,stepsJson)=>{
    try{
      const steps=JSON.parse(stepsJson);
      if(!Array.isArray(steps)||!steps.length||steps.some(step=>!step||typeof step!=='object'||typeof step.op!=='string'||!step.op))throw new Error('steps must be a non-empty array of operations');
      let current=buffers.get(Number(inputId));if(!current)throw new Error('input id does not exist');buffers.delete(Number(inputId));
      for(const step of steps){let extra;if(step.extraInputId!==null&&step.extraInputId!==undefined){extra=buffers.get(Number(step.extraInputId));if(!extra)throw new Error('extra input id does not exist');buffers.delete(Number(step.extraInputId));}current=applyNative(step.op,current,extra);}
      return JSON.stringify({ok:true,id:put(current)});
    }catch(e){return JSON.stringify({ok:false,error:String(e.message || e)});}
  };
  const localNames=new Set(['native.put','native.take','native.exec','compression.gzip_compress','compression.gzip_decompress']);
  const originalMode=globalThis.__host_call_route_mode,originalSync=globalThis.__host_call;
  globalThis.__host_call_route_mode=name=>localNames.has(name)?'async':originalMode(name);
  globalThis.__host_call=(name,argsJson)=>{
    if(!localNames.has(name))return originalSync(name,argsJson);
    try{
      const args=JSON.parse(argsJson);
      const localBytes=value=>{if(value&&typeof value==='object'&&value.__hostArgKind==='bytes')return __native_buffer_take_raw(value.nativeBufferId);if(Array.isArray(value)&&value.some(v=>!Number.isInteger(v)||v<0||v>255))throw new TypeError('bytes must be unsigned byte values');return bytes(value);};
      let data;
      if(name==='native.put')data=put(localBytes(args[0]));
      else if(name==='native.take'){if(!Number.isSafeInteger(args[0])||args[0]<0)throw new TypeError('invalid buffer id');data=Array.from(__native_buffer_take_raw(args[0]));}
      else if(name==='native.exec'){if(typeof args[0]!=='string'||!Number.isSafeInteger(args[1])||args[1]<0)throw new TypeError('invalid native operation');data=nativeRun(args[0],args[1],Number.isSafeInteger(args[3])&&args[3]>=0?args[3]:null);}
      else {const result=applyNative(name==='compression.gzip_compress'?'gzip_compress':'gzip_decompress',localBytes(args[0]));data={__hostProtocol:'bridge-binary-v1',__hostReturnKind:'bytes',nativeBufferId:put(result)};}
      return JSON.stringify({ok:true,data});
    }catch(e){return JSON.stringify({ok:false,errorInfo:{code:'BRIDGE_CALL_FAILED',message:String(e.message || e)}});}
  };
  // 源 bridge 会用 nativeBufferId 包装二进制参数；转移所有权后再跨 JSI。
  const originalStart = globalThis.__host_call_start;
  const originalTake = globalThis.__host_call_try_take;
  const binaryTasks = new Set();
  const localTasks = new Map();
  let nextLocalTask = Number.MAX_SAFE_INTEGER;
  function decodeArgs(value) {
    if (Array.isArray(value)) return value.map(decodeArgs);
    if (value && typeof value === 'object') {
      if (value.__hostArgKind === 'bytes') return Array.from(__native_buffer_take_raw(value.nativeBufferId));
      for (const key of Object.keys(value)) value[key] = decodeArgs(value[key]);
    }
    return value;
  }
  globalThis.__host_call_start = (name, args) => {
    if (localNames.has(name)) {
      const id = nextLocalTask--;
      localTasks.set(id, globalThis.__host_call(name, args));
      return JSON.stringify({ok: true, data: {id}});
    }
    const started = originalStart(name, JSON.stringify(decodeArgs(JSON.parse(args))));
    const parsed = JSON.parse(started);
    if (parsed.ok && name.startsWith('crypto.')) binaryTasks.add(parsed.data.id);
    return started;
  };
  globalThis.__host_call_try_take = id => {
    if (localTasks.has(id)) {
      const result = localTasks.get(id);
      localTasks.delete(id);
      return JSON.stringify({ok: true, done: true, result});
    }
    const raw = originalTake(id);
    if (!binaryTasks.has(id)) return raw;
    const tick = JSON.parse(raw);
    if (!tick.ok || tick.done) binaryTasks.delete(id);
    if (tick.ok && tick.done) {
      const result = JSON.parse(tick.result);
      if (result.ok && result.data && Array.isArray(result.data.__breezeBinaryResult)) {
        const nativeBufferId = put(result.data.__breezeBinaryResult);
        result.data = {__hostProtocol: 'bridge-binary-v1', __hostReturnKind: 'bytes', nativeBufferId};
        tick.result = JSON.stringify(result);
        return JSON.stringify(tick);
      }
    }
    return raw;
  };
  const originalDrop = globalThis.__host_call_drop;
  globalThis.__host_call_drop = id => { binaryTasks.delete(id); if (localTasks.delete(id)) return; return originalDrop(id); };
  globalThis.__breeze_http_task_ready = id => {const state=requests.get(Number(id));if(state?.wake)state.wake();};
  globalThis.__http_request_promise = (method, url, headersJson, body, bodyId) => {
    let requestBody = null;
    if (bodyId !== null && bodyId !== undefined) requestBody = Array.from(__native_buffer_take_raw(bodyId));
    else if (body !== null && body !== undefined) requestBody = Array.from(new TextEncoder().encode(String(body)));
    const headers = JSON.parse(headersJson);
    const start = JSON.parse(__host_call_start('__breeze.http', JSON.stringify([{method, url, headers, body: requestBody}])));
    if (!start.ok) throw new Error(start.errorInfo?.message || 'HTTP task start failed');
    const id = start.data.id;
    const state = {canceled: false, wake: null};
    requests.set(id, state);
    const promise = (async () => {
      try {
        while (true) {
          if (state.canceled) return JSON.stringify({ok: false, error: '请求被取消', canceled: true});
          const tick = JSON.parse(__host_call_try_take(id));
          if (!tick.ok) return JSON.stringify({ok: false, error: tick.error || 'HTTP task failed'});
          if (tick.done) {
            const result = JSON.parse(tick.result);
            if (!result.ok) return JSON.stringify({ok: false, error: result.errorInfo?.message || '网络请求失败'});
            const response = result.data;
            const nativeBufferId = put(response.body, response.status, response.body.length);
            return JSON.stringify({ok: true, status: response.status, statusText: response.statusText, url: response.url, headers: response.headers, body: '', offloaded: true, nativeBufferId, offloadedBytes: response.body.length});
          }
          await new Promise(resolve => {state.wake=resolve;});
          state.wake=null;
        }
      } finally { requests.delete(id); __host_call_drop(id); }
    })();
    promise.__hostRequestId = id;
    return promise;
  };
  globalThis.__http_request_cancel = id => {
    const state = requests.get(Number(id));
    if (state) { state.canceled = true; __host_call_drop(Number(id)); if(state.wake)state.wake(); }
    return JSON.stringify({ok: true, canceled: !!state});
  };
})();`;
