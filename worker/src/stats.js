/**
 * GitHub stats card renderer
 * Generates a comprehensive stats visualization
 */

/**
 * Create a language bar
 */
function createLanguageBar(languages) {
  const barHeight = 8;
  let segments = '';
  let offset = 0;

  languages.forEach(lang => {
    const width = parseFloat(lang.percentage);
    segments += `
      <rect x="${offset}%" width="${width}%" height="${barHeight}" fill="${lang.color || '#858585'}"/>
    `;
    offset += width;
  });

  return `
    <svg width="100%" height="${barHeight}" class="lang-bar">
      ${segments}
    </svg>
  `;
}

/**
 * Create a stat item
 */
function createStatItem(icon, label, value) {
  return `
    <div class="stat-item">
      <div class="stat-icon">${icon}</div>
      <div class="stat-content">
        <div class="stat-label">${label}</div>
        <div class="stat-value">${value}</div>
      </div>
    </div>
  `;
}

/**
 * Generate stats card SVG
 */
export function generateStatsSVG(userData, languages) {
  const user = userData.user;
  const contributions = user.contributionsCollection;
  const repos = user.repositories;

  // Calculate total stars
  const totalStars = repos.nodes.reduce((sum, repo) => sum + repo.stargazerCount, 0);

  const width = 495;
  const height = 600;

  // Create language list
  let languageList = '';
  languages.slice(0, 8).forEach(lang => {
    languageList += `
      <div class="lang-item">
        <div class="lang-dot" style="background-color: ${lang.color || '#858585'}"></div>
        <span class="lang-name">${lang.name}</span>
        <span class="lang-percent">${lang.percentage}%</span>
      </div>
    `;
  });

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      .card {
        font-family: 'Segoe UI', Ubuntu, 'Helvetica Neue', sans-serif;
        fill: #c9d1d9;
      }
      .header {
        font-size: 20px;
        font-weight: 600;
        fill: #c9d1d9;
      }
      .section-title {
        font-size: 14px;
        font-weight: 600;
        fill: #58a6ff;
      }
      .stat-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      .stat-item {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .stat-label {
        font-size: 12px;
        fill: #8b949e;
      }
      .stat-value {
        font-size: 16px;
        font-weight: 600;
        fill: #c9d1d9;
      }
      .lang-item {
        display: flex;
        align-items: center;
        gap: 6px;
        margin: 4px 0;
      }
      .lang-dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
      }
      .lang-name {
        font-size: 12px;
        fill: #c9d1d9;
        flex: 1;
      }
      .lang-percent {
        font-size: 12px;
        fill: #8b949e;
      }
    </style>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>

  <!-- Header -->
  <text x="20" y="35" class="header">
    ${user.name || user.login}'s GitHub Stats
  </text>

  <!-- Stats Grid -->
  <g transform="translate(20, 70)">
    <!-- Commits -->
    <g>
      <circle cx="8" cy="8" r="7" fill="#3fb950" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#3fb950" text-anchor="middle" font-weight="600">✓</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Total Commits</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${contributions.totalCommitContributions.toLocaleString()}</text>
    </g>

    <!-- Pull Requests -->
    <g transform="translate(240, 0)">
      <circle cx="8" cy="8" r="7" fill="#a371f7" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#a371f7" text-anchor="middle" font-weight="600">⇄</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Pull Requests</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${user.pullRequests.totalCount.toLocaleString()}</text>
    </g>

    <!-- Issues -->
    <g transform="translate(0, 70)">
      <circle cx="8" cy="8" r="7" fill="#58a6ff" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#58a6ff" text-anchor="middle" font-weight="600">◉</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Issues</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${user.issues.totalCount.toLocaleString()}</text>
    </g>

    <!-- Code Reviews -->
    <g transform="translate(240, 70)">
      <circle cx="8" cy="8" r="7" fill="#f778ba" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#f778ba" text-anchor="middle" font-weight="600">👁</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Code Reviews</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${contributions.totalPullRequestReviewContributions.toLocaleString()}</text>
    </g>

    <!-- Repositories -->
    <g transform="translate(0, 140)">
      <circle cx="8" cy="8" r="7" fill="#ffa657" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#ffa657" text-anchor="middle" font-weight="600">📦</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Repositories</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${repos.totalCount.toLocaleString()}</text>
    </g>

    <!-- Stars -->
    <g transform="translate(240, 140)">
      <circle cx="8" cy="8" r="7" fill="#f1e05a" opacity="0.2"/>
      <text x="8" y="13" font-size="12" fill="#f1e05a" text-anchor="middle" font-weight="600">⭐</text>
      <text x="25" y="8" font-size="11" fill="#8b949e">Total Stars</text>
      <text x="25" y="24" font-size="18" fill="#c9d1d9" font-weight="600">${totalStars.toLocaleString()}</text>
    </g>
  </g>

  <!-- Divider -->
  <line x1="20" y1="290" x2="475" y2="290" stroke="#30363d" stroke-width="1"/>

  <!-- Languages Section -->
  <text x="20" y="320" class="section-title">Most Used Languages</text>

  <!-- Language Bar -->
  <g transform="translate(20, 335)">
    <rect width="455" height="8" rx="4" fill="#161b22"/>
    ${languages.map((lang, idx) => {
      const offset = languages.slice(0, idx).reduce((sum, l) => sum + parseFloat(l.percentage), 0);
      return `<rect x="${offset * 455 / 100}" width="${parseFloat(lang.percentage) * 455 / 100}" height="8" rx="4" fill="${lang.color || '#858585'}"/>`;
    }).join('')}
  </g>

  <!-- Language List -->
  ${languages.slice(0, 8).map((lang, idx) => {
    const row = Math.floor(idx / 2);
    const col = idx % 2;
    const x = 20 + col * 240;
    const y = 365 + row * 30;

    return `
      <g transform="translate(${x}, ${y})">
        <circle cx="6" cy="6" r="5" fill="${lang.color || '#858585'}"/>
        <text x="18" y="10" font-size="12" fill="#c9d1d9">${lang.name}</text>
        <text x="220" y="10" font-size="12" fill="#8b949e" text-anchor="end">${lang.percentage}%</text>
      </g>
    `;
  }).join('')}

  <!-- Footer -->
  <text x="${width / 2}" y="${height - 15}" font-size="10" fill="#8b949e" text-anchor="middle">
    Generated with ❤️ by custom GitHub stats worker
  </text>
</svg>`;

  return svg;
}
