/**
 * Times as the page writes them, on the 24 hour clock.
 *
 * Test: npm test
 */

const twoDigits = (value: number) => String(value).padStart(2, "0");

// -- a day that runs past midnight goes on into the small hours
export const clockOf = (minutes: number) =>
  `${twoDigits(Math.floor(minutes / 60) % 24)}:${twoDigits(minutes % 60)}`;
