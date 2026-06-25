# Quick Start Guide - 10 Minutes to Running

Get the GitHub PR Cost Analyzer up and running in 10 minutes.

## Prerequisites

- Node.js 16+ (`node --version`)
- Git
- GitHub account with repository access
- 10 minutes of time

## Step 1: Install (2 min)

```bash
# Clone or navigate to project
cd Claude_Hackathon

# Install dependencies
npm install
```

Expected output: `added XXX packages`

## Step 2: Configure (3 min)

### Get GitHub Token

1. Go to https://github.com/settings/tokens
2. Click "Generate new token" → "Generate new token (classic)"
3. Name it: `pr-cost-analyzer`
4. Select scope: ✅ `repo` (full control)
5. Copy the token

### Create .env File

```bash
# Copy template
cp .env.example .env

# Open .env in editor and fill in:
```

**Edit `.env`:**
```
GITHUB_TOKEN=ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
WEBHOOK_SECRET=your-secret-here-make-it-random
PORT=3000
```

**Generate random webhook secret:**
```bash
# Use OpenSSL or any random string
openssl rand -base64 32

# Or just type something like: "my-super-secret-webhook-key-12345"
```

## Step 3: Test Locally (3 min)

### Terminal 1: Start Server

```bash
npm run dev
```

Expected output:
```
🚀 GitHub PR Cost Analyzer running on port 3000
Webhook endpoint: http://localhost:3000/webhook
```

### Terminal 2: Send Test Webhook

```bash
node test-webhook.js
```

Expected output:
```
📤 Sending test webhook...
✅ Response: 200
{ success: true, costImpact: {...} }
```

## Step 4: Deploy (2 min)

### Option A: Heroku (Recommended for Testing)

```bash
# Install Heroku CLI first
heroku login
heroku create your-pr-analyzer
heroku config:set GITHUB_TOKEN=ghp_xxxxx
heroku config:set WEBHOOK_SECRET=your-secret
git push heroku main

# Get URL
heroku apps:info your-pr-analyzer
# Webhook URL: https://your-pr-analyzer.herokuapp.com/webhook
```

### Option B: ngrok (Best for Local Development)

```bash
# Install from https://ngrok.com/download

# In terminal with npm running, open new terminal and run:
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok.io)
# This is your webhook URL
```

### Option C: Docker

```bash
docker build -t pr-analyzer .
docker run -p 3000:3000 \
  -e GITHUB_TOKEN=ghp_xxxxx \
  -e WEBHOOK_SECRET=your-secret \
  pr-analyzer
```

## Step 5: Configure GitHub Webhook

1. Go to your GitHub repository
2. Settings → Webhooks → Add webhook
3. Fill in:
   - **Payload URL:** `https://your-domain.com/webhook` (from Step 4)
   - **Content type:** `application/json`
   - **Secret:** `your-webhook-secret` (from .env)
   - **Events:** Pull requests ✅
   - **Active:** ✅ Checked

4. Click "Add webhook"

## Done! 🎉

### Now when you:
1. **Create or update a PR** in the repo
2. The webhook fires automatically
3. Analyzer examines the diff
4. **A comment appears on your PR** with cost analysis

## Example PR Comment

```markdown
📈 Cost Impact Analysis

Estimated Daily Cost Change: +$1.50
Estimated Monthly Cost Change: +$45.00

Changes Detected:
- Lines Added: 87
- Lines Removed: 12
- Files Modified: 3

Recommendations:
1. ⚠️ High number of API calls detected. Consider caching.
2. 💾 No caching detected. Add Redis or in-memory cache.
```

## Troubleshooting

### "npm install fails"
```bash
npm cache clean --force
npm install
```

### "Test webhook fails"
Check that:
- Server is running (`npm run dev`)
- `GITHUB_TOKEN` and `WEBHOOK_SECRET` are set in `.env`
- Port 3000 is free

### "Webhook not posting comments"
1. Check webhook delivery logs in GitHub:
   Settings → Webhooks → Your webhook → Recent Deliveries
2. Verify `WEBHOOK_SECRET` matches exactly
3. Confirm `GITHUB_TOKEN` has `repo` scope

### "Still stuck?"
1. Read `README.md` for detailed setup
2. Check `DEPLOYMENT.md` for your platform
3. Run with debug: `DEBUG=1 npm run dev`

## Next Steps

- 📖 Read `README.md` for full documentation
- 🚀 See `DEPLOYMENT.md` for production setup
- 📊 Check `COST_SCENARIOS.md` for real examples
- 🔧 Review `ADVANCED_USAGE.md` for customization

## File Reference

| File | Purpose |
|------|---------|
| `server.js` | Main webhook handler |
| `analyzer.js` | Detects cost patterns in diffs |
| `costCalculator.js` | Calculates financial impact |
| `github.js` | GitHub API integration |
| `.env` | Your configuration (secret) |
| `package.json` | Dependencies |
| `test-webhook.js` | Local testing |

## Success Indicators

✅ You'll know it's working when:
- Server runs without errors: `npm run dev`
- Test webhook succeeds: `node test-webhook.js`
- GitHub webhook shows "Recent Deliveries"
- PR comments appear automatically

## Time Check

- Installation: 2 min ✅
- Configuration: 3 min ✅
- Testing: 2 min ✅
- Setup: 3 min ✅
- **Total: ~10 minutes** ✅

---

**Ready to analyze PR costs? Create a test PR in your repo and watch the magic happen!** 🎯
