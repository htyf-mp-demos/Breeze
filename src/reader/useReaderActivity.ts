import { useEffect, useRef } from 'react';
import { readerActivity } from './readerActivity';

export function useReaderActivity() {
  const session = useRef<ReturnType<typeof readerActivity.enter> | null>(null);
  useEffect(() => {
    const reader = readerActivity.enter();
    session.current = reader;
    return () => {
      session.current = null;
      reader.dispose();
    };
  }, []);
  return (active: boolean) => session.current?.setScrolling(active);
}
