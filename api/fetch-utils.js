import axios from 'axios';

// In-memory cache: { key: { data, timestamp } }
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

function getCacheKey(platform, username) {
  return `${platform}:${username}`;
}

function getFromCache(key) {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

async function getGitHubStreak(username) {
  const cacheKey = getCacheKey('github', username);
  const cached = getFromCache(cacheKey);
  if (cached !== null) return cached;

  try {
    const response = await axios.get(
      `https://streak-stats.demolab.com/?user=${encodeURIComponent(username)}&type=json`,
      { timeout: 8000 }
    );
    const streak = response.data?.currentStreak?.length || 0;
    setCache(cacheKey, streak);
    return streak;
  } catch (error) {
    console.error('GitHub fetch error:', error.message);
    return null;
  }
}

async function getLeetCodeStreak(username) {
  const cacheKey = getCacheKey('leetcode', username);
  const cached = getFromCache(cacheKey);
  if (cached !== null) return cached;

  try {
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          submissionCalendar
        }
      }
    `;

    const response = await axios.post('https://leetcode.com/graphql', {
      query: query,
      variables: { username: username }
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Referer': 'https://leetcode.com'
      },
      timeout: 10000
    });

    if (response.data.errors) {
      console.error('LeetCode GraphQL errors:', response.data.errors);
      return null;
    }

    const submissionCalendar = response.data?.data?.matchedUser?.submissionCalendar;

    if (!submissionCalendar) {
      console.log('No submission calendar data found for user:', username);
      return null;
    }

    const calendar = JSON.parse(submissionCalendar);

    if (!calendar || Object.keys(calendar).length === 0) {
      setCache(cacheKey, 0);
      return 0;
    }

    const timestamps = Object.keys(calendar)
      .map(ts => parseInt(ts))
      .filter(ts => calendar[ts] > 0)
      .sort((a, b) => b - a);

    if (timestamps.length === 0) {
      setCache(cacheKey, 0);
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
        setCache(cacheKey, 0);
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

    // LeetCode calendar max is 365 days
    streakCount = Math.min(streakCount, 365);
    setCache(cacheKey, streakCount);
    return streakCount;
  } catch (error) {
    console.error('LeetCode fetch error:', error.message);
    return null;
  }
}

async function getGFGStreak(username) {
  const cacheKey = getCacheKey('gfg', username);
  const cached = getFromCache(cacheKey);
  if (cached !== null) return cached;

  try {
    // Use raw JSON API for more reliable data fetching
    const response = await axios.get(
      `https://gfgstatscard.vercel.app/${encodeURIComponent(username)}?raw=true`,
      { timeout: 8000 }
    );

    // Get longest streak (more meaningful than current streak which resets)
    const longestStreak = response.data?.pod_solved_longest_streak;
    
    if (longestStreak !== undefined && longestStreak !== null) {
      const streak = parseInt(longestStreak);
      setCache(cacheKey, streak);
      return streak;
    }

    return null;
  } catch (error) {
    console.error('GFG fetch error:', error.message);
    return null;
  }
}

export async function fetchStreakForPlatform(platform, username) {
  const results = await Promise.allSettled([
    (async () => {
      switch (platform) {
        case 'github':
          return await getGitHubStreak(username);
        case 'leetcode':
          return await getLeetCodeStreak(username);
        case 'gfg':
        case 'geeksforgeeks':
          return await getGFGStreak(username);
        default:
          return null;
      }
    })()
  ]);

  const result = results[0];
  if (result.status === 'fulfilled') {
    return result.value;
  }
  return null;
}

export function getPlatformUrl(platform, username) {
  const urls = {
    gfg: `https://auth.geeksforgeeks.org/user/${encodeURIComponent(username)}`,
    geeksforgeeks: `https://auth.geeksforgeeks.org/user/${encodeURIComponent(username)}`,
    github: `https://github.com/${encodeURIComponent(username)}`,
    leetcode: `https://leetcode.com/${encodeURIComponent(username)}`,
    codechef: `https://www.codechef.com/users/${encodeURIComponent(username)}`,
    codeforces: `https://codeforces.com/profile/${encodeURIComponent(username)}`,
    hackerrank: `https://www.hackerrank.com/${encodeURIComponent(username)}`
  };
  return urls[platform] || '#';
}
