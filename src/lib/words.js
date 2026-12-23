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

// What happens to a video, in the order it happens.
export const READING_STEPS = [
  { key: 'court', title: 'Finding the court', text: 'Every painted line helps us work out where the camera stood.' },
  { key: 'players', title: 'Following both players', text: 'Frame by frame, from the soles of their shoes. This takes the longest.' },
  { key: 'shuttle', title: 'Following the shuttle', text: 'It is tiny and fast, so we look at every picture twice.' },
  { key: 'movement', title: 'Measuring the movement', text: 'From pixels to real metres on the court.' },
  { key: 'rallies', title: 'Finding the rallies', text: 'Where each one starts and ends.' },
  { key: 'report', title: 'Writing the report', text: 'In plain words.' },
];

const STAGE_STEP = {
  starting: 0, court_detect: 0,
  perception: 1,
  shuttle: 2, overlay: 2, transcode: 2, proxy: 2,
  calibrate: 3, view: 3, drift: 3, mapping: 3, stats: 3,
  rallies: 4, points: 4,
  brain: 5, plots: 5, done: 5,
};

// Which step is running, and how far the whole thing is (0-100). Following the
// players and the shuttle is nearly all of the time; the rest takes seconds.
export function readingState(match) {
  const pct = Number(match.progressPct) || 0;
  if (match.status === 'queued') return { step: -1, percent: 0 };
  if (match.status === 'analyzing') {
    const step = match.progressStage === 'done' && pct < 100 ? 3 : STAGE_STEP[match.progressStage] ?? 3;
    return { step: Math.max(3, step), percent: Math.min(99, Math.round(90 + pct * 0.1)) };
  }
  return { step: Math.min(2, STAGE_STEP[match.progressStage] ?? 0), percent: Math.round(pct * 0.9) };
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

export const STROKE_OPTIONS = [
  'short serve', 'long serve',
  'smash', 'half smash', 'drop', 'clear',
  'net shot', 'cross net', 'block', 'lift', 'push', 'tap', 'drive', 'unclear',
];

// One line each, for people who do not know the names.
export const STROKE_MEANING = {
  'short serve': 'just over the net',
  'long serve': 'high to the back',
  smash: 'hard and steep, from above',
  'half smash': 'steep, with less power',
  drop: 'soft, from the back to the net',
  clear: 'high, from back to back',
  'net shot': 'soft, from net to net',
  'cross net': 'net shot to the other side',
  block: 'soft answer to a smash',
  lift: 'high to the back, from below',
  push: 'flat push from the net',
  tap: 'quick kill at the net',
  drive: 'flat and fast',
};
