// 组件测试在无原生运行时的 Node 环境中执行；设备手势与动画另在模拟器验证。
jest.mock('@gorhom/bottom-sheet',()=>{
 const React=require('react');
 const component=name=>({children,...props})=>React.createElement(name,props,children);
 const BottomSheet=React.forwardRef(({children,...props},ref)=>{React.useImperativeHandle(ref,()=>({close:()=>props.onClose?.()}),[props.onClose]);return React.createElement('BottomSheet',props,children,props.footerComponent?React.createElement(props.footerComponent,{animatedFooterPosition:{value:0}}):null);});
 return {__esModule:true,default:BottomSheet,BottomSheetView:component('BottomSheetView'),BottomSheetFooter:component('BottomSheetFooter'),BottomSheetTextInput:component('BottomSheetTextInput'),BottomSheetScrollView:component('BottomSheetScrollView')};
});
