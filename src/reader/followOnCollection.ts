import type {FollowStore} from './followStore';
type FollowInput=Parameters<FollowStore['add']>[0];
/** 成功收藏才尝试追更；已有记录保持原章节基线。 */
export function followOnCollection(store:Pick<FollowStore,'get'|'add'>,enabled:boolean,favorited:boolean,input:FollowInput):'skipped'|'existing'|'added'{
 if(!enabled||!favorited)return 'skipped';
 if(store.get(input.source,input.comicId))return 'existing';
 store.add(input);return 'added';
}
