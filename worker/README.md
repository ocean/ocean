# GitHub Stats Worker

A custom Cloudflare Worker that generates beautiful SVG visualizations for your GitHub profile:

- **Stats Card**: Comprehensive stats including commits, PRs, issues, code reviews, and language usage
- **Isometric Graph**: Unique 3D isometric view of your contribution calendar
- **Streak Tracker**: Current and longest contribution streaks
- **Coding Habits**: Analysis of your best coding times and patterns
- **Notable Contributions**: Showcase your most impactful merged PRs

## Features

- ✨ Beautiful, GitHub-themed dark mode design
- 📊 Comprehensive statistics tracking
- 🎨 Top languages with color-coded breakdown
- 🎲 Unique isometric 3D contribution visualization
- 🔥 Contribution streak tracking (current & longest)
- ⏰ Coding habits analysis (best hours, most active days)
- ⭐ Notable contributions showcase (top merged PRs)
- ⚡ Fast edge caching (1-hour TTL)
- 🔒 Secure with proper CORS headers
- 🧪 Comprehensive test suite included

## Security

**IMPORTANT**: This worker is designed to be self-hosted and single-user. It uses YOUR GitHub token to fetch stats for YOUR username only.

The username is hardcoded in `wrangler.toml` to prevent:
- ❌ Anyone using your GitHub API token quota
- ❌ Unauthorized access to private repository data
- ❌ Token abuse if someone discovers your worker URL

**This makes it perfect for:**
- ✅ Personal GitHub profile pages
- ✅ Self-hosted deployments
- ✅ Sharing the code for others to deploy their own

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

3. **Configure your GitHub username** in `wrangler.toml`:
```toml
[vars]
USERNAME = "your-github-username"  # Change this!
```

4. Install dependencies:
```bash
cd worker
npm install
```

5. Set your GitHub token as a secret:
```bash
wrangler secret put GITHUB_TOKEN
# Paste your GitHub Personal Access Token when prompted
```

6. (Optional) Create a KV namespace for caching:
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

Add these to your GitHub profile README.md (no username parameter needed):

```markdown
## GitHub Stats

![GitHub Stats](https://github-stats-worker.<your-subdomain>.workers.dev/stats)

## 3D Contribution Graph

![Isometric Contributions](https://github-stats-worker.<your-subdomain>.workers.dev/isometric)

## Contribution Streak 🔥

![Streak](https://github-stats-worker.<your-subdomain>.workers.dev/streak)

## Coding Habits ⏰

![Habits](https://github-stats-worker.<your-subdomain>.workers.dev/habits)

## Notable Contributions ⭐

![Notable](https://github-stats-worker.<your-subdomain>.workers.dev/notable)
```

### API Endpoints

**Note**: All endpoints use the USERNAME configured in `wrangler.toml`. No query parameters needed.

#### `GET /stats`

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
https://your-worker.workers.dev/stats
```

#### `GET /isometric`

Generates an isometric 3D visualization of the contribution calendar:
- Shows last 365 days of contributions
- Height of blocks represents contribution intensity
- Color-coded like GitHub's contribution graph
- Includes legend

**Example:**
```
https://your-worker.workers.dev/isometric
```

#### `GET /streak`

Generates a contribution streak tracker showing:
- Current streak (consecutive days with contributions)
- Longest streak ever achieved
- Total active days in the last year
- Visual progress circles

**Example:**
```
https://your-worker.workers.dev/streak
```

#### `GET /habits`

Generates a coding habits analysis showing:
- Best 3 hours to code (most productive times)
- Most active day of the week
- 24-hour activity distribution chart
- Day-by-day breakdown

**Example:**
```
https://your-worker.workers.dev/habits
```

#### `GET /notable`

Generates a showcase of notable contributions:
- Top 5 merged pull requests by impact
- Lines added/removed for each PR
- Repository name and merge date
- Automatically scored and ranked by size

**Example:**
```
https://your-worker.workers.dev/notable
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

## Testing

Run the comprehensive test suite:

```bash
node test.js
```

This validates all components without making actual GitHub API calls:
- ✅ GitHub client instantiation
- ✅ All SVG generators (stats, isometric, streak, habits, notable)
- ✅ Language statistics calculation
- ✅ Streak calculation algorithm
- ✅ SVG structure integrity

## Architecture

```
worker/
├── src/
│   ├── index.js       # Main worker & routing
│   ├── github.js      # GitHub API client with enhanced stats
│   ├── stats.js       # Stats card SVG generator
│   ├── isometric.js   # Isometric graph renderer
│   └── enhanced.js    # Streak, habits, notable SVG generators
├── test.js            # Comprehensive test suite
├── package.json
└── wrangler.toml      # Cloudflare config
```

### Key Components

**github.js** - GitHub API Integration:
- `getUserStats()` - Basic stats (used by original stats endpoint)
- `getEnhancedStats()` - Full stats including habits data
- `getContributionCalendar()` - Contribution calendar for isometric view
- `calculateLanguageStats()` - Language usage breakdown
- `calculateStreaks()` - Contribution streak calculation
- `analyzeCodingHabits()` - Coding pattern analysis
- `findNotableContributions()` - Top PR identification

**SVG Generators**:
- `stats.js` - Main stats card with languages and metrics
- `isometric.js` - 3D isometric contribution graph
- `enhanced.js` - Streak tracker, coding habits, notable contributions

## Customization

### Changing Colors

Edit the color schemes in:
- `src/stats.js` - Stats card colors and styling
- `src/isometric.js` - Contribution graph colors (see `getContributionColor()`)
- `src/enhanced.js` - Streak, habits, and notable contribution colors

### Adjusting Cache Duration

Modify the TTL in `wrangler.toml` or in the code:
```javascript
await env.CACHE?.put(cacheKey, svg, { expirationTtl: 3600 }); // 1 hour in seconds
```

### Adding More Stats

1. Extend the GraphQL query in `src/github.js` (use `getEnhancedStats()` as a template)
2. Add rendering logic in the appropriate SVG generator
3. Create a new endpoint in `src/index.js`
4. Add caching for the new endpoint

### Customizing Metrics

Modify what data is displayed:
- Change top languages count: Edit `slice(0, 8)` in `calculateLanguageStats()`
- Adjust notable PRs shown: Change `maxResults` in `findNotableContributions()`
- Modify best hours count: Edit `slice(0, 3)` in `analyzeCodingHabits()`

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
