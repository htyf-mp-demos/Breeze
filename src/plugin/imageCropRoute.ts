import type {BridgeRoute} from './bridgeTasks';

export type CropRegion = {number:number; x:number; y:number; width:number; height:number};
export interface CropImage {
  width:number; height:number;
  crop(region:CropRegion):Uint8Array;
  dispose():void;
}
export type CropBackend = (data:Uint8Array)=>CropImage;

/** 源桥的数值类型分别为 i32 和 u32，返回按输入顺序排列的 WebP 字节数组。 */
export function createImageCropRoute(decode:CropBackend):BridgeRoute {
  return args=>{
    if(args.length!==2)throw new Error('image.crop_by_regions 需要 imageData 和 regions 两个参数');
    const [bytes,rawRegions]=args;
    if(!Array.isArray(bytes)||bytes.some(value=>!Number.isInteger(value)||value<0||value>255))throw new Error('imageData 必须是字节数组');
    if(!Array.isArray(rawRegions))throw new Error('regions 参数格式无效');
    const regions:CropRegion[]=rawRegions.map(raw=>{
      if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('regions 参数格式无效');
      const {number,x,y,width,height}=raw as Record<string,unknown>;
      const integer=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
      if(!integer(number,-2147483648,2147483647)||![x,y,width,height].every(v=>integer(v,0,4294967295)))throw new Error('regions 参数格式无效');
      return {number,x:x as number,y:y as number,width:width as number,height:height as number};
    });
    const image=decode(Uint8Array.from(bytes));
    try{return regions.map(region=>{
      const {x,y,width,height,number}=region;
      if(!width||!height)throw new Error(`Crop region ${number} must have a non-zero width and height`);
      if(x+width>4294967295||y+height>4294967295)throw new Error(`Crop region ${number} has an overflowing coordinate`);
      if(x+width>image.width||y+height>image.height)throw new Error(`Crop region ${number} is outside image bounds`);
      return {number,imgData:Array.from(image.crop(region))};
    });}finally{image.dispose();}
  };
}
