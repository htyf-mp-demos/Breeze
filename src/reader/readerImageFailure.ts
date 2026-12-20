/** 对照源阅读器的错误文本处理；插件调用还携带独立的原始错误消息。 */
export function readerImageFailure(error: unknown): {notFound: boolean; message: string} {
  const raw=typeof error === 'object' && error !== null && 'rawMessage' in error && typeof error.rawMessage === 'string' ? error.rawMessage.trim() : '';
  const detail=error instanceof Error ? error.message : String(error);
  const message=raw || detail;
  const status=typeof error === 'object' && error !== null && 'statusCode' in error ? error.statusCode : undefined;
  return {notFound: status === 404 || message.includes('404') || String(error).includes('404'), message};
}
