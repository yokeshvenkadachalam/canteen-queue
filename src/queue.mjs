// queue.mjs: the rules of the queue. No web server and no database in here, so the tests can check each rule on
// its own, in milliseconds.

// TODO 1: formatToken(number) turns a token number into the text on the screen and on the slip.
//   7 -> 'T007'    42 -> 'T042'    100 -> 'T100'    1234 -> 'T1234' (never cut digits off)
//   Anything that is not a whole number of 1 or more (0, -3, 2.5, '7', NaN, null): throw a RangeError.
export function formatToken(number) {
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new RangeError('Token number must be a positive safe integer');
  }

  return `T${String(number).padStart(3, '0')}`;
}

// TODO 2: estimateWait(ahead, averageSeconds) says how long someone will wait, in whole minutes, rounded UP.
//   ahead: how many tokens are waiting in front of yours (0 = you are next, so 0 minutes).
//   averageSeconds: how long the counter takes per token (90 unless AVG_SERVICE_SECONDS says otherwise).
//   3 ahead x 90 s = 270 s = 4.5 min -> 5.      2 ahead x 30 s = 60 s -> exactly 1.
//   ahead must be a whole number of 0 or more, and averageSeconds a whole number of 1 or more.
//   Anything else (-1, 1.5, '2', 0 seconds...): throw a RangeError.
export function estimateWait(ahead, averageSeconds) {
  if (!Number.isSafeInteger(ahead) || ahead < 0) {
    throw new RangeError('Ahead must be a non-negative integer');
  }

  if (!Number.isSafeInteger(averageSeconds) || averageSeconds < 1) {
    throw new RangeError('Average seconds must be a positive integer');
  }

  return Math.ceil((ahead * averageSeconds) / 60);
}

// parseToken(text): the other way round, for addresses like /api/tokens/T042. 'T042' or 't42' -> 42; anything else -> null.
export function parseToken(text) {
  const match = /^T(\d{1,6})$/i.exec(String(text).trim());
  if (!match) return null;
  const number = Number(match[1]);
  return number >= 1 ? number : null;
}

// istDay(date): the canteen's day as 'YYYY-MM-DD' in India time. Numbering starts again at T001 at midnight in India,
// which is 18:30 UTC the evening before. Servers and GitHub's runners usually run on UTC, so this matters.
const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
export function istDay(date = new Date()) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}
