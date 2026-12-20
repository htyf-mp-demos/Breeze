import {ImageFormat, Skia} from '@shopify/react-native-skia';
import {createImageCropRoute, type CropBackend} from './imageCropRoute';

/** 宿主 Skia 解码原图、逐区域绘制并以 WebP 质量 75 编码。 */
const decode:CropBackend=bytes=>{
  const data=Skia.Data.fromBytes(bytes);
  let image:ReturnType<typeof Skia.Image.MakeImageFromEncoded>;
  try{image=Skia.Image.MakeImageFromEncoded(data);}finally{data.dispose();}
  if(!image)throw new Error('Failed to decode image');
  const source=image;
  return {width:source.width(),height:source.height(),crop(region){
    const surface=Skia.Surface.MakeOffscreen(region.width,region.height);
    if(!surface)throw new Error('无法创建图片绘制表面');
    const paint=Skia.Paint();
    try{
      surface.getCanvas().drawImageRect(source,Skia.XYWHRect(region.x,region.y,region.width,region.height),Skia.XYWHRect(0,0,region.width,region.height),paint);
      surface.flush();
      const snapshot=surface.makeImageSnapshot();
      try{return snapshot.encodeToBytes(ImageFormat.WEBP,75);}finally{snapshot.dispose();}
    }finally{paint.dispose();surface.dispose();}
  },dispose(){source.dispose();}};
};

export const htyfImageCropRoute=createImageCropRoute(decode);
