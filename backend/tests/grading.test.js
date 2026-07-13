// Hint-ladder scoring (V2 #7) — the multiplier table is the contract:
// 0 hints = full credit, then 80/70/60% ceilings.
describe('hint ladder scoring', () => {
  const HINT_MULTIPLIER = [1, 0.8, 0.7, 0.6]; // mirrors gradingService

  test.each([
    [100, 0, 100],
    [100, 1, 80],
    [100, 2, 70],
    [100, 3, 60],
    [85, 2, 59],  // 85 * 0.7 = 59.4999… in FP → rounds to 59
    [0, 3, 0],
  ])('raw %i with %i hints → %i', (raw, hints, expected) => {
    expect(Math.round(raw * HINT_MULTIPLIER[hints])).toBe(expected);
  });
});
