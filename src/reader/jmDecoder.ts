import {jmImageStrips, type ImageStrip} from './jmSegmentation';

/** 图像对象必须在调用结束后释放原生资源。 */
export interface JmDecodedImage {
  height: number;
  rearrange(strips: readonly ImageStrip[]): Uint8Array;
  dispose(): void;
}
export type JmImageBackend = (bytes: Uint8Array) => JmDecodedImage;

/** 与 Dart toInt 一致：非十进制章节标识回退 0。 */
function chapterNumber(id: string): number {
  const trimmed = id.trim();
  if (!/^[+-]?\d+$/.test(trimmed)) return 0;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : 0;
}
function isGif(bytes: Uint8Array): boolean {
  return bytes.length >= 6 && String.fromCharCode(...bytes.subarray(0, 6)) === 'GIF87a' || bytes.length >= 6 && String.fromCharCode(...bytes.subarray(0, 6)) === 'GIF89a';
}

/** 解码前先验证图片；GIF 和无需分段的图片保留原始数据。 */
export function createJmDecoder(backend: JmImageBackend, md5Hex: (text: string) => string) {
  return async (bytes: Uint8Array, chapterId: string, url: string): Promise<Uint8Array> => {
    if (!bytes.length) throw new Error('图片数据为空');
    const image = backend(bytes);
    try {
      const strips = jmImageStrips(chapterNumber(chapterId), url, image.height, isGif(bytes), md5Hex);
      if (!strips.length) return bytes;
      const output = image.rearrange(strips);
      if (!output?.length) throw new Error('JM 图片编码失败');
      return output;
    } finally { image.dispose(); }
  };
}
