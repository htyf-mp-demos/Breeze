import {ImageFormat, Skia} from '@shopify/react-native-skia';
import QuickCrypto from 'react-native-quick-crypto';
import {createJmDecoder, type JmImageBackend} from './jmDecoder';

/** 利用宿主 Skia 将 JM 分段重新排列并编码为质量 75 的 WebP。 */
const skiaBackend: JmImageBackend = bytes => {
  const data = Skia.Data.fromBytes(bytes);
  let source: ReturnType<typeof Skia.Image.MakeImageFromEncoded>;
  try { source = Skia.Image.MakeImageFromEncoded(data); }
  finally { data.dispose(); }
  if (!source) throw new Error('图片解码失败');
  const image = source;
  return {
    height: image.height(),
    rearrange(strips) {
      const width = image.width(), height = image.height();
      const surface = Skia.Surface.MakeOffscreen(width, height);
      if (!surface) throw new Error('无法创建图片绘制表面');
      const paint = Skia.Paint();
      try {
        const canvas = surface.getCanvas();
        for (const strip of strips) {
          if (!strip.height) continue;
          canvas.drawImageRect(image, Skia.XYWHRect(0, strip.sourceY, width, strip.height), Skia.XYWHRect(0, strip.destinationY, width, strip.height), paint);
        }
        surface.flush();
        const snapshot = surface.makeImageSnapshot();
        try { return snapshot.encodeToBytes(ImageFormat.WEBP, 75); }
        finally { snapshot.dispose(); }
      } finally { paint.dispose(); surface.dispose(); }
    },
    dispose: () => image.dispose(),
  };
};

export const decodeHtyfJmImage = createJmDecoder(skiaBackend, text => QuickCrypto.createHash('md5').update(text).digest('hex'));
