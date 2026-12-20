/** 阅读器点击翻页规则，对应 Breeze ReaderGestureLogic。坐标和尺寸均为逻辑像素。 */
export type TapPageTurnMode = 'fullScreen' | 'leftHand' | 'rightHand';
export type TapAction = 'menu' | 'next' | 'previous';

/** 双击打开操作栏启用时，单击只允许关闭已显示的操作栏。 */
export function shouldToggleReaderMenu(doubleTapMenuEnabled:boolean,menuVisible:boolean):boolean{return !doubleTapMenuEnabled||menuVisible;}

/** 条漫点击移动窗口高度的 70%，到达边缘时停住；跨章由独立入口处理。 */
export function columnTapOffset(offset:number,viewport:number,content:number,windowHeight:number,direction:'next'|'previous'):number {
  const max=Math.max(0,content-viewport);
  return Math.max(0,Math.min(max,offset+(direction==='next'?1:-1)*windowHeight*0.7));
}

/** 根据点击位置和阅读设置返回动作；调用者负责触发翻页前的副作用。 */
export function resolveTapAction(options: {
  x: number;
  y: number;
  width: number;
  height: number;
  webtoon: boolean;
  tapPageTurnInWebtoon: boolean;
  mode: TapPageTurnMode;
}): TapAction {
  const {x, y, width, height, webtoon, tapPageTurnInWebtoon, mode} = options;
  if (webtoon && !tapPageTurnInWebtoon) return 'menu';
  if (x >= width / 3 && x < width * 2 / 3 &&
      y >= height / 3 && y < height * 2 / 3) return 'menu';
  if (mode === 'fullScreen') return 'next';
  const position = webtoon ? y : x;
  const midpoint = (webtoon ? height : width) / 2;
  return (mode === 'leftHand' ? position < midpoint : position >= midpoint)
    ? 'next' : 'previous';
}
