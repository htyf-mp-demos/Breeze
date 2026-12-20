/** 解压缓存只删除曾由本应用登记的 UUID 目录。 */
const stagingKey='reader:comic-import:staging:v1';
const validId=(value:string)=>/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
type Store={getString:(key:string)=>string|undefined;set:(key:string,value:string)=>void};
export class ComicImportStageCleanup {
 private active=new Set<string>();
 private recovering:Promise<number>|null=null;
 constructor(private readonly store:Store,private readonly remove:(id:string)=>Promise<void>,private readonly key=stagingKey,private readonly validate=validId){}
 private read():string[]{
  const raw=this.store.getString(this.key);if(!raw)return [];
  let value:unknown;try{value=JSON.parse(raw);}catch{throw new Error('漫画导入缓存记录损坏');}
  if(!Array.isArray(value)||value.some(id=>typeof id!=='string'||!this.validate(id))||new Set(value).size!==value.length)throw new Error('漫画导入缓存记录损坏');
  return value;
 }
 private write(ids:string[]):void{this.store.set(this.key,JSON.stringify(ids));}
 /** 必须在创建目录前登记；活跃目录不会被启动清理删除。 */
 begin(id:string):void{
  if(!this.validate(id))throw new Error('漫画导入缓存 ID 无效');
  const ids=this.read();if(ids.includes(id))throw new Error('漫画导入缓存目录已登记');
  this.active.add(id);try{this.write([...ids,id]);}catch(error){this.active.delete(id);throw error;}
 }
 async finish(id:string):Promise<void>{
  if(!this.validate(id)||!this.read().includes(id))throw new Error('漫画导入缓存目录未登记');
  try{await this.remove(id);this.write(this.read().filter(value=>value!==id));}finally{this.active.delete(id);}
 }
 /** 删除失败保留登记并计数，之后启动或下一次导入时重试。 */
 recover():Promise<number>{
  if(this.recovering)return this.recovering;
  const run=async()=>{let failed=0;for(const id of this.read()){if(this.active.has(id))continue;try{await this.remove(id);this.write(this.read().filter(value=>value!==id));}catch{failed++;}}return failed;};
  this.recovering=run().finally(()=>{this.recovering=null;});return this.recovering;
 }
}
