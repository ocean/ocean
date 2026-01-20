# Deployment Guide

This guide will help you deploy the custom GitHub stats worker to Cloudflare Workers.

## Prerequisites

1. **Cloudflare Account**: Sign up at [cloudflare.com](https://cloudflare.com) (free tier is sufficient)
2. **GitHub Personal Access Token**: Create one at [github.com/settings/tokens](https://github.com/settings/tokens)
   - Scopes needed: `repo`, `read:user`
3. **Node.js**: Version 16+ installed on your machine

## Step 1: Install Wrangler CLI

Wrangler is Cloudflare's CLI tool for managing Workers.

```bash
npm install -g wrangler
```

Verify installation:
```bash
wrangler --version
```

## Step 2: Login to Cloudflare

```bash
wrangler login
```

This will open a browser window to authenticate with your Cloudflare account.

## Step 3: Configure Your Username

**IMPORTANT**: For security, the worker is configured to only generate stats for ONE GitHub username (yours).

Edit `worker/wrangler.toml` and set your GitHub username:

```toml
[vars]
USERNAME = "ocean"  # Change this to YOUR GitHub username
```

This prevents anyone from using your GitHub token to query other users' data.

## Step 4: Prepare the Worker

Navigate to the worker directory:
```bash
cd worker
```

Install dependencies:
```bash
npm install
```

## Step 5: Set GitHub Token

Set your GitHub Personal Access Token as a Cloudflare secret:

```bash
wrangler secret put GITHUB_TOKEN
```

When prompted, paste your GitHub token and press Enter.

## Step 6: (Optional) Create KV Namespace for Caching

KV caching reduces API calls and improves performance:

```bash
wrangler kv:namespace create "CACHE"
```

This will output something like:
```
🌀 Creating namespace with title "github-stats-worker-CACHE"
✨ Success!
Add the following to your wrangler.toml:
[[kv_namespaces]]
binding = "CACHE"
id = "abcdef123456"
```

Copy the provided configuration and uncomment/update the KV section in `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "CACHE"
id = "your-actual-namespace-id"
```

## Step 7: Deploy the Worker

Deploy to Cloudflare:

```bash
npm run deploy
```

You'll see output like:
```
✨ Success! Uploaded worker to Cloudflare Workers
🌐 https://github-stats-worker.your-subdomain.workers.dev
```

**Save this URL!** You'll need it for the next steps.

## Step 8: Test the Worker

Test all endpoints in your browser (no username parameter needed - it uses the configured USERNAME):

1. **Stats Card**: `https://github-stats-worker.your-subdomain.workers.dev/stats`
2. **Isometric Graph**: `https://github-stats-worker.your-subdomain.workers.dev/isometric`
3. **Streak Tracker**: `https://github-stats-worker.your-subdomain.workers.dev/streak`
4. **Coding Habits**: `https://github-stats-worker.your-subdomain.workers.dev/habits`
5. **Notable Contributions**: `https://github-stats-worker.your-subdomain.workers.dev/notable`

You should see SVG images rendered in your browser. The worker will use the USERNAME configured in `wrangler.toml`.

## Step 9: Update GitHub Actions Workflow

Edit `.github/workflows/custom-stats.yml` and replace the placeholder URL:

```yaml
WORKER_URL="https://github-stats-worker.YOUR-SUBDOMAIN.workers.dev"
```

Replace `YOUR-SUBDOMAIN` with your actual Cloudflare Workers subdomain.

**Note**: You no longer need to pass the username as a query parameter - it's configured in the worker.

## Step 10: Commit and Push

Commit the workflow file:

```bash
git add .github/workflows/custom-stats.yml
git commit -m "Add custom stats generation workflow"
git push
```

## Step 11: Run the Workflow

Go to your GitHub repository → Actions → "Generate Custom GitHub Stats" → Run workflow

This will generate five new files:
- `custom-stats.svg` - Your comprehensive stats card
- `custom-isometric.svg` - Your 3D isometric contribution graph
- `custom-streak.svg` - Your contribution streak tracker
- `custom-habits.svg` - Your coding habits analysis
- `custom-notable.svg` - Your notable contributions showcase

## Step 12: Update README

Add the SVGs to your `README.md`:

```markdown
## GitHub Stats

![GitHub Stats](./custom-stats.svg)

## Contribution Graph

![Isometric Contributions](./custom-isometric.svg)

## Contribution Streak

![Streak](./custom-streak.svg)

## Coding Habits

![Coding Habits](./custom-habits.svg)

## Notable Contributions

![Notable](./custom-notable.svg)
```

Or use the worker URLs directly for always-fresh stats (no username parameter needed):

```markdown
## GitHub Stats

![GitHub Stats](https://github-stats-worker.your-subdomain.workers.dev/stats)

## 3D Contribution Graph

![Isometric Contributions](https://github-stats-worker.your-subdomain.workers.dev/isometric)

## Contribution Streak 🔥

![Streak](https://github-stats-worker.your-subdomain.workers.dev/streak)

## Coding Habits ⏰

![Habits](https://github-stats-worker.your-subdomain.workers.dev/habits)

## Notable Contributions ⭐

![Notable](https://github-stats-worker.your-subdomain.workers.dev/notable)
```

## Updating the Worker

After making code changes:

```bash
cd worker
npm run deploy
```

The changes will be live immediately!

## Troubleshooting

### Error: "GitHub API error: 401"

**Solution**: Your GitHub token is invalid or missing.

```bash
cd worker
wrangler secret put GITHUB_TOKEN
# Enter your token when prompted
```

### Error: "Rate limit exceeded"

**Solution**: Enable KV caching (see Step 5) or increase cache TTL.

### Worker not updating

**Solution**: Clear the cache:
- For KV: Delete keys from the Cloudflare dashboard
- For HTTP: Wait for TTL to expire (1 hour) or add a cache-busting parameter: `?username=ocean&v=2`

### SVGs not showing in README

**Solutions**:
1. Ensure files are committed and pushed
2. Check file paths are correct
3. Try adding `?raw=true` to URL if using direct worker links
4. Clear GitHub's image cache by adding `?v=1` (increment number)

## Cost

With Cloudflare Workers free tier:
- **100,000 requests/day** - More than enough for a personal profile
- **KV reads**: 100,000/day free
- **KV writes**: 1,000/day free

You'll stay well within free limits unless your profile gets massive traffic!

## Custom Domain (Optional)

To use a custom domain like `stats.yourdomain.com`:

1. Add your domain to Cloudflare
2. In the Workers dashboard, go to your worker → Settings → Triggers
3. Add a Custom Domain
4. Update the URLs in your workflow and README

## Support

If you encounter issues:
1. Check [Cloudflare Workers docs](https://developers.cloudflare.com/workers/)
2. Review the [worker/README.md](worker/README.md) for detailed info
3. Check GitHub Actions logs for workflow errors
