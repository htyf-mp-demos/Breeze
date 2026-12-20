import {removeCanonicalCache} from '../src/reader/removeCanonicalCache';

test('规范缓存已被其他请求清理时仍可重新加载',async()=>{
 const remove=jest.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);
 await expect(removeCanonicalCache('/cache/a','/cache/a',remove)).resolves.toBe(true);
 await expect(removeCanonicalCache('/cache/a','/cache/a',remove)).resolves.toBe(true);
 expect(remove).toHaveBeenCalledTimes(2);
});
test('非规范路径不能删除，实际删除错误继续报告',async()=>{
 const remove=jest.fn().mockRejectedValue(new Error('权限错误'));
 await expect(removeCanonicalCache('/cache/a','/download/a',remove)).resolves.toBe(false);
 await expect(removeCanonicalCache(undefined,'/cache/a',remove)).resolves.toBe(false);
 expect(remove).not.toHaveBeenCalled();
 await expect(removeCanonicalCache('/cache/a','/cache/a',remove)).rejects.toThrow('权限错误');
});
