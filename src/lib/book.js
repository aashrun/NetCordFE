// The book of a match (match.json, written by NetCordML/match/book.py) as one player sees it.
// In the file the two are "near" and "far"; here they are "you" and "them", you always play on the
// near half of the court (y > 6.7), and every sentence has the right names in it.
import { COURT_L, COURT_W } from '../components/court/CourtLines.jsx';

const spin = (p) => (p ? [COURT_W - p[0], COURT_L - p[1], ...p.slice(2)] : p);
const spinFlight = ([n, x, y, z, vx, vy, vz]) => [n, COURT_W - x, COURT_L - y, z, -vx, -vy, vz];

const whose = (name) => `${name}${/s$/i.test(name) ? "'" : "'s"}`;

// "{near}'s smash is long." -> "Your smash is long." / "The opponent's smash is long."
export function say(text, side, names) {
  if (!text) return text;
  const you = names.you === 'You';
  return text.replace(/(\d) (km\/h|cm|m|s)(?=\W|$)/g, '$1\u00a0$2').replace(/\{(near|far)\}('s| wins| was)?/g, (all, who, then = '', at) => {
    const first = at === 0 || /[.!?] $/.test(text.slice(0, at));
    const mine = who === side;
    let out;
    if (mine && you) out = { "'s": 'your', ' wins': 'you win', ' was': 'you were', '': 'you' }[then];
    else {
      const name = mine ? names.you : names.them === 'Opponent' ? 'the opponent' : names.them;
      out = then === "'s" ? whose(name) : name + then;
    }
    return first ? out[0].toUpperCase() + out.slice(1) : out;
  });
}

export function bookFor(raw, match, names) {
  if (!raw?.points) return null;
  const side = match.playerSide === 'far' ? 'far' : 'near';
  const other = side === 'near' ? 'far' : 'near';
  const who = (name) => (name === side ? 'you' : name === other ? 'them' : null);
  const pair = ([near, far]) => (side === 'near' ? [near, far] : [far, near]);
  const place = side === 'far' ? spin : (p) => p;
  const flight = side === 'far' ? spinFlight : (f) => f;
  const words = (t) => say(t, side, names);

  const points = raw.points.map((p, i) => ({
    ...p,
    number: i + 1,
    before: pair(p.before),
    after: pair(p.after),
    server: who(p.server),
    winner: who(p.winner),
    metres: { you: p.metres?.[side], them: p.metres?.[other] },
    ending: { ...p.ending, by: who(p.ending.by), mistake: who(p.ending.mistake), land: place(p.ending.land), text: words(p.ending.text) },
    strokes: p.strokes.map((s) => ({
      ...s, by: who(s.by), at: place(s.at), stand: place(s.stand), other: place(s.other), to: place(s.to), land: place(s.land), flights: (s.flights || []).map(flight),
    })),
  }));
  const byId = Object.fromEntries(points.map((p) => [p.id, p]));
  const styleOf = (style) => style && { ...style, box: { ...style.box, places: (style.box?.places || []).map(place), targets: (style.box?.targets || []).map(place) } };
  const player = (name) => (raw.players?.[name]
    ? { ...raw.players[name], style: styleOf(raw.players[name].style), hand: raw.hands?.[name]?.hand || null, hardFrom: raw.hardFrom?.[name] }
    : null);

  return {
    points,
    byId,
    rules: raw.rules || { to: 21, sure: 1 },
    games: (raw.games || []).map((g) => {
      const [you, them] = pair([g.near, g.far]);
      const others = (g.others || []).map((o) => pair([o.near, o.far]));                    // how it may have ended too
      return { ...g, you, them, others, from: pair(g.from), winner: who(g.winner), points: points.filter((p) => p.game === g.game) };
    }),
    start: raw.start ? { score: pair([raw.start.near, raw.start.far]), sure: raw.start.sure, game: raw.start.game } : null,
    players: { you: player(side), them: player(other) },
    quality: raw.quality || {},
    fits: raw.fits || {},
  };
}

export const scoreOf = ([you, them]) => `${you}–${them}`;

// Is this the first one of its game in a list of points? Says nothing when there is only one game.
export const opensGame = (book, points, i) => book.games.length > 1 && points[i].game > 0 && points[i].game !== points[i - 1]?.game;

// The points that began at this score: "14-16", "14:16" or "14 16" as somebody types it.
export function atScore(book, text) {
  const m = /^\s*(\d{1,2})\s*[-–:,. /]\s*(\d{1,2})\s*$/.exec(text || '');
  if (!m) return null;
  return book.points.filter((p) => (p.point || p.ending.kind === 'cut') && p.before[0] === +m[1] && p.before[1] === +m[2]);
}

// "a backhand cross net" the way a player would say it
export function strokeName(s) {
  const how = s.round ? 'round the head ' : s.hand === 'backhand' && s.n > 0 ? 'backhand ' : '';
  const across = s.line === 'cross' && !/cross|serve/.test(s.name) ? 'cross ' : '';
  return `${how}${across}${s.name}`;
}

// One line for a list: "Your block, 3 cm wide", "The opponent's smash won it".
const OUT = { long: 'too long', wide: 'wide', short: 'too short' };
const centimetres = (m) => (Math.abs(m) < 1 ? `${Math.round(Math.abs(m) * 100)}\u00a0cm` : `${Math.abs(m).toFixed(1)}\u00a0m`);
export function shortEnding(point, names) {
  const { by, kind, metres, name, stroke } = point.ending;
  if (kind === 'cut') return 'The video stops here';
  if (!point.point) return 'No point, played again';
  if (!by) return 'The end was not seen';
  const player = by === 'you' ? names.you : names.them === 'Opponent' ? 'The opponent' : names.them;
  const shot = `${player === 'You' ? 'Your' : whose(player)} ${stroke === 0 ? 'serve' : name}`;
  if (kind === 'unseen') return name ? `End not seen, after ${shot.replace(/^(Your|The) /, (w) => w.toLowerCase())}` : 'The end was not seen';
  if (kind === 'in') return `${shot} won it`;
  if (kind === 'net') return `${shot}, into the net`;
  return `${shot}, ${metres == null ? 'just' : centimetres(metres)} ${OUT[kind]}`;
}

// The whole sentence. A rally can also give no point, or go on after the video has stopped.
export const howItEnded = (point) => (point.point || point.ending.kind === 'cut' ? point.ending.text : 'No point: it was played again.');

// A speed off the racket is good to about 10 %: no more digits than that.
export const about = (kmh) => (kmh >= 100 ? Math.round(kmh / 10) * 10 : Math.round(kmh / 5) * 5);

const ZONE = { front: 'at the net', mid: 'from the middle', rear: 'from the back' };
export const strokePlace = (s) => (s.n === 0 ? null : ZONE[s.zone] || null);           // a serve is always hit from the same place

export const ENDING = {
  net: { label: 'Into the net', short: 'net' },
  long: { label: 'Too long', short: 'long' },
  wide: { label: 'Wide', short: 'wide' },
  short: { label: 'Serve too short', short: 'short' },
  in: { label: 'Winner', short: 'winner' },
  unseen: { label: 'Not seen', short: '?' },
  cut: { label: 'Video stops', short: '?' },
};
