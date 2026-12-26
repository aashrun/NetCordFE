// What a stroke can be called when a person puts it right, in the groups in which players think of them. Every name is one that
// the reader knows, too (NetCordML/rally/strokes.py, KIND).
const SERVES = [['The serve', ['short serve', 'flick serve', 'high serve', 'drive serve']]];
const OTHERS = [
  ['Over the head', ['smash', 'half smash', 'drop', 'clear']],
  ['At the net', ['net shot', 'cross net', 'tap', 'lift', 'flat lift', 'push']],
  ['From the middle', ['block', 'cross block', 'drive', 'attacking push']],
];
export const namesFor = (stroke) => (stroke.n === 0 ? SERVES : OTHERS);

export const SWINGS = [['forehand', 'Forehand'], ['backhand', 'Backhand'], ['round', 'Round the head']];
export const swingOf = (stroke) => (stroke.round ? 'round' : stroke.hand);

export const swingOpen = (s) => s.n > 0 && Boolean(s.hand) && !s.handSure;

// The strokes NetCord is not sure about and nobody has looked at yet, first those that change the report most: the last one of
// a point, and one that could as well be something else. [{ rally, n }]
export function openStrokes(book) {
  const weight = (s, last) => (s.sure === 'low' ? 2 : 0) + (s.or ? 1 : 0) + (swingOpen(s) ? 1.5 : 0) + (last ? 1.5 : 0);
  return (book?.points || []).flatMap((p) => p.strokes.filter((s) => s.check).map((s) => ({ rally: p.id, n: s.n, weight: weight(s, s === p.strokes.at(-1)) })))
    .sort((a, b) => b.weight - a.weight).map(({ rally, n }) => ({ rally, n }));
}
