/**
 * GitHub Stats Worker
 * Cloudflare Worker that generates custom GitHub stats SVGs
 */

import { GitHubClient } from './github.js';
import { generateStatsSVG } from './stats.js';
import { generateIsometricSVG } from './isometric.js';

/**
 * Main request handler
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // CORS headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // Route handlers
      if (pathname === '/stats') {
        return await handleStats(url, env, corsHeaders);
      } else if (pathname === '/isometric') {
        return await handleIsometric(url, env, corsHeaders);
      } else if (pathname === '/') {
        return handleRoot(corsHeaders);
      } else {
        return new Response('Not Found', { status: 404, headers: corsHeaders });
      }
    } catch (error) {
      console.error('Error:', error);
      return new Response(
        generateErrorSVG(error.message),
        {
          status: 500,
          headers: {
            ...corsHeaders,
            'Content-Type': 'image/svg+xml',
            'Cache-Control': 'no-cache',
          },
        }
      );
    }
  },
};

/**
 * Handle /stats endpoint
 */
async function handleStats(url, env, corsHeaders) {
  const username = url.searchParams.get('username');

  if (!username) {
    return new Response(
      generateErrorSVG('Missing username parameter'),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'image/svg+xml',
        },
      }
    );
  }

  // Check cache first
  const cacheKey = `stats:${username}`;
  const cached = await env.CACHE?.get(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=3600',
        'X-Cache': 'HIT',
      },
    });
  }

  // Fetch data
  const github = new GitHubClient(env.GITHUB_TOKEN);
  const userData = await github.getUserStats(username);
  const languages = github.calculateLanguageStats(userData.user.repositories.nodes);

  // Generate SVG
  const svg = generateStatsSVG(userData, languages);

  // Cache the result
  await env.CACHE?.put(cacheKey, svg, { expirationTtl: 3600 });

  return new Response(svg, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
      'X-Cache': 'MISS',
    },
  });
}

/**
 * Handle /isometric endpoint
 */
async function handleIsometric(url, env, corsHeaders) {
  const username = url.searchParams.get('username');

  if (!username) {
    return new Response(
      generateErrorSVG('Missing username parameter'),
      {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'image/svg+xml',
        },
      }
    );
  }

  // Check cache first
  const cacheKey = `isometric:${username}`;
  const cached = await env.CACHE?.get(cacheKey);
  if (cached) {
    return new Response(cached, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=3600',
        'X-Cache': 'HIT',
      },
    });
  }

  // Fetch data
  const github = new GitHubClient(env.GITHUB_TOKEN);
  const calendar = await github.getContributionCalendar(username);

  // Generate SVG
  const svg = generateIsometricSVG(calendar, username);

  // Cache the result
  await env.CACHE?.put(cacheKey, svg, { expirationTtl: 3600 });

  return new Response(svg, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
      'X-Cache': 'MISS',
    },
  });
}

/**
 * Handle root endpoint
 */
function handleRoot(corsHeaders) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>GitHub Stats Worker</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      background: #0d1117;
      color: #c9d1d9;
    }
    h1 { color: #58a6ff; }
    code {
      background: #161b22;
      padding: 2px 6px;
      border-radius: 3px;
      color: #ff7b72;
    }
    pre {
      background: #161b22;
      padding: 16px;
      border-radius: 6px;
      overflow-x: auto;
      border: 1px solid #30363d;
    }
    .endpoint { margin: 20px 0; }
    .endpoint h3 { color: #3fb950; }
  </style>
</head>
<body>
  <h1>GitHub Stats Worker</h1>
  <p>Custom GitHub statistics SVG generator</p>

  <div class="endpoint">
    <h3>GET /stats?username={username}</h3>
    <p>Generate comprehensive GitHub stats card</p>
    <pre>&lt;img src="https://your-worker.workers.dev/stats?username=yourusername" /&gt;</pre>
  </div>

  <div class="endpoint">
    <h3>GET /isometric?username={username}</h3>
    <p>Generate isometric 3D contribution graph</p>
    <pre>&lt;img src="https://your-worker.workers.dev/isometric?username=yourusername" /&gt;</pre>
  </div>

  <h2>Features</h2>
  <ul>
    <li>✨ Beautiful SVG visualizations</li>
    <li>🎨 GitHub-themed dark mode design</li>
    <li>📊 Comprehensive stats: commits, PRs, issues, reviews</li>
    <li>🎯 Language usage breakdown</li>
    <li>🎲 Isometric 3D contribution graph</li>
    <li>⚡ Fast edge caching (1 hour TTL)</li>
  </ul>

  <h2>Usage</h2>
  <p>Add to your GitHub profile README:</p>
  <pre>![GitHub Stats](https://your-worker.workers.dev/stats?username=yourusername)

![Contribution Graph](https://your-worker.workers.dev/isometric?username=yourusername)</pre>
</body>
</html>
  `;

  return new Response(html, {
    headers: {
      ...corsHeaders,
      'Content-Type': 'text/html',
    },
  });
}

/**
 * Generate error SVG
 */
function generateErrorSVG(message) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="495" height="200" xmlns="http://www.w3.org/2000/svg">
  <rect width="495" height="200" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
  <text x="247.5" y="90" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="16" fill="#f85149" text-anchor="middle">
    Error
  </text>
  <text x="247.5" y="115" font-family="'Segoe UI', Ubuntu, sans-serif" font-size="12" fill="#8b949e" text-anchor="middle">
    ${message}
  </text>
</svg>`;
}
