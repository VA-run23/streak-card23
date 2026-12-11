import axios from 'axios';

// In-memory cache: { key: { data, timestamp } }
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes (default)
const CHESS_CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours for Chess.com

function getCacheKey(platform, username) {
  return `${platform}:${username}`;
}

function getFromCache(key, platform = null) {
  const cached = cache.get(key);
  const ttl = platform === 'chess' ? CHESS_CACHE_TTL : CACHE_TTL;
  
  if (cached && Date.now() - cached.timestamp < ttl) {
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

async function getChessComStreak(username) {
  const cacheKey = getCacheKey('chess', username);
  const cached = getFromCache(cacheKey, 'chess'); // Use 6-hour cache
  if (cached !== null) return cached;

  try {
    // Call external Chess.com scraper service
    // Deploy your own scraper service and set the CHESS_SCRAPER_URL env variable
    // Example: https://github.com/yourusername/chess-streak-scraper
    const scraperUrl = process.env.CHESS_SCRAPER_URL || 'https://chess-streak-scraper.vercel.app';
    
    console.log(`Calling Chess.com scraper for ${username}...`);
    const response = await axios.get(
      `${scraperUrl}/streak/${encodeURIComponent(username)}`,
      { 
        timeout: 30000, // 30 seconds for scraper to load page
        headers: {
          'User-Agent': 'StreakCard23/1.0'
        }
      }
    );

    if (response.data && typeof response.data.streak === 'number') {
      const streak = response.data.streak;
      console.log(`Chess.com streak for ${username}: ${streak} days`);
      setCache(cacheKey, streak);
      return streak;
    }

    console.log('Invalid response from Chess.com scraper');
    return null;
  } catch (error) {
    console.error('Chess.com scraper error:', error.message);
    // Return null instead of 0 so card shows "unavailable"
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
        case 'chess':
        case 'chesscom':
          return await getChessComStreak(username);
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
    chess: `https://www.chess.com/member/${encodeURIComponent(username)}`,
    chesscom: `https://www.chess.com/member/${encodeURIComponent(username)}`,
    codechef: `https://www.codechef.com/users/${encodeURIComponent(username)}`,
    codeforces: `https://codeforces.com/profile/${encodeURIComponent(username)}`,
    hackerrank: `https://www.hackerrank.com/${encodeURIComponent(username)}`
  };
  return urls[platform] || '#';
}
