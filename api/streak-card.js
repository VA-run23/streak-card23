import { fetchStreakForPlatform, getPlatformUrl } from './fetch-utils.js';

function xmlEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function validateColor(color) {
  return /^#[0-9a-fA-F]{6}$/.test(color);
}

function validateUsername(username) {
  return /^[A-Za-z0-9._-]{1,40}$/.test(username);
}

const KNOWN_PLATFORMS = new Set(['github', 'leetcode', 'gfg', 'geeksforgeeks', 'chess', 'chesscom', 'codechef', 'codeforces', 'hackerrank']);

export default async function handler(req, res) {
  const { platforms, name = '', greeting = '', color = '#FF8C42' } = req.query;

  if (!platforms) {
    return res.status(400).json({ error: 'Platforms parameter required' });
  }

  // Validate color
  if (!validateColor(color)) {
    return res.status(400).json({ error: 'Invalid color format. Use #RRGGBB' });
  }

  // Validate and truncate name and greeting
  const safeName = xmlEscape(String(name).slice(0, 40));
  const safeGreeting = xmlEscape(String(greeting).slice(0, 80));

  let platformList;
  try {
    platformList = JSON.parse(decodeURIComponent(platforms));
  } catch (error) {
    return res.status(400).json({ error: 'Invalid platforms parameter' });
  }

  if (!Array.isArray(platformList) || platformList.length === 0 || platformList.length > 8) {
    return res.status(400).json({ error: 'Platforms must be an array of 1-8 items' });
  }

  // Validate each platform
  for (const platform of platformList) {
    if (!platform.platform || !platform.username) {
      return res.status(400).json({ error: 'Each platform must have platform and username' });
    }
    if (!KNOWN_PLATFORMS.has(platform.platform)) {
      return res.status(400).json({ error: `Unknown platform: ${platform.platform}` });
    }
    if (!validateUsername(platform.username)) {
      return res.status(400).json({ error: `Invalid username: ${platform.username}` });
    }
  }

  // Fetch live streak data for all platforms
  const streakResults = await Promise.allSettled(
    platformList.map(async (platform) => {
      const streak = await fetchStreakForPlatform(platform.platform, platform.username);
      return { ...platform, streak };
    })
  );

  const platformsWithStreaks = streakResults
    .filter(result => result.status === 'fulfilled')
    .map(result => result.value);

  const platformNames = {
    gfg: 'GFG',
    geeksforgeeks: 'GFG',
    github: 'GitHub',
    leetcode: 'LeetCode',
    chess: 'Chess.com',
    chesscom: 'Chess.com',
    codechef: 'CodeChef',
    codeforces: 'Codeforces',
    hackerrank: 'HackerRank'
  };

  const showHeader = safeName.trim() !== '' || safeGreeting.trim() !== '';

  const hexToRgb = (hex) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : { r: 255, g: 140, b: 66 };
  };

  const rgbToHex = (r, g, b) => {
    return "#" + [r, g, b].map(x => {
      const hex = Math.max(0, Math.min(255, Math.round(x))).toString(16);
      return hex.length === 1 ? "0" + hex : hex;
    }).join('');
  };

  const baseRgb = hexToRgb(color);
  const lighterColor = rgbToHex(
    Math.min(255, baseRgb.r + 40),
    Math.min(255, baseRgb.g + 40),
    Math.min(255, baseRgb.b + 40)
  );
  const darkerColor = rgbToHex(
    Math.max(0, baseRgb.r - 30),
    Math.max(0, baseRgb.g - 30),
    Math.max(0, baseRgb.b - 30)
  );

  const tabsPerRow = Math.min(4, platformsWithStreaks.length);
  const cardWidth = Math.max(300, 20 + (tabsPerRow * 140));
  const headerHeight = showHeader ? 100 : 0;
  const tabHeight = 55;
  const rows = Math.ceil(platformsWithStreaks.length / tabsPerRow);
  const tabsHeight = rows * tabHeight + 20;
  const cardHeight = headerHeight + tabsHeight;

  let tabsHtml = '';
  platformsWithStreaks.forEach((platform, index) => {
    const row = Math.floor(index / tabsPerRow);
    const col = index % tabsPerRow;
    const x = 20 + (col * 140);
    const y = headerHeight + 10 + (row * tabHeight);
    const streak = platform.streak;
    const username = platform.username || 'user';
    const url = getPlatformUrl(platform.platform, username);
    const platformName = platformNames[platform.platform] || platform.platform.toUpperCase();

    // Display "unavailable" if streak is null
    let streakText;
    if (streak === null) {
      streakText = 'unavailable';
    } else if (platform.platform === 'leetcode') {
      streakText = `${streak}/365 🔥`;
    } else {
      streakText = `${streak} days 🔥`;
    }

    tabsHtml += `
      <a href="${xmlEscape(url)}" target="_blank" rel="noopener noreferrer">
        <g class="tab">
          <rect x="${x}" y="${y}" width="130" height="45" fill="${xmlEscape(color)}" rx="8" opacity="0.95"/>
          <text x="${x + 10}" y="${y + 20}" fill="white" font-size="13" font-weight="600">
            ${xmlEscape(platformName)}
          </text>
          <text x="${x + 10}" y="${y + 36}" fill="white" font-size="${streak === null ? '12' : '18'}" font-weight="700">
            ${xmlEscape(streakText)}
          </text>
        </g>
      </a>
    `;
  });

  const headerSvg = showHeader ? `
    <rect width="${cardWidth}" height="${headerHeight}" fill="url(#bgGrad)" rx="12"/>
    <rect y="12" width="${cardWidth}" height="${headerHeight - 12}" fill="url(#bgGrad)"/>
    ${safeName.trim() !== '' ? `<text x="30" y="38" fill="white" font-size="32" font-weight="bold">${safeName}</text>` : ''}
    ${safeGreeting.trim() !== '' ? `<text x="30" y="${safeName.trim() !== '' ? '65' : '50'}" fill="white" font-size="15" opacity="0.95">${safeGreeting}</text>` : ''}
  ` : '';

  const svg = `
    <svg width="${cardWidth}" height="${cardHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${xmlEscape(lighterColor)};stop-opacity:1" />
          <stop offset="50%" style="stop-color:${xmlEscape(color)};stop-opacity:1" />
          <stop offset="100%" style="stop-color:${xmlEscape(darkerColor)};stop-opacity:1" />
        </linearGradient>
        <style>
          .tab { transition: opacity 0.3s; cursor: pointer; }
          .tab:hover rect { opacity: 1 !important; }
          a { cursor: pointer; }
        </style>
      </defs>
      
      <rect width="${cardWidth}" height="${cardHeight}" fill="#FFF5EB" rx="12"/>
      <rect width="${cardWidth}" height="${cardHeight}" fill="none" stroke="${xmlEscape(lighterColor)}" stroke-width="3" rx="12"/>
      
      ${headerSvg}
      
      ${tabsHtml}
    </svg>
  `;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=86400');
  res.send(svg);
}
