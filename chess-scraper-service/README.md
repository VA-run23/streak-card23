# Chess.com Streak Scraper Service

A standalone microservice that scrapes Chess.com profiles to extract the official streak count using Puppeteer.

## Why This Service?

Chess.com's streak data is rendered via JavaScript and not available through their public API. This service uses a headless browser (Puppeteer) to load the profile page, wait for the streak badge to appear (it lazy-loads after ~5 seconds), and extract the value.

Since Puppeteer is ~300MB and doesn't work well on Vercel's serverless platform, this service is deployed separately on platforms that support full Node.js environments.

## API

### `GET /streak/:username`

Fetches the Chess.com streak for a given username.

**Example:**
```bash
curl https://your-service.render.com/streak/Tenali_Ram23
```

**Response:**
```json
{
  "username": "Tenali_Ram23",
  "streak": 1003,
  "source": "chess.com",
  "timestamp": "2026-06-04T10:30:00.000Z"
}
```

### `GET /health`

Health check endpoint.

## Deployment Options

### Option 1: Render.com (Recommended - Free Tier)

1. Create account at [render.com](https://render.com)
2. Create new **Web Service**
3. Connect your GitHub repo or upload this folder
4. Set build command: `npm install`
5. Set start command: `npm start`
6. Deploy!

**Free tier includes:**
- 750 hours/month
- Sleeps after 15 min inactivity (first request takes ~10-15s)
- Perfect for this use case

### Option 2: Railway.app (Free $5 credit/month)

1. Create account at [railway.app](https://railway.app)
2. Create new project from GitHub
3. Railway auto-detects Node.js
4. Deploy!

### Option 3: Heroku (Free with credit card)

```bash
# Install Heroku CLI
heroku login
heroku create chess-streak-scraper
git push heroku main
```

Add Puppeteer buildpack:
```bash
heroku buildpacks:add jontewks/puppeteer
```

## Local Development

```bash
cd chess-scraper-service
npm install
npm start
```

Test:
```bash
curl http://localhost:3001/streak/Tenali_Ram23
```

## Environment Variables

- `PORT` - Server port (default: 3001)

## Integration with Main App

Once deployed, update your main Vercel app's `api/fetch-streak.js`:

```javascript
async function getChessStreak(username) {
  try {
    const response = await axios.get(
      `https://your-chess-scraper.onrender.com/streak/${username}`,
      { timeout: 30000 } // Long timeout for cold starts
    );
    return response.data.streak || 0;
  } catch (error) {
    console.error('Chess scraper service error:', error.message);
    return 0;
  }
}
```

## Performance Notes

- **Cold Start**: First request after inactivity takes 10-15 seconds (Render spins down free tier)
- **Warm Requests**: 5-8 seconds (page load + 6s wait for lazy-loaded streak)
- **Caching**: Consider adding Redis or in-memory cache for frequently requested users

## Security

- CORS enabled for all origins
- No authentication (read-only public data)
- Rate limiting recommended for production

## License

MIT
