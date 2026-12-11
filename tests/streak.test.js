import { describe, it, expect } from 'vitest';

// Test SVG escaping
function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

describe('SVG XML Escaping', () => {
  it('should escape special XML characters', () => {
    expect(xmlEscape('Hello & World')).toBe('Hello &amp; World');
    expect(xmlEscape('<script>')).toBe('&lt;script&gt;');
    expect(xmlEscape('a "quoted" string')).toBe('a &quot;quoted&quot; string');
    expect(xmlEscape("a 'quoted' string")).toBe('a &apos;quoted&apos; string');
  });

  it('should handle complex strings', () => {
    const input = '<script>alert("XSS")</script>';
    const expected = '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;';
    expect(xmlEscape(input)).toBe(expected);
  });
});

// Test LeetCode streak calculation
function calculateLeetCodeStreak(submissionCalendar) {
  if (!submissionCalendar || Object.keys(submissionCalendar).length === 0) {
    return 0;
  }

  const timestamps = Object.keys(submissionCalendar)
    .map(ts => parseInt(ts))
    .filter(ts => submissionCalendar[ts] > 0)
    .sort((a, b) => b - a);

  if (timestamps.length === 0) {
    return 0;
  }

  const getDayStart = (timestamp) => {
    const date = new Date(timestamp * 1000);
    return Math.floor(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) / 1000);
  };

  const uniqueDays = [...new Set(timestamps.map(ts => getDayStart(ts)))].sort((a, b) => b - a);
  const now = new Date();
  const todayStart = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 1000);
  const oneDaySeconds = 86400;

  let streakCount = 0;
  let expectedDay = todayStart;

  if (uniqueDays[0] < todayStart) {
    expectedDay = todayStart - oneDaySeconds;
    if (uniqueDays[0] < expectedDay) {
      return 0;
    }
  }

  for (const day of uniqueDays) {
    if (day === expectedDay) {
      streakCount++;
      expectedDay -= oneDaySeconds;
    } else if (day < expectedDay) {
      break;
    }
  }

  return Math.min(streakCount, 365);
}

describe('LeetCode Streak Calculation', () => {
  const oneDaySeconds = 86400;
  const now = new Date();
  const todayStart = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 1000);
  const yesterdayStart = todayStart - oneDaySeconds;

  it('should return 0 for empty calendar', () => {
    expect(calculateLeetCodeStreak({})).toBe(0);
    expect(calculateLeetCodeStreak(null)).toBe(0);
  });

  it('should calculate streak with today submission', () => {
    const calendar = {
      [todayStart]: 1,
      [yesterdayStart]: 1,
      [yesterdayStart - oneDaySeconds]: 1
    };
    expect(calculateLeetCodeStreak(calendar)).toBe(3);
  });

  it('should handle yesterday grace day', () => {
    const calendar = {
      [yesterdayStart]: 1,
      [yesterdayStart - oneDaySeconds]: 1
    };
    expect(calculateLeetCodeStreak(calendar)).toBe(2);
  });

  it('should return 0 for gap in streak', () => {
    const calendar = {
      [yesterdayStart - (2 * oneDaySeconds)]: 1,
      [yesterdayStart - (3 * oneDaySeconds)]: 1
    };
    expect(calculateLeetCodeStreak(calendar)).toBe(0);
  });

  it('should cap at 365 days', () => {
    const calendar = {};
    for (let i = 0; i < 400; i++) {
      calendar[todayStart - (i * oneDaySeconds)] = 1;
    }
    expect(calculateLeetCodeStreak(calendar)).toBe(365);
  });

  it('should ignore days with zero submissions', () => {
    const calendar = {
      [todayStart]: 5,
      [yesterdayStart]: 0,
      [yesterdayStart - oneDaySeconds]: 3
    };
    expect(calculateLeetCodeStreak(calendar)).toBe(1);
  });
});

// Test GFG parser
function parseGFGStreak(jsonData) {
  if (!jsonData) return null;
  
  const longestStreak = jsonData.pod_solved_longest_streak;
  
  if (longestStreak !== undefined && longestStreak !== null) {
    return parseInt(longestStreak);
  }
  
  return null;
}

describe('GFG Parser', () => {
  it('should parse longest streak from GFG JSON', () => {
    const mockJson = {
      pod_solved_current_streak: 1,
      pod_solved_longest_streak: 706
    };
    expect(parseGFGStreak(mockJson)).toBe(706);
  });

  it('should return null for invalid data', () => {
    const mockJson = { some_other_field: 123 };
    expect(parseGFGStreak(mockJson)).toBe(null);
  });

  it('should handle zero streak', () => {
    const mockJson = { pod_solved_longest_streak: 0 };
    expect(parseGFGStreak(mockJson)).toBe(0);
  });
});
