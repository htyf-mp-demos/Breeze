import {FavoriteUnsupportedError,type FavoriteResult} from '../plugin/favoriteWorkflow';

/** 本地收藏刚成功、开关开启且云端尚未收藏时才执行一次。 */
export async function autoCloudOnLocalFavorite(enabled:boolean,cloudFavorite:boolean,execute:()=>Promise<FavoriteResult>):Promise<FavoriteResult|null>{
 if(!enabled||cloudFavorite)return null;
 try{return await execute();}catch(error){if(error instanceof FavoriteUnsupportedError)return null;throw error;}
}
