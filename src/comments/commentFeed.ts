import type {ComicPluginRuntime} from '../plugin/unifiedComicPlugin';
export type Comment={id:string;author:string;avatarUrl:string;avatarPath:string;content:string;createdAt:string;replyCount:number;replies:Comment[];extern:Record<string,unknown>};
const object=(x:unknown):Record<string,unknown>=>x&&typeof x==='object'&&!Array.isArray(x)?x as Record<string,unknown>:{};
const list=(x:unknown)=>Array.isArray(x)?x:[];
const text=(x:unknown)=>x==null?'':String(x);
export function parseComment(value:unknown):Comment {const item=object(value),author=object(item.author),avatar=object(author.avatar),count=Number(item.replyCount);return {id:text(item.id),author:author.name==null?'匿名':text(author.name),avatarUrl:text(avatar.url),avatarPath:text(avatar.path),content:text(item.content),createdAt:text(item.createdAt),replyCount:Number.isFinite(count)?Math.trunc(count):0,replies:list(item.replies).map(parseComment),extern:object(item.extern)};}
export async function fetchCommentFeed(plugin:ComicPluginRuntime,comicId:string,page:number){const response=object(await plugin.call('getCommentFeed',[{comicId,page,extern:{}}])),data=object(response.data),paging=object(data.paging),can=object(data.canComment);return {top:list(data.topItems).map(parseComment),items:list(data.items).map(parseComment),replyMode:text(data.replyMode)||'lazy',canComment:can.comic===true,canReply:can.reply===true,hasReachedMax:paging.hasReachedMax===true};}
export async function fetchCommentReplies(plugin:ComicPluginRuntime,comicId:string,item:Comment,page:number){const response=object(await plugin.call('loadCommentReplies',[{comicId,commentId:item.id,page,extern:item.extern}])),data=object(response.data);return {items:list(data.items).map(parseComment),hasReachedMax:object(data.paging).hasReachedMax===true};}
export async function postComment(plugin:ComicPluginRuntime,comicId:string,content:string,item?:Comment){const value=content.trim();if(!value)throw new Error('评论内容不能为空');return commentInsertion(await plugin.call(item?'postCommentReply':'postComment',[{comicId,...(item?{commentId:item.id}:{}),content:value,extern:item?.extern??{}}]));}

/** 按图源的 insertHint 决定直接插入还是重新拉取，避免发表成功后因刷新失败丢失新评论。 */
export type CommentInsertion = {kind:'refetch'} | {kind:'comment';created:Comment} | {kind:'reply';created:Comment;parentId:string};
export function commentInsertion(response:unknown):CommentInsertion {
 const data=object(object(response).data),created=object(data.created),hint=object(data.insertHint);
 if(hint.needsRefetch===true||Object.keys(created).length===0)return {kind:'refetch'};
 const item=parseComment(created);
 if(hint.strategy==='prepend'){
  const parentId=text(hint.targetCommentId??data.parentId);
  if(parentId)return {kind:'reply',created:item,parentId};
 }
 return {kind:'comment',created:item};
}
