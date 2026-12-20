const {fetchCommentFeed, fetchCommentReplies, postComment} = require('../src/comments/commentFeed');

test('读取评论、分页与内嵌回复', async () => {
  const plugin = {call: jest.fn().mockResolvedValue({data: {topItems: [{id:'top',author:{name:'作者'},replies:[{id:'r',content:'回复'}]}], items: [{id:'1', replyCount:'3', extern:{key:1}}], paging:{hasReachedMax:true}, canComment:{comic:true,reply:true}, replyMode:'embedded'}})};
  const feed = await fetchCommentFeed(plugin, 'comic', 2);
  expect(plugin.call).toHaveBeenCalledWith('getCommentFeed', [{comicId:'comic',page:2,extern:{}}]);
  expect(feed.top[0].replies[0].content).toBe('回复');
  expect(feed.items[0].replyCount).toBe(3);
  expect(feed).toMatchObject({canComment:true,canReply:true,hasReachedMax:true,replyMode:'embedded'});
  await fetchCommentReplies(plugin,'comic',feed.items[0],1);
  expect(plugin.call).toHaveBeenLastCalledWith('loadCommentReplies',[{comicId:'comic',commentId:'1',page:1,extern:{key:1}}]);
});

test('评论和回复携带对应参数，并拒绝空内容', async () => {
  const plugin = {call:jest.fn().mockResolvedValue({data:{}})};
  await postComment(plugin,'comic','  hello  ');
  expect(plugin.call).toHaveBeenLastCalledWith('postComment',[{comicId:'comic',content:'hello',extern:{}}]);
  await postComment(plugin,'comic',' reply ',{id:'c',extern:{token:1}});
  expect(plugin.call).toHaveBeenLastCalledWith('postCommentReply',[{comicId:'comic',commentId:'c',content:'reply',extern:{token:1}}]);
  await expect(postComment(plugin,'comic','  ')).rejects.toThrow('评论内容不能为空');
});

test('发表结果按 insertHint 插入评论或回复，缺少结果时刷新', () => {
  const {commentInsertion} = require('../src/comments/commentFeed');
  const created = {id:'new', content:'刚发表'};
  expect(commentInsertion({data:{created, insertHint:{strategy:'prependAfterTop'}}})).toMatchObject({kind:'comment', created});
  expect(commentInsertion({data:{created, insertHint:{strategy:'prepend', targetCommentId:'parent'}}})).toMatchObject({kind:'reply',parentId:'parent',created});
  expect(commentInsertion({data:{created,parentId:'fallback',insertHint:{strategy:'prepend'}}})).toMatchObject({kind:'reply',parentId:'fallback'});
  expect(commentInsertion({data:{created,insertHint:{needsRefetch:true}}})).toEqual({kind:'refetch'});
  expect(commentInsertion({data:{}})).toEqual({kind:'refetch'});
});
