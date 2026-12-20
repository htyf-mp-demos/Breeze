export type SearchAttempt={page:number;jump:boolean;query:string;extern:Record<string,unknown>};
/** 保存一次请求的参数，以便失败后不受输入框或响应状态变化影响。 */
export function makeSearchAttempt(page:number,jump:boolean,query:string,extern:Record<string,unknown>,responseExtern?:Record<string,unknown>):SearchAttempt{
 return {page,jump,query,extern:{...(page===1&&!jump?extern:responseExtern??extern)}};
}

/** 源版重试使用页面上一次成功保存的事件；首次失败时使用初始事件。 */
export function makeSearchRetry(saved:SearchAttempt|null,failed:SearchAttempt,reset=true):SearchAttempt{
 const event=saved??failed;
 return {...event,jump:reset,extern:{...event.extern}};
}
