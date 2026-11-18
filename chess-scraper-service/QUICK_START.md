# Quick Start: Deploy Chess.com Scraper to Railway

## Why Railway?
- ✅ $5 free credit/month (~500 hours)
- ✅ No sleep/wake delays (unlike Render free tier)
- ✅ Doesn't conflict with your other Render project
- ✅ Simple one-click GitHub deployment
- ✅ Supports Puppeteer out of the box

## Deploy in 5 Minutes

### 1. Push to GitHub
```bash
git add .
git commit -m "Add Chess.com scraper service"
git push origin main
```

### 2. Deploy to Railway
1. Go to https://railway.app
2. Click **"Login"** → Sign in with GitHub
3. Click **"New Project"**
4. Select **"Deploy from GitHub repo"**
5. Choose your `streak-card23` repository
6. Railway will detect Node.js automatically

### 3. Configure Root Directory
After deployment starts:
1. Click on your service
2. Go to **Settings** tab
3. Scroll to **Root Directory**
4. Enter: `chess-scraper-service`
5. Click **Save**

### 4. Generate Public URL
1. Still in **Settings** → **Networking**
2. Click **"Generate Domain"**
3. Copy the URL (e.g., `https://your-service.up.railway.app`)

### 5. Update Main App
1. Go to Vercel dashboard
2. Open your main streak-card project
3. Go to **Settings** → **Environment Variables**
4. Add new variable:
   - **Name**: `CHESS_SCRAPER_URL`
   - **Value**: `https://your-service.up.railway.app` (from step 4)
5. Redeploy your Vercel app

## Test It

After both services are deployed:

```bash
# Test the scraper service directly
curl https://your-service.up.railway.app/streak/Tenali_Ram23

# Expected response (after ~10 seconds):
{
  "username": "Tenali_Ram23",
  "streak": 1003,
  "source": "chess.com",
  "timestamp": "2026-06-04T..."
}
```

Then test in your main app:
1. Visit your Vercel app URL
2. Select Chess.com platform
3. Enter username: `Tenali_Ram23`
4. Click "Add Platform"
5. Wait ~10 seconds
6. Should show: **1003 days 🔥**

## Troubleshooting

### "Service not responding"
- Wait 30 seconds for first request (Puppeteer + page load + 6s wait)
- Check Railway logs: Dashboard → Your Service → Deployments → Logs

### "Deployment failed"
- Ensure `railway.toml` is in `chess-scraper-service/` folder
- Check `package.json` has correct dependencies

### "Still showing 0 streak"
- Verify `CHESS_SCRAPER_URL` in Vercel matches your Railway URL
- Make sure URL doesn't have trailing slash
- Check Vercel function logs

## Free Tier Limits

Railway free tier gives you **$5/month credit**:
- ~500 hours of execution time
- More than enough for this service
- No conflicts with your Render project

## Cost Estimate

For typical usage:
- 100 requests/day × 10s per request = ~1000s/day
- = ~0.3 hours/day
- = ~9 hours/month
- = **Well under $5 free tier**

You're good! 🎉
