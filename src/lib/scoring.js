// What the person says about the score, on its way from the form to the server and back.
// In the form every number is text, "" while nothing is there.

export const NOTHING_SAID = { zero: null, start: ['', ''], game: 1, to: null, result: [['', '']] };

const MOST_AT = { 21: 30, 15: 21 };   // how many points win a game: how many a player can have in the end

const isNumber = (v) => /^\d{1,2}$/.test(String(v).trim()) && Number(v) <= 30;
const full = (pair) => pair.every(isNumber);
const empty = (pair) => pair.every((v) => String(v).trim() === '');
const numbers = (pair) => pair.map(Number);

// Can a game end like this? To 21: 21-19, 22-20 and 30-29, not 21-20.
function canEnd([a, b], to) {
  const [high, ahead] = [Math.max(a, b), Math.abs(a - b)];
  return high === to ? ahead >= 2 : high > to && high <= MOST_AT[to] && (ahead === 2 || (ahead === 1 && high === MOST_AT[to]));
}

// null when it can be sent, else what is missing
export function problemWith(said) {
  if (said.zero === false && !empty(said.start) && !full(said.start)) return 'The score at the start needs both numbers.';
  if (said.result.some((r) => !empty(r) && !full(r))) return 'Every result needs both numbers.';
  const results = said.result.filter(full).map(numbers);
  if (results.some(([a, b]) => a === b)) return 'A game cannot end in a draw.';
  const wrong = said.to && results.find((r) => !canEnd(r, said.to));
  return wrong ? `A game to ${said.to} cannot end ${wrong.join('–')}.` : null;
}

export const toRequest = (said) => ({
  zero: said.zero,
  start: said.zero === false && full(said.start) ? numbers(said.start) : null,
  game: said.zero === false ? said.game : null,
  to: said.to,
  result: said.result.filter(full).map(numbers),
});

export function fromAnswer(scoring) {
  const text = (pair) => pair.map(String);
  const result = (scoring?.result || []).map(text);
  return {
    zero: scoring?.zero ?? null,
    start: scoring?.start ? text(scoring.start) : ['', ''],
    game: scoring?.game || 1,
    to: scoring?.to ?? null,
    result: result.length ? result : [['', '']],
  };
}

export const saidAnything = (scoring) => scoring?.zero != null || Boolean(scoring?.start) || Boolean(scoring?.to) || Boolean(scoring?.result?.length);
