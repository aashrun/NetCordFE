import { useCallback, useEffect, useRef, useState } from 'react';

const SPEED = 0.3;            // of the real one
const HOLD = 1100;            // ms the picture stands still at the moment that matters

// One moment `t` (seconds from the hit) that runs from `from` to `to` again and again in slow motion and stands still for a
// moment at `stop`. With a video it is the video that keeps the time; `zero` is the second of the video at which t is 0.
export function useSlowMotion({ video, zero, from, to, stop }) {
  const [t, setT] = useState(stop);
  const [playing, setPlaying] = useState(true);
  const state = useRef({ t: from, held: 0, passed: false, last: 0 });

  const seek = useCallback((at, thenPlay = false) => {
    state.current = { ...state.current, t: at, held: 0, passed: at > stop - 0.01 };
    setT(at);
    setPlaying(thenPlay);
    const v = video?.current;
    if (v?.readyState) { v.pause(); v.currentTime = Math.max(0, zero + at); }
  }, [video, zero, stop]);

  useEffect(() => { state.current = { t: from, held: 0, passed: false, last: 0 }; setPlaying(true); const v = video?.current; if (v?.readyState) v.currentTime = Math.max(0, zero + from); }, [video, zero, from, stop]);

  useEffect(() => {
    if (!playing) { video?.current?.pause(); return undefined; }
    let id;
    const step = (now) => {
      id = requestAnimationFrame(step);
      const s = state.current;
      const dt = s.last ? Math.min(100, now - s.last) : 0;
      s.last = now;
      const v = video?.current;
      const ready = v && v.readyState >= 2 && !v.error;
      if (s.held > 0) {                                                              // standing still
        s.held -= dt;
        if (s.held <= 0 && ready) v.play().catch(() => {});
        return;
      }
      if (ready && !v.seeking) {
        if (v.playbackRate !== SPEED) v.playbackRate = SPEED;
        if (v.paused) v.play().catch(() => {});
        // a picture is on the screen for a while: in between the time goes on by itself
        const there = v.currentTime - zero;
        s.t = Math.abs(there - s.t) > 0.12 ? there : s.t + (dt / 1000) * SPEED * (there > s.t ? 1.25 : 0.8);
      } else if (!v || v.error) s.t += (dt / 1000) * SPEED;
      if (!s.passed && s.t >= stop) {
        s.passed = true;
        s.held = HOLD;
        s.t = stop;
        if (ready) { v.pause(); v.currentTime = zero + stop; }
      }
      if (s.t >= to || s.t < from - 0.3) {
        s.t = from;
        s.passed = false;
        if (ready) v.currentTime = Math.max(0, zero + from);
      }
      setT(s.t);
    };
    id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); state.current.last = 0; };
  }, [playing, video, zero, from, to, stop]);

  return { t, playing, setPlaying, seek };
}
