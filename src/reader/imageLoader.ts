/** 图源图片调用结果。statusCode 和 responseBodyLength 对应源端 HTTP 诊断。 */
export interface ImageResult {bytes: Uint8Array; statusCode: number | null; responseBodyLength: number | null}
/** 实现者必须在 signal 中止时取消实际任务，并在失败时保留 HTTP 状态。 */
export type ImageFetcher = (args: Record<string, unknown>, signal: AbortSignal) => Promise<ImageResult>;

export class ImageHttpError extends Error {
  readonly statusCode: number | null;
  readonly responseBodyLength: number | null;
  constructor(message: string, statusCode: number | null, responseBodyLength: number | null) {
    super(message); this.name = 'ImageHttpError'; this.statusCode = statusCode; this.responseBodyLength = responseBodyLength;
  }
}
export class ImageNotFoundError extends ImageHttpError { constructor(statusCode: number, length: number | null) {super(`HTTP ${statusCode}`, statusCode, length); this.name = 'ImageNotFoundError';} }
export class ImageEmptyError extends Error { constructor() {super('图片返回空数据'); this.name = 'ImageEmptyError';} }
export class ImageCancelledError extends Error { constructor() {super('下载任务已取消'); this.name = 'ImageCancelledError';} }

function cancelled(signal: AbortSignal): void { if (signal.aborted) throw new ImageCancelledError(); }
function delay(signal: AbortSignal, milliseconds: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new ImageCancelledError()); return; }
    const onAbort = () => {clearTimeout(timer); signal.removeEventListener('abort', onAbort); reject(new ImageCancelledError());};
    const timer = setTimeout(() => {signal.removeEventListener('abort', onAbort); resolve();}, milliseconds);
    signal.addEventListener('abort', onAbort, {once: true});
  });
}

/**
 * 按源 downloadImageWithRetry 加载图片：404/422 与空数据不重试，其余错误按设置每秒重试。
 * 任务取消依赖 fetcher 正确响应 signal；源 taskGroupKey 同时写入请求和 extern。
 */
export async function loadPluginImage(options: {
  fetcher: ImageFetcher; source: string; url: string; signal: AbortSignal;
  extern?: Record<string, unknown>; taskGroupKey?: string; retry?: boolean; maxRetries?: number;
  shouldRetryUntilSuccess?: () => boolean;
}): Promise<Uint8Array> {
  const {fetcher, signal, url} = options;
  let attempts = 0;
  while (true) {
    try {
      attempts++;
      cancelled(signal);
      if (!options.source.trim()) throw new Error('downloadImageWithRetry missing plugin id');
      const group = options.taskGroupKey || '';
      const args: Record<string, unknown> = {url, timeoutMs: 30000};
      if (group) args.taskGroupKey = group;
      const extern = {...options.extern, ...(group ? {taskGroupKey: group} : {})};
      if (Object.keys(extern).length) args.extern = extern;
      const result = await fetcher(args, signal);
      cancelled(signal);
      const status = result.statusCode;
      if (status === 404 || status === 422) throw new ImageNotFoundError(status, result.responseBodyLength);
      if (status !== null && (status < 200 || status >= 300)) throw new ImageHttpError(`HTTP ${status}`, status, result.responseBodyLength);
      if (!result.bytes.length) throw new ImageEmptyError();
      return result.bytes;
    } catch (error) {
      if (signal.aborted || error instanceof ImageCancelledError || String(error).includes('__QJS_RUNTIME_CANCELLED__') || String(error).includes('__DOWNLOAD_TASK_CANCELLED__')) throw new ImageCancelledError();
      const status = error && typeof error === 'object' && 'statusCode' in error ? (error as {statusCode?: unknown}).statusCode : undefined;
      const length = error && typeof error === 'object' && 'responseBodyLength' in error ? (error as {responseBodyLength?: unknown}).responseBodyLength : undefined;
      if (status === 404 || status === 422) throw new ImageNotFoundError(status, typeof length === 'number' ? length : null);
      if (error instanceof ImageNotFoundError || error instanceof ImageEmptyError) throw error;
      const retryForever = options.shouldRetryUntilSuccess?.() ?? false;
      if ((!options.retry && !retryForever) || (!retryForever && attempts >= (options.maxRetries ?? 10))) throw error;
      await delay(signal, 1000);
    }
  }
}
