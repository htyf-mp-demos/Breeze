type StackNavigation={getState:()=>{routes:readonly {name:string}[]};pop:(count:number)=>void};

/**
 * 图源自身被停用、删除或更新后，退出连续的管理／云端目录页面。
 * 只移除栈顶这两类页面，避免影响其他导航流程。
 */
export function closePluginManagementRoutes(navigation:StackNavigation):number {
 const routes=navigation.getState().routes;
 let count=0;
 for(let index=routes.length-1;index>=0&&['PluginManager','PluginCloud'].includes(routes[index].name);index--)count++;
 if(count)navigation.pop(count);
 return count;
}
