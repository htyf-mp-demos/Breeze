import { useEffect, useState } from 'react';
import { imageCache } from './htyfCache';

export function useCacheStartup() {
  const [ready, setReady] = useState(() => !imageCache.pending);
  useEffect(() => {
    if (!ready) {
      let active = true;
      void imageCache
        .clearAtStartup()
        .catch(reason => console.warn('启动清理缓存失败', reason))
        .finally(() => {
          if (active) setReady(true);
        });
      return () => {
        active = false;
      };
    }
    const frame = requestAnimationFrame(() => {
      void imageCache
        .checkLimit()
        .catch(reason => console.warn('缓存统计失败', reason));
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
  return ready;
}
