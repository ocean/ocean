/**
 * Enhanced visualizations for streaks, habits, and notable contributions
 */

/**
 * Generate streak tracking SVG
 */
export function generateStreakSVG(streakData, username) {
  const { currentStreak, longestStreak, totalDays } = streakData;
  const width = 495;
  const height = 250;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      .title { font: 600 18px 'Segoe UI', Ubuntu, sans-serif; fill: #c9d1d9; }
      .streak-number { font: 700 48px 'Segoe UI', Ubuntu, sans-serif; fill: #3fb950; }
      .streak-label { font: 400 14px 'Segoe UI', Ubuntu, sans-serif; fill: #8b949e; }
      .fire-emoji { font-size: 36px; }
    </style>
    <linearGradient id="fireGradient" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#ff6b35;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f7931e;stop-opacity:1" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>

  <!-- Title -->
  <text x="${width / 2}" y="35" text-anchor="middle" class="title">
    🔥 ${username}'s Contribution Streak
  </text>

  <!-- Current Streak -->
  <g transform="translate(80, 80)">
    <circle cx="80" cy="50" r="60" fill="none" stroke="#3fb950" stroke-width="4" opacity="0.2"/>
    <circle cx="80" cy="50" r="60" fill="none" stroke="#3fb950" stroke-width="4"
            stroke-dasharray="${(currentStreak / Math.max(longestStreak, currentStreak, 1)) * 377} 377"
            transform="rotate(-90 80 50)"
            opacity="0.8"/>
    <text x="80" y="60" text-anchor="middle" class="streak-number">${currentStreak}</text>
    <text x="80" y="85" text-anchor="middle" class="streak-label">Current Streak</text>
    <text x="80" y="105" text-anchor="middle" class="streak-label" fill="#3fb950">
      ${currentStreak === 0 ? 'Start today!' : currentStreak === 1 ? 'day' : 'days'}
    </text>
  </g>

  <!-- Longest Streak -->
  <g transform="translate(255, 80)">
    <circle cx="80" cy="50" r="60" fill="none" stroke="#f778ba" stroke-width="4" opacity="0.2"/>
    <circle cx="80" cy="50" r="60" fill="none" stroke="#f778ba" stroke-width="4"
            stroke-dasharray="377 377"
            transform="rotate(-90 80 50)"
            opacity="0.8"/>
    <text x="80" y="60" text-anchor="middle" class="streak-number" fill="#f778ba">${longestStreak}</text>
    <text x="80" y="85" text-anchor="middle" class="streak-label">Longest Streak</text>
    <text x="80" y="105" text-anchor="middle" class="streak-label" fill="#f778ba">
      ${longestStreak === 1 ? 'day' : 'days'}
    </text>
  </g>

  <!-- Total Active Days -->
  <g transform="translate(${width / 2 - 60}, 195)">
    <text x="0" y="0" class="streak-label">
      📅 Total active days:
    </text>
    <text x="140" y="0" class="streak-label" fill="#58a6ff" font-weight="600">
      ${totalDays}
    </text>
  </g>

  <!-- Footer -->
  <text x="${width / 2}" y="${height - 15}" font-size="10" fill="#8b949e" text-anchor="middle">
    Keep the streak alive! 🔥
  </text>
</svg>`;
}

/**
 * Generate coding habits visualization
 */
export function generateHabitsSVG(habits, username) {
  const width = 800;
  const height = 400;

  // Create hour distribution chart
  const maxHourCount = Math.max(...habits.hourDistribution);
  const barWidth = 25;
  const barMaxHeight = 120;
  const chartStartX = 50;
  const chartStartY = 280;

  let hourBars = '';
  habits.hourDistribution.forEach((count, hour) => {
    const barHeight = (count / maxHourCount) * barMaxHeight;
    const x = chartStartX + hour * barWidth;
    const y = chartStartY - barHeight;
    const isTopHour = habits.bestHours.some(h => h.hour === hour);

    hourBars += `
      <rect x="${x}" y="${y}" width="${barWidth - 2}" height="${barHeight}"
            fill="${isTopHour ? '#3fb950' : '#30363d'}"
            stroke="${isTopHour ? '#3fb950' : '#21262d'}"
            stroke-width="1" rx="2"/>
    `;

    // Add hour labels every 3 hours
    if (hour % 3 === 0) {
      hourBars += `
        <text x="${x + barWidth / 2}" y="${chartStartY + 20}"
              font-size="10" fill="#8b949e" text-anchor="middle">
          ${hour.toString().padStart(2, '0')}h
        </text>
      `;
    }
  });

  // Create day distribution
  const dayStartY = 120;
  let dayBars = '';
  habits.dayDistribution.forEach((dayData, idx) => {
    const maxDayCount = habits.dayDistribution[0].count;
    const barLength = (dayData.count / maxDayCount) * 350;
    const y = dayStartY + idx * 30;

    dayBars += `
      <rect x="420" y="${y}" width="${barLength}" height="20"
            fill="#58a6ff" opacity="0.6" rx="3"/>
      <text x="410" y="${y + 15}" font-size="12" fill="#c9d1d9" text-anchor="end">
        ${dayData.day.substring(0, 3)}
      </text>
      <text x="${425 + barLength}" y="${y + 15}" font-size="11" fill="#8b949e">
        ${dayData.count}
      </text>
    `;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      .title { font: 600 18px 'Segoe UI', Ubuntu, sans-serif; fill: #c9d1d9; }
      .section-title { font: 600 14px 'Segoe UI', Ubuntu, sans-serif; fill: #58a6ff; }
      .label { font: 400 12px 'Segoe UI', Ubuntu, sans-serif; fill: #8b949e; }
      .value { font: 600 14px 'Segoe UI', Ubuntu, sans-serif; fill: #c9d1d9; }
    </style>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>

  <!-- Title -->
  <text x="${width / 2}" y="35" text-anchor="middle" class="title">
    ⏰ ${username}'s Coding Habits
  </text>

  <!-- Best Coding Hours -->
  <text x="50" y="70" class="section-title">Best Hours to Code</text>
  ${habits.bestHours.map((h, idx) => `
    <g transform="translate(50, ${90 + idx * 25})">
      <circle cx="8" cy="8" r="6" fill="#3fb950" opacity="0.3"/>
      <text x="8" y="12" font-size="10" fill="#3fb950" text-anchor="middle" font-weight="600">
        ${idx + 1}
      </text>
      <text x="25" y="12" class="value">
        ${h.label}
      </text>
      <text x="170" y="12" class="label">
        ${h.count} commits
      </text>
    </g>
  `).join('')}

  <!-- Most Active Day -->
  <text x="50" y="195" class="section-title">Most Active Day</text>
  <g transform="translate(50, 210)">
    <text x="0" y="12" class="value" fill="#f778ba">
      ${habits.mostActiveDay.day}
    </text>
    <text x="100" y="12" class="label">
      ${habits.mostActiveDay.count} commits
    </text>
  </g>

  <!-- Hour Distribution Chart -->
  <text x="50" y="255" class="section-title">Activity by Hour (UTC)</text>
  <g>
    ${hourBars}
  </g>

  <!-- Day Distribution -->
  <text x="420" y="95" class="section-title">Activity by Day</text>
  <g>
    ${dayBars}
  </g>

  <!-- Footer -->
  <text x="${width / 2}" y="${height - 15}" font-size="10" fill="#8b949e" text-anchor="middle">
    Understanding your coding patterns 📊
  </text>
</svg>`;
}

/**
 * Generate notable contributions card
 */
export function generateNotableContributionsSVG(contributions, username) {
  const width = 495;
  const height = Math.max(250, 120 + contributions.length * 70);

  let contributionItems = '';
  contributions.forEach((pr, idx) => {
    const y = 90 + idx * 70;
    const shortTitle = pr.title.length > 45 ? pr.title.substring(0, 42) + '...' : pr.title;

    contributionItems += `
      <g transform="translate(20, ${y})">
        <!-- PR Badge -->
        <circle cx="8" cy="10" r="8" fill="#a371f7" opacity="0.2"/>
        <text x="8" y="14" font-size="10" fill="#a371f7" text-anchor="middle" font-weight="600">⇄</text>

        <!-- Title -->
        <text x="25" y="10" font-size="12" fill="#c9d1d9" font-weight="500">
          ${shortTitle}
        </text>

        <!-- Repo -->
        <text x="25" y="26" font-size="10" fill="#8b949e">
          ${pr.repo}
        </text>

        <!-- Stats -->
        <g transform="translate(25, 40)">
          <text x="0" y="0" font-size="11" fill="#3fb950">
            +${pr.additions.toLocaleString()}
          </text>
          <text x="80" y="0" font-size="11" fill="#f85149">
            -${pr.deletions.toLocaleString()}
          </text>
          <text x="160" y="0" font-size="10" fill="#8b949e">
            ${new Date(pr.mergedAt).toLocaleDateString()}
          </text>
        </g>

        <!-- Divider -->
        <line x1="0" y1="55" x2="455" y2="55" stroke="#21262d" stroke-width="1"/>
      </g>
    `;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <style>
      .title { font: 600 18px 'Segoe UI', Ubuntu, sans-serif; fill: #c9d1d9; }
    </style>
  </defs>

  <!-- Background -->
  <rect width="${width}" height="${height}" rx="6" fill="#0d1117" stroke="#30363d" stroke-width="1"/>

  <!-- Header -->
  <text x="${width / 2}" y="35" text-anchor="middle" class="title">
    ⭐ Notable Contributions
  </text>

  <text x="${width / 2}" y="55" font-size="12" fill="#8b949e" text-anchor="middle">
    Top ${contributions.length} merged pull requests by impact
  </text>

  <!-- Contributions -->
  ${contributionItems}

  <!-- Footer -->
  <text x="${width / 2}" y="${height - 15}" font-size="10" fill="#8b949e" text-anchor="middle">
    Making an impact, one PR at a time 🚀
  </text>
</svg>`;
}
