/** 对应 Flutter 搜索结果网格：10 边距、15 间距，平板使用较大的最大列宽。 */
export function searchResultGrid(width:number,screenWidth:number,screenHeight:number):{columns:number;cardWidth:number}{
 const contentWidth=Math.max(0,width-20);
 const maxExtent=Math.min(screenWidth,screenHeight)>=600?200:150;
 const columns=Math.max(1,Math.ceil(contentWidth/(maxExtent+15)));
 return {columns,cardWidth:Math.max(0,(contentWidth-(columns-1)*15)/columns)};
}
