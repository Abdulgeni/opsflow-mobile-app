import { timeAgo } from "../format";

const NOW = Date.parse("2026-06-15T12:00:00Z");
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;

describe("timeAgo", () => {
  it("says 'just now' under a minute", () => {
    expect(timeAgo(ago(30 * SEC), NOW)).toBe("just now");
  });
  it("uses minutes, hours and days", () => {
    expect(timeAgo(ago(5 * MIN), NOW)).toBe("5m ago");
    expect(timeAgo(ago(3 * HOUR), NOW)).toBe("3h ago");
    expect(timeAgo(ago(2 * DAY), NOW)).toBe("2d ago");
  });
  it("falls back to a date after a week", () => {
    expect(timeAgo(ago(10 * DAY), NOW)).not.toMatch(/ago$/);
  });
  it("treats a timestamp slightly in the future (clock skew) as 'just now'", () => {
    expect(timeAgo(new Date(NOW + 5 * SEC).toISOString(), NOW)).toBe("just now");
  });
});
