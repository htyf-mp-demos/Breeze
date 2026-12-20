import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {useSheetDismiss} from '../src/ui/useSheetDismiss';

global.IS_REACT_ACT_ENVIRONMENT=true;

test('关闭动画完成时忽略误传的点击事件，并只执行一次关闭回调',async()=>{
 const dismiss=jest.fn(),nativeClose=jest.fn();let api,tree;
 function Sheet(){api=useSheetDismiss(dismiss);return null;}
 await act(async()=>{tree=TestRenderer.create(<Sheet/>);});
 api.sheet.current={close:nativeClose};
 await act(async()=>api.close({nativeEvent:{}}));
 expect(nativeClose).toHaveBeenCalledTimes(1);expect(dismiss).not.toHaveBeenCalled();
 await act(async()=>{api.onClosed();api.onClosed();});
 expect(dismiss).toHaveBeenCalledTimes(1);
 await act(async()=>tree.unmount());
});

test('选择章节等后续操作等动画结束后执行，重复关闭不会覆盖操作',async()=>{
 const dismiss=jest.fn(),select=jest.fn(),nativeClose=jest.fn();let api,tree;
 function Sheet(){api=useSheetDismiss(dismiss);return null;}
 await act(async()=>{tree=TestRenderer.create(<Sheet/>);});
 api.sheet.current={close:nativeClose};
 await act(async()=>{api.close(select);api.close();});
 expect(nativeClose).toHaveBeenCalledTimes(1);expect(select).not.toHaveBeenCalled();
 await act(async()=>api.onClosed());
 expect(select).toHaveBeenCalledTimes(1);expect(dismiss).not.toHaveBeenCalled();
 await act(async()=>tree.unmount());
});
