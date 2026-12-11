# Quick Deployment Guide

## Step 1: Move to Separate Repo

```bash
# Navigate to parent directory
cd f:\

# Move the scraper to its own location
mv f:\streak-card23\chess-streak-scraper f:\chess-streak-scraper

# Initialize new git repo
cd f:\chess-streak-scraper
git init
git add .
git commit -m "feat: Chess.com streak scraper microservice with 6-hour caching"

# Create GitHub repo and push
# (Create repo on GitHub first: github.com/new)
git remote add origin https://github.com/YOUR_USERNAME/chess-streak-scraper.git
git branch -M main
git push -u origin main
```

## Step 2: Deploy to Vercel

### Option A: Vercel Dashboard (Easiest)
1. Go to https://vercel.com/dashboard
2. Click **"Add New..."** → **"Project"**
3. Click **"Import Git Repository"**
4. Select `chess-streak-scraper` repo
5. Click **"Deploy"** (no config needed, auto-detected)
6. Wait 2-3 minutes ⏱️
7. Copy your deployment URL: `https://chess-streak-scraper.vercel.app`

### Option B: Vercel CLI
```bash
npm install -g vercel
cd f:\chess-streak-scraper
vercel login
vercel --prod
# Copy the deployment URL from output
```

## Step 3: Configure Main App

Go to your **streak-card23** Vercel project:

1. Go to **Settings** → **Environment Variables**
2. Add new variable:
   - **Name**: `CHESS_SCRAPER_URL`
   - **Value**: `https://chess-streak-scraper.vercel.app` (your deployment URL)
   - **Environment**: Production, Preview, Development (all)
3. Click **"Save"**
4. Go to **Deployments** → **Redeploy** latest deployment

## Step 4: Test

```bash
# Test the scraper directly
curl https://chess-streak-scraper.vercel.app/api/streak/tenali_ram23

# Should return:
# {"username":"tenali_ram23","streak":1193,"cached":false,"timestamp":...}

# Test through main app
curl https://streak-card23.vercel.app/api/fetch-streak/chess/tenali_ram23

# Should return:
# {"platform":"chess","username":"tenali_ram23","streak":1193,"available":true,"source":"api","url":"..."}
```

## Step 5: Verify in UI

1. Go to https://streak-card23.vercel.app
2. Add Chess.com platform
3. Enter username: `tenali_ram23`
4. Click "Add Platform"
5. Should show: **1193 days** ✓

## Troubleshooting

### "CHESS_SCRAPER_URL is not defined"
- Make sure env variable is set in Vercel
- Redeploy after adding env variable

### "Failed to add platform"
- Check scraper is deployed: visit `https://your-scraper.vercel.app/api/streak/tenali_ram23`
- Check CORS is enabled (should return JSON, not error)
- Check Vercel function logs for errors

### "Streak shows as unavailable"
- Scraper returned null/error
- Check Chess.com username is correct
- Wait a few seconds and try again (cold start)

## Performance Notes

- **First request**: 10-20 seconds (cold start + page scrape)
- **Cached requests**: <100ms (from 6-hour cache)
- **Subsequent requests**: 5-10 seconds (warm instance)

## Cost

- **Vercel Free Tier**: 100GB bandwidth/month
- **Estimated**: ~1KB per request = 100,000 requests/month
- **With 6-hour cache**: Even less load

Should be fine for personal use! 🎉

---

**That's it! Chess.com streaks are now working! 🚀**
