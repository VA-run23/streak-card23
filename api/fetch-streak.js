import { fetchStreakForPlatform, getPlatformUrl } from './fetch-utils.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let { platform, username } = req.query;

  if (!platform || !username) {
    const urlPath = req.url.split('?')[0];
    const pathParts = urlPath.split('/').filter(p => p);
    if (pathParts.length >= 3) {
      platform = pathParts[pathParts.length - 2];
      username = pathParts[pathParts.length - 1];
    }
  }

  if (!platform || !username) {
    return res.status(400).json({ error: 'Platform and username required' });
  }

  try {
    const streakCount = await fetchStreakForPlatform(platform, username);

    res.status(200).json({
      platform,
      username,
      streak: streakCount === null ? 0 : streakCount,
      available: streakCount !== null,
      source: streakCount !== null ? 'api' : 'unavailable',
      url: getPlatformUrl(platform, username)
    });
  } catch (error) {
    console.error('Handler error:', error);
    res.status(500).json({ error: 'Failed to fetch streak data', details: error.message });
  }
}
