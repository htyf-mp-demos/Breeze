/** 保留 Dart DateTime 的微秒精度，未标记时区的时间按设备本地时区解释。 */
export function timestampMicros(value:string):bigint {
  const match=/^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.(\d{1,6}))?(Z|[+-]\d\d:\d\d)?$/.exec(value);
  if(!match)throw new Error('同步记录更新时间格式无效');
  const millis=Date.parse(`${match[1]}.${(match[2]??'').padEnd(3,'0').slice(0,3)}${match[3]??''}`);
  if(!Number.isFinite(millis))throw new Error('同步记录更新时间无效');
  return BigInt(millis)*1000n+BigInt(Number((match[2]??'').padEnd(6,'0').slice(3,6)));
}

/** 坏时间排在有效时间之后，避免单条损坏记录影响整个书架。 */
export function compareTimestampsDescending(a:unknown,b:unknown):number {
  const parse=(value:unknown)=>{try{return typeof value==='string'?timestampMicros(value):null;}catch{return null;}};
  const left=parse(a),right=parse(b);
  if(left===right)return 0;if(left===null)return 1;if(right===null)return -1;
  return left>right?-1:1;
}
