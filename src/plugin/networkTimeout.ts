/** 限制完整响应（包括读取响应体）的耗时，并在超时时中止底层请求。 */
export async function withNetworkTimeout<T>(operation:(signal:AbortSignal)=>Promise<T>,timeoutMs:number):Promise<T>{
 const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
 const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{const error=new Error('请求超时');error.name='TimeoutError';reject(error);controller.abort();},timeoutMs);});
 try{return await Promise.race([operation(controller.signal),timeout]);}
 finally{if(timer!==undefined)clearTimeout(timer);}
}
