/**
 * Isometric contribution graph renderer
 * Renders GitHub contribution calendar as a 3D isometric view
 */

/**
 * Convert 2D coordinates to isometric projection
 */
function toIsometric(x, y, z = 0) {
  const isoX = (x - y) * Math.cos(Math.PI / 6);
  const isoY = (x + y) * Math.sin(Math.PI / 6) - z;
  return { x: isoX, y: isoY };
}

/**
 * Get color based on contribution count
 */
function getContributionColor(count, max) {
  if (count === 0) return '#161b22';

  const intensity = Math.min(count / Math.max(max * 0.25, 1), 1);

  // Use GitHub's green palette
  if (intensity < 0.25) return '#0e4429';
  if (intensity < 0.5) return '#006d32';
  if (intensity < 0.75) return '#26a641';
  return '#39d353';
}

/**
 * Get darker shade for the side faces
 */
function getDarkerShade(color) {
  const hex = color.replace('#', '');
  const r = Math.max(0, parseInt(hex.substr(0, 2), 16) - 30);
  const g = Math.max(0, parseInt(hex.substr(2, 2), 16) - 30);
  const b = Math.max(0, parseInt(hex.substr(4, 2), 16) - 30);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

/**
 * Create an isometric cube (contribution block)
 */
function createIsometricCube(x, y, height, color, size = 10) {
  const iso = toIsometric(x * size, y * size, height * size);
  const topColor = color;
  const rightColor = getDarkerShade(color);
  const leftColor = getDarkerShade(getDarkerShade(color));

  const cubeHeight = Math.max(height * size, 2); // Minimum height for visibility

  // Top face (parallelogram)
  const top = toIsometric(x * size, y * size, cubeHeight);
  const topRight = toIsometric((x + 1) * size, y * size, cubeHeight);
  const topBottom = toIsometric((x + 1) * size, (y + 1) * size, cubeHeight);
  const topLeft = toIsometric(x * size, (y + 1) * size, cubeHeight);

  // Right face
  const rightTop = topRight;
  const rightBottom = toIsometric((x + 1) * size, y * size, 0);
  const rightBottomBack = toIsometric((x + 1) * size, (y + 1) * size, 0);
  const rightTopBack = topBottom;

  // Left face
  const leftTop = topLeft;
  const leftBottom = toIsometric(x * size, (y + 1) * size, 0);
  const leftBottomBack = toIsometric((x + 1) * size, (y + 1) * size, 0);
  const leftTopBack = topBottom;

  return `
    <!-- Top face -->
    <polygon points="${top.x},${top.y} ${topRight.x},${topRight.y} ${topBottom.x},${topBottom.y} ${topLeft.x},${topLeft.y}"
             fill="${topColor}" stroke="#1b1f23" stroke-width="0.5"/>
    <!-- Right face -->
    <polygon points="${rightTop.x},${rightTop.y} ${rightBottom.x},${rightBottom.y} ${rightBottomBack.x},${rightBottomBack.y} ${rightTopBack.x},${rightTopBack.y}"
             fill="${rightColor}" stroke="#1b1f23" stroke-width="0.5"/>
    <!-- Left face -->
    <polygon points="${leftTop.x},${leftTop.y} ${leftBottom.x},${leftBottom.y} ${leftBottomBack.x},${leftBottomBack.y} ${leftTopBack.x},${leftTopBack.y}"
             fill="${leftColor}" stroke="#1b1f23" stroke-width="0.5"/>
  `;
}

/**
 * Generate isometric contribution graph SVG
 */
export function generateIsometricSVG(calendar, username) {
  const weeks = calendar.weeks;
  const cellSize = 10;

  // Find max contribution count for color scaling
  const maxContributions = Math.max(
    ...weeks.flatMap(week =>
      week.contributionDays.map(day => day.contributionCount)
    )
  );

  // Calculate SVG dimensions
  const gridWidth = weeks.length;
  const gridHeight = 7; // Days in a week

  // Calculate isometric bounds
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

  for (let weekIdx = 0; weekIdx < gridWidth; weekIdx++) {
    for (let dayIdx = 0; dayIdx < gridHeight; dayIdx++) {
      const iso = toIsometric(weekIdx * cellSize, dayIdx * cellSize, maxContributions * cellSize);
      const isoBottom = toIsometric(weekIdx * cellSize, dayIdx * cellSize, 0);
      minX = Math.min(minX, iso.x, isoBottom.x);
      minY = Math.min(minY, iso.y, isoBottom.y);
      maxX = Math.max(maxX, iso.x, isoBottom.x);
      maxY = Math.max(maxY, iso.y, isoBottom.y);
    }
  }

  const padding = 60;
  const width = maxX - minX + padding * 2;
  const height = maxY - minY + padding * 2;
  const offsetX = -minX + padding;
  const offsetY = -minY + padding;

  // Generate cubes for each contribution day
  let cubes = '';

  // Render from back to front for proper occlusion
  for (let weekIdx = gridWidth - 1; weekIdx >= 0; weekIdx--) {
    const week = weeks[weekIdx];
    if (!week || !week.contributionDays) continue;

    for (let dayIdx = gridHeight - 1; dayIdx >= 0; dayIdx--) {
      const day = week.contributionDays[dayIdx];
      if (!day) continue;

      const count = day.contributionCount;
      const height = count === 0 ? 0.2 : Math.max(count / maxContributions * 5, 0.5);
      const color = getContributionColor(count, maxContributions);

      cubes += createIsometricCube(weekIdx, dayIdx, height, color, cellSize);
    }
  }

  // Create legend
  const legendY = height - 30;
  const legendColors = [
    { label: 'Less', color: '#161b22' },
    { label: '', color: '#0e4429' },
    { label: '', color: '#006d32' },
    { label: '', color: '#26a641' },
    { label: 'More', color: '#39d353' },
  ];

  let legend = '';
  legendColors.forEach((item, idx) => {
    const x = width - 200 + idx * 25;
    legend += `
      <rect x="${x}" y="${legendY}" width="20" height="20" fill="${item.color}" stroke="#1b1f23" stroke-width="1"/>
      ${item.label ? `<text x="${x + 10}" y="${legendY + 35}" fill="#c9d1d9" font-size="11" text-anchor="middle" font-family="'Segoe UI', Ubuntu, sans-serif">${item.label}</text>` : ''}
    `;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height + 20}" xmlns="http://www.w3.org/2000/svg">
  <style>
    .title { font: 600 18px 'Segoe UI', Ubuntu, sans-serif; fill: #c9d1d9; }
    .subtitle { font: 400 12px 'Segoe UI', Ubuntu, sans-serif; fill: #8b949e; }
  </style>

  <rect width="${width}" height="${height + 20}" fill="#0d1117"/>

  <!-- Title -->
  <text x="${width / 2}" y="25" text-anchor="middle" class="title">
    ${username}'s Contribution Graph
  </text>
  <text x="${width / 2}" y="42" text-anchor="middle" class="subtitle">
    ${calendar.totalContributions} contributions in the last year
  </text>

  <!-- Isometric grid -->
  <g transform="translate(${offsetX}, ${offsetY})">
    ${cubes}
  </g>

  <!-- Legend -->
  ${legend}
</svg>`;
}
