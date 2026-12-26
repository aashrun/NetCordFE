// The words the app uses for things the pipeline has its own names for.
// Everything a player reads on a screen should pass one test: would they say it
// like that themselves?

export const STATUS = {
  queued: { label: 'Waiting for its turn', busy: true },
  processing: { label: 'Reading the video', busy: true },
  awaiting_calibration: { label: 'Needs your help', tone: 'warning' },
  analyzing: { label: 'Writing the report', busy: true },
  done: { label: 'Report ready', tone: 'good' },
  failed: { label: 'Did not work', tone: 'danger' },
};

export const isBusy = (match) => Boolean(STATUS[match?.status]?.busy);
// Another video is being read, this one comes after it.
export const isWaiting = (match) => match.status === 'queued' || (match.status === 'analyzing' && !match.progressStage);

// What happens to a video, in the order it happens. `stages`: the steps of the video reader
// (NetCordML/pipeline/steps.py) that belong to it.
export const READING_STEPS = [
  { key: 'court', title: 'Finding the court', text: 'Every painted line helps us work out where the camera stood.', stages: ['starting', 'open', 'find_court'] },
  { key: 'players', title: 'Following both players', text: 'Frame by frame, down to the soles of their shoes.', stages: ['follow_people', 'check_court'] },
  { key: 'shuttle', title: 'Following the shuttle', text: 'It is tiny and fast, so every picture is looked at twice.', stages: ['follow_shuttle', 'browser_copy'] },
  { key: 'movement', title: 'Measuring the movement', text: 'From pixels to real metres on the court.', stages: ['open_match', 'court', 'view', 'court_check', 'players', 'our_shuttle'] },
  { key: 'rallies', title: 'Reading every rally', text: 'Stroke by stroke: the way of the shuttle through the air.', stages: ['first_look', 'read_rallies', 'ends'] },
  { key: 'score', title: 'Keeping the score', text: 'The winner of a rally serves next. That is how we know who won it.', stages: ['score'] },
  { key: 'body', title: 'Putting both players into 3D', text: 'Every stroke, joint by joint. This takes a while.', stages: ['bodies'] },
  { key: 'report', title: 'Writing the report', text: 'Six skills, and what to work on.', stages: ['book', 'patterns', 'skills', 'numbers', 'live', 'pictures', 'done'] },
];
const FIRST_AFTER = 3;         // the steps from here on work with what was seen ...
const SEEING = 0.7;            // ... and looking at the video takes this share of the time

const stepOf = (stage) => READING_STEPS.findIndex((s) => s.stages.includes(stage));

// Which step is running, and how far the whole thing is (0-100).
export function readingState(match) {
  const pct = Number(match.progressPct) || 0;
  const step = stepOf(match.progressStage);
  if (isWaiting(match)) return { step: -1, percent: 0 };
  if (match.status === 'analyzing') {
    const fresh = match.progressStage === 'done' && pct < 100;             // still the last word of the stage before
    return { step: fresh ? FIRST_AFTER : Math.max(FIRST_AFTER, step), percent: Math.min(99, Math.round(100 * SEEING + pct * (1 - SEEING))) };
  }
  return { step: Math.min(FIRST_AFTER - 1, Math.max(0, step)), percent: Math.round(pct * SEEING) };
}

// --- time ------------------------------------------------------------------

export function clock(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

// 63 -> "1 min 3 s", 1890 -> "32 min"
export function howLong(sec) {
  if (sec == null) return null;
  const s = Math.round(sec);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 10 && s % 60) return `${m} min ${s % 60} s`;
  if (m < 90) return `${Math.round(s / 60)} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function day(date) {
  const d = new Date(date);
  const now = new Date();
  const days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
}

export const fullDate = (date) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

// "2026-12-24": how a day is written in a form
export const isoDay = (date) => { const d = new Date(date); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

export const shortDay = (date) => new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// When a match was played; when nobody said so, the day it was put in.
export const playedOn = (match) => match.playedAt || match.createdAt;

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// --- people ----------------------------------------------------------------

export const firstName = (name) => (name || '').trim().split(/\s+/)[0] || '';

export const initials = (name, fallback = 'NC') =>
  (name || '').trim().split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || fallback;

// Who the report is about, and what to call the other player.
export function whoIsWho(match) {
  if (match?.analysisSubject === 'other') {
    const name = match.focusLabel || 'The player';
    return { self: false, you: name, them: 'Opponent', short: firstName(name) };
  }
  return { self: true, you: 'You', them: 'Opponent', short: 'You' };
}

// The names the report uses, whole and short.
export function namesOf(match) {
  const who = whoIsWho(match);
  return { you: who.you, them: who.them, youShort: who.short, themShort: who.them === 'Opponent' ? 'Opp.' : who.them, short: who.short };
}

// "you", "the opponent" or the name, inside a sentence.
export function inSentence(who, names) {
  const name = names[who];
  if (name === 'You') return 'you';
  return name === 'Opponent' ? 'the opponent' : name;
}

// Whose match it is, as a line under the title.
export function matchPeople(match) {
  if (match.analysisSubject === 'other') return `Studying ${match.focusLabel || 'another player'}`;
  return match.player?.name || '';
}

// --- errors ----------------------------------------------------------------

// Messages made for people are short and in one piece. Anything else (a stack
// trace from an older version) says nothing to a player.
export function friendlyError(text) {
  const t = (text || '').trim();
  const technical = !t || t.length > 260 || /\n|Traceback|Error:|Exception|\/Users\/|\.py|errno|ECONN/i.test(t);
  return technical ? 'Something went wrong while reading this video. Trying again often helps.' : t;
}

// --- strokes ---------------------------------------------------------------

// One line each, for people who do not know the names.
export const STROKE_MEANING = {
  'short serve': 'just over the net',
  'flick serve': 'like a short one, but fast to the back',
  'high serve': 'high to the back',
  'long serve': 'high to the back',
  'drive serve': 'flat and fast',
  smash: 'hard and steep, from above',
  'half smash': 'steep, with less power',
  drop: 'soft, from the back to the net',
  clear: 'high, from back to back',
  'net shot': 'soft, from net to net',
  'cross net': 'net shot to the other side',
  block: 'soft answer to a smash',
  'cross block': 'soft answer to a smash, to the other side',
  lift: 'high to the back, from below',
  'flat lift': 'low and fast to the back, from below',
  push: 'flat push from the net',
  'attacking push': 'fast and down, from the middle',
  tap: 'quick kill at the net',
  drive: 'flat and fast',
};
