# Chess.com Streak Scraper

Microservice to scrape Chess.com profile pages and extract streak data using Puppeteer.

## Features

- ✅ Scrapes Chess.com profile pages with Puppeteer
- ✅ Extracts streak number (handles comma formatting: "1,193")
- ✅ 6-hour in-memory caching per username
- ✅ CORS enabled for cross-origin requests
- ✅ Optimized for Vercel serverless deployment
- ✅ 30-second timeout for page load
- ✅ Graceful error handling

## API Endpoint

### Get Streak

```
GET /api/streak/:username
```

**Example:**
```bash
curl https://your-deployment.vercel.app/api/streak/tenali_ram23
```

**Response (Success):**
```json
{
  "username": "tenali_ram23",
  "streak": 1193,
  "cached": false,
  "timestamp": 1702300000000
}
```

**Response (Cached):**
```json
{
  "username": "tenali_ram23",
  "streak": 1193,
  "cached": true,
  "timestamp": 1702300000000
}
```

**Response (Error):**
```json
{
  "error": "Streak not found",
  "username": "invaliduser",
  "message": "Could not extract streak from profile page. User may not exist or have no streak."
}
```

## Deployment

### 1. Create New Repository

Move this directory to a new repository:

```bash
cd chess-streak-scraper
git init
git add .
git commit -m "Initial commit: Chess.com streak scraper"
git remote add origin https://github.com/yourusername/chess-streak-scraper.git
git push -u origin main
```

### 2. Deploy to Vercel

**Option A: Vercel Dashboard**
1. Go to [vercel.com](https://vercel.com)
2. Click "Add New..." → "Project"
3. Import your GitHub repository
4. Click "Deploy" (Vercel auto-detects config)

**Option B: Vercel CLI**
```bash
npm install -g vercel
vercel login
vercel --prod
```

### 3. Get Your Deployment URL

After deployment, you'll get a URL like:
```
https://chess-streak-scraper.vercel.app
```

### 4. Configure streak-card23

Set the environment variable in your main streak-card23 deployment:

**Vercel Dashboard:**
- Go to Project Settings → Environment Variables
- Add: `CHESS_SCRAPER_URL` = `https://chess-streak-scraper.vercel.app`
- Redeploy

**Or in `.env`:**
```
CHESS_SCRAPER_URL=https://chess-streak-scraper.vercel.app
```

## Local Development

```bash
npm install
npm run dev
```

Then test locally:
```bash
curl http://localhost:3000/api/streak/tenali_ram23
```

## Technical Details

### Dependencies
- **@sparticuz/chromium**: Chromium binary optimized for serverless (AWS Lambda/Vercel)
- **puppeteer-core**: Headless browser automation (without bundled Chromium)

### Caching
- **Duration**: 6 hours per username
- **Storage**: In-memory Map (serverless instances may restart)
- **HTTP Cache**: `s-maxage=21600` (6 hours) + `stale-while-revalidate=86400` (24 hours)

### Performance
- **Cold Start**: 10-20 seconds (first request)
- **Warm Start**: 5-10 seconds (subsequent requests)
- **Cached**: <100ms (from cache)

### Limitations
- **Rate Limiting**: Chess.com may block excessive requests (mitigated by 6-hour cache)
- **Page Changes**: If Chess.com updates their HTML, selectors may need updating
- **Timeout**: 30 seconds max (Vercel serverless limit)

## Troubleshooting

### "Streak not found" Error
- User doesn't exist on Chess.com
- User has no streak (never played or streak broken)
- Chess.com changed their page structure (update selectors in `api/streak.js`)

### Timeout Errors
- Chess.com is slow to load
- Vercel serverless cold start
- Solution: Retry after a few seconds

### 403 Forbidden
- Chess.com blocking the request
- Solution: User-Agent is already set, may need rotating proxies (advanced)

## Maintenance

If Chess.com updates their HTML structure, update the selectors in `api/streak.js`:

```javascript
// Look for new patterns in the evaluate() function
const match = bodyText.match(/NEW_PATTERN_HERE/i);
```

## License

MIT

## Credits

Built for [Streak Card Generator](https://github.com/VA-run23/streak-card23)
