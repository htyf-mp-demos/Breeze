declare const encoder: {
  HEAPU8: Uint8Array;
  _malloc(size:number):number;
  _free(pointer:number):void;
  _encode(quality:number,window:number,mode:number,inputSize:number,input:number,outputSize:number,output:number):number;
};
export default encoder;
