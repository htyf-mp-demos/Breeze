/** 单图预览按钮避开系统安全区；胶囊位于右上角，不影响左上关闭按钮。 */
export function imagePreviewInsets(insets:{top:number;bottom:number;left:number;right:number}){
  const inset=(value:number)=>Number.isFinite(value)?Math.max(0,value):0;
  return {top:Math.max(16,inset(insets.top)+8),bottom:Math.max(20,inset(insets.bottom)+8),left:Math.max(16,inset(insets.left)+8),right:Math.max(16,inset(insets.right)+8)};
}
