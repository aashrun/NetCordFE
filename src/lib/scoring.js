// What the person says about the score, on its way from the form to the server and back.
// In the form every number is text, "" while nothing is there.

export const NOTHING_SAID = { zero: null, start: ['', ''], game: 1, result: [['', '']] };

const isNumber = (v) => /^\d{1,2}$/.test(String(v).trim()) && Number(v) <= 30;
const full = (pair) => pair.every(isNumber);
const empty = (pair) => pair.every((v) => String(v).trim() === '');
const numbers = (pair) => pair.map(Number);

// null when it can be sent, else what is missing
export function problemWith(said) {
  if (said.zero === false && !empty(said.start) && !full(said.start)) return 'The score at the start needs both numbers.';
  if (said.result.some((r) => !empty(r) && !full(r))) return 'Every result needs both numbers.';
  if (said.result.some((r) => full(r) && r[0].trim() === r[1].trim())) return 'A game cannot end in a draw.';
  return null;
}

export const toRequest = (said) => ({
  zero: said.zero,
  start: said.zero === false && full(said.start) ? numbers(said.start) : null,
  game: said.zero === false ? said.game : null,
  result: said.result.filter(full).map(numbers),
});

export function fromAnswer(scoring) {
  const text = (pair) => pair.map(String);
  const result = (scoring?.result || []).map(text);
  return {
    zero: scoring?.zero ?? null,
    start: scoring?.start ? text(scoring.start) : ['', ''],
    game: scoring?.game || 1,
    result: result.length ? result : [['', '']],
  };
}

export const saidAnything = (scoring) => scoring?.zero != null || Boolean(scoring?.start) || Boolean(scoring?.result?.length);
