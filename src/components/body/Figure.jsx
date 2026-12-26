import Stage from './Stage.jsx';
import { useStroke } from '../../lib/useStroke.js';

// A still picture of one stroke: the player and one of the best in the moment that matters, with the difference drawn on it.
export default function Figure({ height = 250, className, ...stroke }) {
  const { view, film, bodies: bodiesAt, from } = useStroke(stroke);
  const bodies = bodiesAt(view.at, true);
  if (!bodies.length) return <div className={className} style={{ height }} aria-busy={film === undefined} />;
  return <div className={className}><Stage bodies={bodies} t={view.at} turn={from} mark={view.mark} height={height} still /></div>;
}
