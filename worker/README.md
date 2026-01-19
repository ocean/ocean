# GitHub Stats Worker

A custom Cloudflare Worker that generates beautiful SVG visualizations for your GitHub profile:

- **Stats Card**: Comprehensive stats including commits, PRs, issues, code reviews, and language usage
- **Isometric Graph**: 3D isometric view of your contribution calendar

## Features

- ✨ Beautiful, GitHub-themed dark mode design
- 📊 Comprehensive statistics tracking
- 🎨 Top languages with color-coded breakdown
- 🎲 Unique isometric 3D contribution visualization
- ⚡ Fast edge caching (1-hour TTL)
- 🔒 Secure with proper CORS headers

## Setup

### Prerequisites

1. A Cloudflare account (free tier works fine)
2. Node.js and npm installed
3. A GitHub Personal Access Token with `repo` and `read:user` scopes

### Installation

1. Install Wrangler CLI:
```bash
npm install -g wrangler
```

2. Login to Cloudflare:
```bash
wrangler login
```

3. Install dependencies:
```bash
cd worker
npm install
```

4. Set your GitHub token as a secret:
```bash
wrangler secret put GITHUB_TOKEN
# Paste your GitHub Personal Access Token when prompted
```

5. (Optional) Create a KV namespace for caching:
```bash
wrangler kv:namespace create "CACHE"
# Update wrangler.toml with the returned namespace ID
```

### Deployment

Deploy to Cloudflare Workers:
```bash
npm run deploy
```

The worker will be deployed to: `https://github-stats-worker.<your-subdomain>.workers.dev`

## Usage

### In GitHub README

Add these to your GitHub profile README.md:

```markdown
## GitHub Stats

![GitHub Stats](https://github-stats-worker.<your-subdomain>.workers.dev/stats?username=yourusername)

## Contribution Graph

![Isometric Contributions](https://github-stats-worker.<your-subdomain>.workers.dev/isometric?username=yourusername)
```

### API Endpoints

#### `GET /stats?username={username}`

Generates a comprehensive stats card showing:
- Total commits (current year)
- Pull requests
- Issues
- Code reviews
- Repositories
- Stars received
- Top 8 languages with percentages

**Example:**
```
https://your-worker.workers.dev/stats?username=octocat
```

#### `GET /isometric?username={username}`

Generates an isometric 3D visualization of the contribution calendar:
- Shows last 365 days of contributions
- Height of blocks represents contribution intensity
- Color-coded like GitHub's contribution graph
- Includes legend

**Example:**
```
https://your-worker.workers.dev/isometric?username=octocat
```

## Development

Run locally:
```bash
npm run dev
```

This starts a local development server at `http://localhost:8787`

## Caching

The worker implements two levels of caching:

1. **KV Storage** (optional): Server-side caching for 1 hour
2. **HTTP Cache-Control**: Browser/CDN caching for 1 hour

This ensures fast response times while respecting GitHub API rate limits.

## Architecture

```
worker/
├── src/
│   ├── index.js       # Main worker & routing
│   ├── github.js      # GitHub API client
│   ├── stats.js       # Stats card SVG generator
│   └── isometric.js   # Isometric graph renderer
├── package.json
└── wrangler.toml      # Cloudflare config
```

## Customization

### Changing Colors

Edit the color schemes in:
- `src/stats.js` - for the stats card colors
- `src/isometric.js` - for the contribution graph colors (see `getContributionColor()`)

### Adjusting Cache Duration

Modify the TTL in `wrangler.toml` or in the code:
```javascript
await env.CACHE?.put(cacheKey, svg, { expirationTtl: 3600 }); // 1 hour
```

### Adding More Stats

Extend the GraphQL query in `src/github.js` and add rendering logic in `src/stats.js`.

## Troubleshooting

### "GitHub API error: 401"
- Check that your GITHUB_TOKEN is set correctly: `wrangler secret list`
- Ensure your token has the required scopes (`repo`, `read:user`)

### "Rate limit exceeded"
- Enable KV caching to reduce API calls
- Increase cache TTL if needed

### SVGs not rendering
- Check that the Content-Type header is `image/svg+xml`
- Verify the worker URL is accessible
- Check browser console for CORS issues

## License

MIT
