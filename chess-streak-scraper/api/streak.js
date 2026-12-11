import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';

// In-memory cache: { username: { streak, timestamp } }
const cache = new Map();
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours

function getFromCache(username) {
  const cached = cache.get(username);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    console.log(`Cache hit for ${username}: ${cached.streak} days`);
    return cached.streak;
  }
  cache.delete(username);
  return null;
}

function setCache(username, streak) {
  cache.set(username, { streak, timestamp: Date.now() });
  console.log(`Cached ${username}: ${streak} days`);
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  // Cache headers: 6 hours
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Extract username from URL path
  const url = req.url || '';
  const pathParts = url.split('/').filter(p => p && !p.includes('?'));
  const username = pathParts[pathParts.length - 1] || req.query.username;

  if (!username) {
    return res.status(400).json({ 
      error: 'Username required',
      usage: 'GET /api/streak/:username'
    });
  }

  // Check cache first
  const cachedStreak = getFromCache(username);
  if (cachedStreak !== null) {
    return res.status(200).json({ 
      username, 
      streak: cachedStreak,
      cached: true,
      timestamp: Date.now()
    });
  }

  console.log(`Scraping Chess.com for ${username}...`);

  let browser = null;
  
  try {
    // Launch Puppeteer with Chromium
    browser = await puppeteer.launch({
      args: chromium.args,
      defaultViewport: chromium.defaultViewport,
      executablePath: await chromium.executablePath(),
      headless: chromium.headless,
    });

    const page = await browser.newPage();
    
    // Set user agent to avoid detection
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    );

    console.log(`Loading profile page for ${username}...`);
    
    // Navigate to Chess.com profile
    await page.goto(`https://www.chess.com/member/${username}`, {
      waitUntil: 'networkidle2',
      timeout: 25000
    });

    console.log('Page loaded, extracting streak...');

    // Wait a bit for dynamic content
    await page.waitForTimeout(2000);

    // Extract streak from page
    const streak = await page.evaluate(() => {
      // Try multiple selectors/patterns
      const bodyText = document.body.innerText;
      
      // Pattern 1: "1,193 Day Streak" or "1193 Day Streak"
      const match1 = bodyText.match(/(\d{1,4}(?:,\d{3})?)\s*Day\s*Streak/i);
      if (match1) {
        return parseInt(match1[1].replace(/,/g, ''));
      }

      // Pattern 2: Look for specific classes or data attributes
      const streakElements = document.querySelectorAll('[class*="streak"], [data-cy*="streak"]');
      for (const el of streakElements) {
        const text = el.innerText || el.textContent;
        const match = text.match(/(\d{1,4}(?:,\d{3})?)\s*(?:Day|day)/i);
        if (match) {
          return parseInt(match[1].replace(/,/g, ''));
        }
      }

      return null;
    });

    await browser.close();
    browser = null;

    if (streak === null || isNaN(streak)) {
      console.log(`No streak found for ${username}`);
      return res.status(404).json({ 
        error: 'Streak not found',
        username,
        message: 'Could not extract streak from profile page. User may not exist or have no streak.'
      });
    }

    console.log(`Successfully scraped ${username}: ${streak} days`);
    
    // Cache the result
    setCache(username, streak);

    return res.status(200).json({ 
      username, 
      streak,
      cached: false,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('Scraping error:', error);
    
    // Clean up browser if still open
    if (browser) {
      try {
        await browser.close();
      } catch (e) {
        console.error('Error closing browser:', e);
      }
    }

    return res.status(500).json({ 
      error: 'Failed to scrape Chess.com',
      username,
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
}
