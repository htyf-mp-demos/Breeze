/** 聚合搜索返回时，先取消等待中的操作，再考虑恢复首页图源。 */
export function aggregateBackAction(input:{pendingDetailOrigin:string|undefined;pendingSourceSearch:boolean;parentSource:string|undefined;currentSource:string}):'cancelDetail'|'cancelSourceSearch'|'restoreHome'|'leave' {
 if(input.pendingDetailOrigin==='aggregate')return 'cancelDetail';
 if(input.pendingSourceSearch)return 'cancelSourceSearch';
 if(input.parentSource&&input.parentSource!==input.currentSource)return 'restoreHome';
 return 'leave';
}

/** 单图源结果的返回优先取消局部选择、输入结果和待打开详情。 */
export function aggregateResultBackAction(input:{bookmarkPicking:boolean;searchResultFromInput:boolean;pendingDetailOrigin:string|undefined}):'cancelBookmark'|'editSearch'|'cancelDetail'|'leave' {
 if(input.bookmarkPicking)return 'cancelBookmark';
 if(input.searchResultFromInput)return 'editSearch';
 if(input.pendingDetailOrigin==='search')return 'cancelDetail';
 return 'leave';
}

/** 搜索在来源页面之上入栈，返回来源或切换主入口时移除搜索路由。 */
export function searchFlowAction(input:{screen:string;searchOrigin:string|null;top:string|undefined;restoringParent:boolean;pendingId:number|null}):'push'|'pop'|'none' {
 if(input.top==='SearchFlow'&&input.restoringParent&&(input.screen==='detail'||input.screen==='offlineDetail'))return 'pop';
 if(input.top==='SearchFlow'&&['home','cloudFavorites','favorites','history','downloads','discover','more'].includes(input.screen))return 'pop';
 if(input.pendingId!==null&&input.screen==='search'&&['home','cloudFavorites','discover','more'].includes(input.searchOrigin??'')&&input.top==='Main')return 'push';
 if(input.pendingId!==null&&input.screen==='search'&&(input.searchOrigin==='detail'||input.searchOrigin==='offlineDetail')&&['Main','Follows','Aggregate','AggregateResult','DetailList','SearchFlow'].includes(input.top??''))return 'push';
 return 'none';
}

/** 未由显式入口创建的普通搜索也必须有独立的导航栈页面。 */
export function shouldOpenImplicitSearchFlow(input:{screen:string;top:string|undefined;flowPresent:boolean;pendingId:number|null;aggregateResultPresent:boolean;aggregateResultOpen:boolean}):boolean {
 return input.screen==='search'&&input.top==='Main'&&!input.flowPresent&&input.pendingId===null&&!input.aggregateResultPresent&&!input.aggregateResultOpen;
}

/** 图源切换落在主页面时可直接打开搜索；等待恢复的业务动作仍由原流程完成。 */
export function shouldOpenSearchAfterSourceChange(input:{screen:string;top:string|undefined;flowPresent:boolean;aggregateOpen:boolean;aggregateResultPresent:boolean;pendingAction:boolean}):boolean {
 return ['home','cloudFavorites','favorites','history','downloads','discover','more'].includes(input.screen)&&input.top==='Main'&&!input.flowPresent&&!input.aggregateOpen&&!input.aggregateResultPresent&&!input.pendingAction;
}

/** 待创建的新搜索被取消时，不应把下方已有搜索路由当作当前路由移除。 */
export function shouldPopRestoredSearchFlow(present:boolean,pendingId:number|null):boolean {
 return present&&pendingId===null;
}

/** 主入口搜索更换图源后仍需返回原来的主入口。 */
export function keepSearchOriginOnSourceChange(screen:string,flowPresent:boolean,origin:string|null):boolean {
 return screen==='search'&&flowPresent&&['home','cloudFavorites','favorites','history','downloads','discover','more'].includes(origin??'');
}
