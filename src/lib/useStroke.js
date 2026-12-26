import { useEffect, useMemo, useState } from 'react';
import { COURT_L, COURT_W } from '../components/court/CourtLines.jsx';
import { P, bestAt, bestHit, bodyAt, kindOf, loadBest, loadBodies, mirrored } from './body.js';
import { SHOWN, otherSide, rowOf, toldOf } from './skills.js';

const TALL = 1.75;            // m: when the height is not known
const spin = (p) => [COURT_W - p[0], COURT_L - p[1], p[2]];
const fits = (row, value) => (row.better > 0 ? value >= row.low : row.better < 0 ? value <= row.high : value >= row.low && value <= row.high);

// Both bodies of a rally (lib/body.js); undefined while they are loaded, null when the match has none.
export function useFilm(match, rally) {
  const [film, setFilm] = useState(undefined);
  const url = rally == null ? null : match.artifacts?.bodies?.replace('{rally}', rally);
  useEffect(() => {
    let gone = false;
    setFilm(undefined);
    if (url) loadBodies(url).then((d) => { if (!gone) setFilm(d); }); else setFilm(null);
    return () => { gone = true; };
  }, [url]);
  return film;
}

export function useBest() {
  const [best, setBest] = useState(null);
  useEffect(() => { let gone = false; loadBest().then((d) => { if (!gone) setBest(d); }); return () => { gone = true; }; }, []);
  return best;
}

// What can be said about this one stroke: every measure of its kind that was seen in it, held against the best.
function checksOf(player, family, numbers) {
  return Object.entries(SHOWN).filter(([, v]) => v.family === family && v.key && numbers?.[v.key] != null).map(([key, v]) => {
    const row = rowOf(player, key);
    if (row?.low == null) return null;
    const value = numbers[v.key] * row.times;
    const leg = row.key === 'foot_racket_leg';                                          // yes or no, not a number
    return { key, row, value, yes: leg ? value > 50 : fits(row, value), said: leg ? null : toldOf(key, value, row.unit, row.digits).join(' ').trim() };
  }).filter(Boolean);
}

// One stroke of a match in 3D, and one of the best with the same stroke. who: whose measure it is; measure: which one
// (lib/skills.js SHOWN). bodies(t): what stands on the stage t seconds from the hit.
export function useStroke({ match, book, names, skills, who = 'you', rally, n, measure = null, first = measure }) {
  const point = book.byId[rally];
  const stroke = point?.strokes.find((s) => s.n === n);
  const view = SHOWN[measure] || { family: 'own', at: 0, limbs: [] };
  const other = first === 'fool_other';                                                    // it is the opponent who is fooled
  const waits = view.family === 'wait' || other;
  const person = other ? (who === 'you' ? 'them' : 'you') : who;
  const far = match.playerSide === 'far';
  const side = (person === 'you') === far ? 'far' : 'near';
  const player = skills?.[person];
  const film = useFilm(match, rally);
  const best = useBest();
  const kept = film?.strokes.find((s) => s.n === n);
  const zero = (stroke?.t ?? 0) + (kept?.hit?.t || 0);
  const kind = view.best === false ? null : waits ? 'ready' : kindOf(stroke);
  const left = book.players[person]?.hand === 'left';
  const flip = far !== (person === 'them');                                               // whoever is looked at plays away from us

  // everything is drawn around the place where the hips were at the hit
  const place = useMemo(() => {
    if (!film) return null;
    for (const dt of [0, 0.05, -0.05, 0.12, -0.12]) {
      const x = bodyAt(film, side, zero + dt, flip);
      if (x) return [(x[P.hipL][0] + x[P.hipR][0]) / 2, (x[P.hipL][1] + x[P.hipR][1]) / 2];
    }
    return null;
  }, [film, side, zero, flip]);
  const checks = useMemo(() => checksOf(player, view.family, kept?.[view.family]), [player, view.family, kept]);
  const check = checks.find((c) => c.key === measure);
  const tall = player?.tall || TALL;
  const example = best && kind && best.kinds[kind] ? kind : null;
  const limbs = left ? view.limbs.map(otherSide) : view.limbs;

  // shown: the moment that matters is on the stage now
  const bodies = (t, shown = Math.abs(t - view.at) < 0.16) => {
    const here = (p) => p && [p[0] - place[0], p[1] - place[1], p[2]];
    const pose = place ? bodyAt(film, side, zero + t, flip)?.map(here) : null;
    const hit = place && !waits && kept?.hit ? here(flip ? spin(kept.hit.at) : kept.hit.at) : null;
    const theirs = example ? bestAt(best, example, t, tall) : null;
    const theirHit = theirs && bestHit(best, example, tall);
    return [
      pose && {
        key: 'one', pose, hit, left, colour: `hsl(var(--${person}))`, name: person === 'you' ? names.you : names.them,
        marked: shown && check && !check.yes ? limbs : [], said: shown ? check?.said : null,
      },
      theirs && {
        key: 'best', pose: left ? mirrored(theirs) : theirs, hit: theirHit && (left ? [-theirHit[0], theirHit[1], theirHit[2]] : theirHit), left,
        colour: 'hsl(var(--best))', name: 'One of the best', marked: [],
      },
    ].filter(Boolean);
  };
  // from where the arm that hits is seen best
  const from = ((!waits && stroke?.hand === 'backhand' ? -0.95 : 0.95) * (left ? -1 : 1));
  return { point, stroke, view, waits, person, side, zero, film, bodies, checks, check, from };
}
