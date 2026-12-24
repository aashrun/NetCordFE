import { useEffect, useRef, useState } from 'react';

// Follows the video picture by picture and hands every moment to `see`. The page is only drawn
// again when what `see` answers has changed.
export function useVideoTime(video, see) {
  const eye = useRef(see);
  eye.current = see;
  const [seen, setSeen] = useState(() => see(0));
  useEffect(() => {
    let id;
    const look = () => {
      if (video.current) setSeen(eye.current(video.current.currentTime));
      id = requestAnimationFrame(look);
    };
    id = requestAnimationFrame(look);
    return () => cancelAnimationFrame(id);
  }, [video]);
  return seen;
}
