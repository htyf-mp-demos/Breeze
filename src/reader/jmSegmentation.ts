/** 单条垂直分段的源/目标坐标，单位为原图像素。 */
export interface ImageStrip {sourceY: number; destinationY: number; height: number}
const SCRAMBLE_ID = 220980;

/**
 * 依据源 segmentation.rs 计算 JM 分段数；md5Hex 输入为 UTF-8 文本，结果为小写十六进制。
 * 注意源端对摘要末尾字符取 ASCII 值求模，而不是把它解析为十六进制数字。
 */
export function jmSegmentationCount(chapterId: number, url: string, md5Hex: (text: string) => string): number {
  if (!Number.isInteger(chapterId)) throw new TypeError('chapterId 必须是整数');
  if (chapterId < SCRAMBLE_ID) return 0;
  if (chapterId < 268850) return 10;
  const name = (url.split('/').at(-1) ?? '').split('.')[0];
  const digest = md5Hex(`${chapterId}${name}`);
  if (!/^[0-9a-f]{32}$/.test(digest)) throw new Error('MD5 摘要格式无效');
  return (digest.charCodeAt(31) % (chapterId > 421926 ? 8 : 10)) * 2 + 2;
}

/**
 * 按源端块逆序输出绘制计划；GIF 与无需混淆的章节返回空数组，调用者应原样显示。
 * 输入高度是解码后像素高度，不能使用逻辑布局高度。
 */
export function jmImageStrips(chapterId: number, url: string, height: number, isGif: boolean, md5Hex: (text: string) => string): ImageStrip[] {
  if (!Number.isSafeInteger(height) || height < 0) throw new TypeError('图片高度无效');
  const count = jmSegmentationCount(chapterId, url, md5Hex);
  if (isGif || count <= 1) return [];
  const size = Math.floor(height / count), remainder = height % count;
  const strips: ImageStrip[] = [];
  let destinationY = 0;
  for (let i = count - 1; i >= 0; i--) {
    const stripHeight = size + (i === count - 1 ? remainder : 0);
    strips.push({sourceY: i * size, destinationY, height: stripHeight});
    destinationY += stripHeight;
  }
  return strips;
}
