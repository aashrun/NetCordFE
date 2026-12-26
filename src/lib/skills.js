// The six skills (skills.json, written by NetCordML/skills/build.py) as one player sees them, and how every measure is shown.
export const SKILLS = ['reaction', 'footwork', 'technique', 'grip', 'endurance', 'deception'];
export const SKILL = {
  reaction: { title: 'Reaction', text: 'How soon you are on your way after the opponent has hit.' },
  footwork: { title: 'Footwork', text: 'To the shuttle, through the lunge and back in place.' },
  technique: { title: 'Technique', text: 'What your body does when you hit, and while you wait.' },
  grip: { title: 'Grip', text: 'Which side of the racket you use where, and what comes of it.' },
  endurance: { title: 'Endurance', text: 'You against yourself: fresh and tired.' },
  deception: { title: 'Deception', text: 'Who fools whom, and how often.' },
};

// A number from 0 to 100 in one word. 73 is the middle of the world's best (NetCordML/skills/measure.py).
export function grade(points) {
  if (points == null) return { word: 'Not enough to say', tone: 'none' };
  if (points >= 68) return { word: 'Strong', tone: 'good' };
  if (points >= 55) return { word: 'Good', tone: 'good' };
  if (points >= 42) return { word: 'Can be better', tone: 'warning' };
  return { word: 'Work on this', tone: 'danger' };
}
// One measure is green only when its sentence finds nothing to work on (lacking: NetCordML/skills/measure.py)
export function toneOf(row) {
  const { tone } = grade(row.points);
  return row.lacking && tone === 'good' ? 'warning' : tone;
}
export const TONE = {
  good: { text: 'text-success', bg: 'bg-success', soft: 'bg-success-subtle', line: 'hsl(var(--success))' },
  warning: { text: 'text-warning', bg: 'bg-warning', soft: 'bg-warning-subtle', line: 'hsl(var(--warning))' },
  danger: { text: 'text-danger', bg: 'bg-danger', soft: 'bg-danger-subtle', line: 'hsl(var(--danger))' },
  none: { text: 'text-muted-foreground', bg: 'bg-muted-foreground', soft: 'bg-muted', line: 'hsl(var(--muted-foreground))' },
};

