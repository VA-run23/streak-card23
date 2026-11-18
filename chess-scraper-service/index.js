import express from 'express';
import cors from 'cors';
import puppeteer from 'puppeteer';

const app = express();
const PORT = process.env.PORT || 3001;

// Enable CORS for all origins
app.use(cors());

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'Chess.com Streak Scraper',
    status: 'running',
    endpoints: {
      streak: 'GET /streak/:username',
      health: 'GET /health'
    }
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Main endpoint to fetch Chess.com streak
app.get('/streak/:username', async (req, res) => {
  const { username } = req.params;
  
  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  console.log(`Fetching Chess.com streak for: ${username}`);
  
  let browser;
  try {
    // Launch puppeteer
    browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--no-first-run',
        '--no-zygote',
        '--single-process',
      ]
    });

    const page = await browser.newPage();
    
    // Set viewport and user agent
    await page.setViewport({ width: 1280, height: 800 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Navigate to Chess.com profile
    console.log(`Navigating to https://www.chess.com/member/${username}`);
    await page.goto(`https://www.chess.com/member/${username}`, {
      waitUntil: 'networkidle2',
      timeout: 30000
    });

    // Wait for the page to load and streak to appear (5+ seconds as mentioned)
    await new Promise(resolve => setTimeout(resolve, 6000));

    // Extract streak value
    const streakData = await page.evaluate(() => {
      // Method 1: Look for streak badge with specific class
      const streakElements = document.querySelectorAll('.streak-badge-name, .badges-name, [class*="streak"]');
      for (const el of streakElements) {
        const text = el.textContent || '';
        if (text.includes('Day Streak')) {
          const match = text.match(/([0-9,]+)\s*Day\s*Streak/i);
          if (match && match[1]) {
            return parseInt(match[1].replace(/,/g, ''));
          }
        }
      }

      // Method 2: Search in profile sidebar
      const sidebar = document.querySelector('#profile-sidebar');
      if (sidebar) {
        const sidebarText = sidebar.innerText;
        const match = sidebarText.match(/([0-9,]+)\s*Day\s*Streak/i);
        if (match && match[1]) {
          return parseInt(match[1].replace(/,/g, ''));
        }
      }

      // Method 3: Search entire body as fallback
      const bodyText = document.body.innerText;
      const bodyMatch = bodyText.match(/([0-9,]+)\s*Day\s*Streak/i);
      if (bodyMatch && bodyMatch[1]) {
        return parseInt(bodyMatch[1].replace(/,/g, ''));
      }

      return null;
    });

    await browser.close();

    if (streakData !== null && streakData > 0) {
      console.log(`✓ Chess.com streak found for ${username}: ${streakData} days`);
      return res.json({
        username,
        streak: streakData,
        source: 'chess.com',
        timestamp: new Date().toISOString()
      });
    } else {
      console.log(`✗ Chess.com streak not found for ${username}`);
      return res.status(404).json({
        error: 'Streak not found',
        username,
        message: 'Could not find streak data on profile. User may not have a streak or profile is private.'
      });
    }

  } catch (error) {
    console.error('Error fetching Chess.com streak:', error.message);
    if (browser) {
      await browser.close();
    }
    return res.status(500).json({
      error: 'Failed to fetch streak',
      username,
      message: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Chess.com Streak Scraper running on port ${PORT}`);
  console.log(`📍 Endpoints:`);
  console.log(`   - GET http://localhost:${PORT}/streak/:username`);
  console.log(`   - GET http://localhost:${PORT}/health`);
});
