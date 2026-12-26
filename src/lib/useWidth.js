import { useEffect, useState } from 'react';

// How wide an element is right now, for drawings that are not simply scaled. While it is hidden, the width before counts.
export function useWidth(ref, first = 640) {
  const [width, setWidth] = useState(first);
  useEffect(() => {
    if (!ref.current) return undefined;
    const watch = new ResizeObserver(([e]) => { if (e.contentRect.width > 0) setWidth(Math.round(e.contentRect.width)); });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref]);
  return width;
}