// How a measure is shown on a body. family: where its number stands in bodies/<rally>.json, and whose stroke it is ("wait": the
// other one hits); key: its name there; at: s from the hit at which it is seen best; mark: what is drawn (body/Mark.jsx);
// limbs: which ones light up (R is the racket side).
export const SHOWN = {
  react_start: { family: 'wait', at: 0.3, limbs: ['thighL', 'shinL', 'thighR', 'shinR'], best: false },
  react_hop: { family: 'wait', at: 0.05, limbs: ['footL', 'footR', 'shinL', 'shinR'] },
  react_land: { family: 'wait', at: 0.25, limbs: ['footL', 'footR', 'shinL', 'shinR'] },
  over_high: { family: 'over', key: 'high', at: 0, mark: 'high', limbs: ['upperArmR', 'foreArmR', 'handR'] },
  over_front: { family: 'over', key: 'front', at: 0, mark: 'front', limbs: [] },
  over_arm: { family: 'over', key: 'arm', at: 0, mark: 'arm', limbs: ['upperArmR', 'foreArmR'] },
  over_turn: { family: 'over', key: 'turn', at: -0.3, mark: 'turn', limbs: ['trunk'] },
  over_other_arm: { family: 'over', key: 'other_arm', at: -0.2, limbs: ['upperArmL', 'foreArmL', 'handL'] },
  over_ready: { family: 'over', key: 'ready', at: -0.32, limbs: ['upperArmR', 'foreArmR', 'handR'] },
  front_high: { family: 'front', key: 'high', at: 0, mark: 'high', limbs: ['handR'] },
  front_trunk: { family: 'front', key: 'trunk', at: 0.03, mark: 'trunk', limbs: ['trunk'] },
  front_other_arm: { family: 'front', key: 'other_arm', at: 0.03, limbs: ['upperArmL', 'foreArmL', 'handL'] },
  foot_lunge: { family: 'front', key: 'lunge', at: 0.06, mark: 'lunge', limbs: ['footL', 'footR'] },
  foot_racket_leg: { family: 'front', key: 'racket_leg', at: 0.06, limbs: ['thighR', 'shinR', 'footR'] },
  foot_up: { family: 'front', key: 'back', at: 0.42, limbs: ['thighR', 'shinR', 'footR'] },
  foot_back: { family: 'wait', at: 0, limbs: [], best: false },
  foot_still: { family: 'wait', at: 0, limbs: ['shinL', 'shinR', 'footL', 'footR'], best: false },
  foot_wide: { family: 'wait', key: 'wide', at: 0, mark: 'wide', limbs: ['footL', 'footR'] },
  foot_low: { family: 'wait', key: 'low', at: 0, mark: 'low', limbs: ['thighL', 'thighR'] },
  wait_hand: { family: 'wait', key: 'hand', at: 0, mark: 'hand', limbs: ['foreArmR', 'handR'] },
  wait_front: { family: 'wait', key: 'hand_front', at: 0, limbs: ['foreArmR', 'handR'] },
  fool_read: { family: 'wait', at: 0.3, limbs: ['thighL', 'shinL', 'thighR', 'shinR'], best: false },
  fool_other: { family: 'own', at: 0, limbs: ['foreArmR', 'handR'], best: false },
};
export const SIDES = { L: 'R', R: 'L' };
export const otherSide = (limb) => limb.replace(/[LR]$/, (c) => SIDES[c]);

export function skillsFor(raw, match) {
  if (!raw?.players) return null;
  const side = match.playerSide === 'far' ? 'far' : 'near';
  return { you: raw.players[side], them: raw.players[side === 'near' ? 'far' : 'near'], films: new Set(raw.rallies || []), best: raw.best || null };
}

const COMMA = { s: 2, 'm/s': 1 };
// "0.43 s", "74°", "81 %", "1.18 × height"
export function told(value, unit, digits = COMMA[unit] ?? 0) {
  if (value == null) return '–';
  const n = Number(value).toFixed(digits);
  if (unit === '°') return `${n}°`;
  if (unit === '%') return `${n}%`;
  if (unit === '% of height') return `${n}%`;
  if (unit === 'x height') return `${n}×`;
  return `${n} ${unit}`;
}
// Measures that lie on both sides of a line: the words for below it and for above it
const LINE = { front_high: ['under the tape', 'over the tape'], over_front: ['behind', 'in front'] };
// The number of a measure, and the words that belong to it: ["65 cm", "under the tape"], ["0.43 s", ""]
export function toldOf(key, value, unit, digits) {
  const words = LINE[key];
  return words ? [told(Math.abs(value), unit, digits), words[value < 0 ? 0 : 1]] : [told(value, unit, digits), ''];
}
// Where most of the best are: "0.38 to 0.67 s", "49 to 72 cm", "14 cm behind to 8 cm in front"
export function toldRange(key, { low, high, unit, digits }) {
  const words = LINE[key];
  if (words && low < 0 && high > 0) return `${told(-low, unit, digits)} ${words[0]} to ${told(high, unit, digits)} ${words[1]}`;
  const [from, to] = words && low < 0 ? [-high, -low] : [low, high];
  return `${Number(from).toFixed(digits ?? COMMA[unit] ?? 0)} to ${told(to, unit, digits)}`;
}
export const unitWords = (unit) => ({ 'x height': 'of your height', '% of height': 'of your height' }[unit] || '');
export const rowOf = (player, key) => Object.values(player?.skills || {}).flatMap((s) => s.rows || []).find((r) => r.key === key) || null;
