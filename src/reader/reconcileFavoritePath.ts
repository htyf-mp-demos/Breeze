export type FavoritePathPart={id:string;name:string};
/** 同步后保留仍存在于原父级的目录，更新名称并截断失效路径。 */
export function reconcileFavoritePath(path:readonly FavoritePathPart[],children:(parent:string|null)=>readonly {syncId:string;name:string}[]):FavoritePathPart[]{
 const result:FavoritePathPart[]=[];let parent:string|null=null;
 for(const part of path){const folder:{syncId:string;name:string}|undefined=children(parent).find(item=>item.syncId===part.id);if(!folder)break;result.push({id:folder.syncId,name:folder.name});parent=folder.syncId;}
 return result;
}
