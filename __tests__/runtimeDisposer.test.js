import {RuntimeDisposer} from '../src/plugin/runtimeDisposer';
test('图源卸载和异步切换交错时，同一实例只释放一次',()=>{
 const disposer=new RuntimeDisposer(),first={dispose:jest.fn()},second={dispose:jest.fn()};
 disposer.dispose(first);disposer.dispose(first);disposer.dispose(null);disposer.dispose(second);disposer.dispose(second);
 expect(first.dispose).toHaveBeenCalledTimes(1);expect(second.dispose).toHaveBeenCalledTimes(1);
});
