#!/usr/bin/env node

/**
 * Simple test script to validate the worker code structure
 * This doesn't test actual GitHub API calls, just code integrity
 */

import { GitHubClient } from './src/github.js';
import { generateStatsSVG } from './src/stats.js';
import { generateIsometricSVG } from './src/isometric.js';
import { generateStreakSVG, generateHabitsSVG, generateNotableContributionsSVG } from './src/enhanced.js';

console.log('🧪 Testing GitHub Stats Worker...\n');

// Test 1: GitHub Client instantiation
console.log('✓ Testing GitHubClient instantiation...');
try {
  const client = new GitHubClient('test-token');
  console.log('  ✓ GitHubClient created successfully');
} catch (error) {
  console.error('  ✗ GitHubClient failed:', error.message);
  process.exit(1);
}

// Test 2: Streak SVG generation
console.log('\n✓ Testing Streak SVG generation...');
try {
  const mockStreakData = {
    currentStreak: 15,
    longestStreak: 42,
    totalDays: 250,
  };
  const svg = generateStreakSVG(mockStreakData, 'testuser');
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG structure');
  }
  console.log('  ✓ Streak SVG generated successfully');
  console.log(`  ✓ SVG size: ${svg.length} characters`);
} catch (error) {
  console.error('  ✗ Streak SVG failed:', error.message);
  process.exit(1);
}

// Test 3: Habits SVG generation
console.log('\n✓ Testing Habits SVG generation...');
try {
  const mockHabits = {
    bestHours: [
      { hour: 14, label: '14:00 - 15:00', count: 150 },
      { hour: 10, label: '10:00 - 11:00', count: 120 },
      { hour: 16, label: '16:00 - 17:00', count: 100 },
    ],
    mostActiveDay: { day: 'Tuesday', count: 500 },
    dayDistribution: [
      { day: 'Tuesday', count: 500 },
      { day: 'Wednesday', count: 450 },
      { day: 'Monday', count: 400 },
      { day: 'Thursday', count: 350 },
      { day: 'Friday', count: 300 },
      { day: 'Saturday', count: 150 },
      { day: 'Sunday', count: 100 },
    ],
    hourDistribution: Array(24).fill(0).map((_, i) => i * 10),
  };
  const svg = generateHabitsSVG(mockHabits, 'testuser');
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG structure');
  }
  console.log('  ✓ Habits SVG generated successfully');
  console.log(`  ✓ SVG size: ${svg.length} characters`);
} catch (error) {
  console.error('  ✗ Habits SVG failed:', error.message);
  process.exit(1);
}

// Test 4: Notable Contributions SVG generation
console.log('\n✓ Testing Notable Contributions SVG generation...');
try {
  const mockContributions = [
    {
      title: 'Add amazing new feature',
      repo: 'user/awesome-repo',
      additions: 500,
      deletions: 50,
      totalChanges: 550,
      mergedAt: '2024-01-15T12:00:00Z',
      score: 600,
    },
    {
      title: 'Fix critical bug in production',
      repo: 'user/important-app',
      additions: 100,
      deletions: 200,
      totalChanges: 300,
      mergedAt: '2024-01-10T10:30:00Z',
      score: 300,
    },
  ];
  const svg = generateNotableContributionsSVG(mockContributions, 'testuser');
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG structure');
  }
  console.log('  ✓ Notable Contributions SVG generated successfully');
  console.log(`  ✓ SVG size: ${svg.length} characters`);
} catch (error) {
  console.error('  ✗ Notable Contributions SVG failed:', error.message);
  process.exit(1);
}

// Test 5: Stats SVG generation
console.log('\n✓ Testing Stats SVG generation...');
try {
  const mockUserData = {
    user: {
      name: 'Test User',
      login: 'testuser',
      contributionsCollection: {
        totalCommitContributions: 1234,
        totalIssueContributions: 56,
        totalPullRequestContributions: 78,
        totalPullRequestReviewContributions: 90,
      },
      repositories: {
        totalCount: 42,
        nodes: [
          {
            name: 'test-repo',
            stargazerCount: 100,
            forkCount: 10,
            primaryLanguage: { name: 'JavaScript', color: '#f1e05a' },
            languages: {
              edges: [
                { size: 10000, node: { name: 'JavaScript', color: '#f1e05a' } },
              ],
            },
          },
        ],
      },
      pullRequests: { totalCount: 78 },
      issues: { totalCount: 56 },
    },
  };
  const mockLanguages = [
    { name: 'JavaScript', size: 10000, color: '#f1e05a', percentage: '45.0' },
    { name: 'Python', size: 8000, color: '#3572A5', percentage: '36.0' },
    { name: 'TypeScript', size: 4000, color: '#2b7489', percentage: '19.0' },
  ];
  const svg = generateStatsSVG(mockUserData, mockLanguages);
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG structure');
  }
  console.log('  ✓ Stats SVG generated successfully');
  console.log(`  ✓ SVG size: ${svg.length} characters`);
} catch (error) {
  console.error('  ✗ Stats SVG failed:', error.message);
  process.exit(1);
}

// Test 6: Isometric SVG generation
console.log('\n✓ Testing Isometric SVG generation...');
try {
  const mockCalendar = {
    totalContributions: 1500,
    weeks: Array(52).fill(null).map(() => ({
      contributionDays: Array(7).fill(null).map((_, idx) => ({
        contributionCount: Math.floor(Math.random() * 20),
        date: new Date(Date.now() - idx * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        weekday: idx,
      })),
    })),
  };
  const svg = generateIsometricSVG(mockCalendar, 'testuser');
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('Invalid SVG structure');
  }
  console.log('  ✓ Isometric SVG generated successfully');
  console.log(`  ✓ SVG size: ${svg.length} characters`);
} catch (error) {
  console.error('  ✗ Isometric SVG failed:', error.message);
  process.exit(1);
}

// Test 7: Language stats calculation
console.log('\n✓ Testing language stats calculation...');
try {
  const client = new GitHubClient('test-token');
  const mockRepos = [
    {
      languages: {
        edges: [
          { size: 10000, node: { name: 'JavaScript', color: '#f1e05a' } },
          { size: 5000, node: { name: 'Python', color: '#3572A5' } },
        ],
      },
    },
    {
      languages: {
        edges: [
          { size: 3000, node: { name: 'JavaScript', color: '#f1e05a' } },
          { size: 2000, node: { name: 'TypeScript', color: '#2b7489' } },
        ],
      },
    },
  ];
  const languages = client.calculateLanguageStats(mockRepos);
  if (languages.length === 0) {
    throw new Error('No languages calculated');
  }
  console.log('  ✓ Language stats calculated successfully');
  console.log(`  ✓ Found ${languages.length} languages`);
  console.log('  ✓ Top language:', languages[0].name, `(${languages[0].percentage}%)`);
} catch (error) {
  console.error('  ✗ Language stats failed:', error.message);
  process.exit(1);
}

// Test 8: Streak calculation
console.log('\n✓ Testing streak calculation...');
try {
  const client = new GitHubClient('test-token');
  const mockCalendar = {
    weeks: [
      {
        contributionDays: [
          { date: '2024-01-01', contributionCount: 5 },
          { date: '2024-01-02', contributionCount: 3 },
          { date: '2024-01-03', contributionCount: 0 },
          { date: '2024-01-04', contributionCount: 2 },
          { date: '2024-01-05', contributionCount: 4 },
          { date: '2024-01-06', contributionCount: 1 },
          { date: '2024-01-07', contributionCount: 3 },
        ],
      },
    ],
  };
  const streaks = client.calculateStreaks(mockCalendar);
  if (typeof streaks.currentStreak !== 'number' || typeof streaks.longestStreak !== 'number') {
    throw new Error('Invalid streak data');
  }
  console.log('  ✓ Streak calculation successful');
  console.log(`  ✓ Current streak: ${streaks.currentStreak} days`);
  console.log(`  ✓ Longest streak: ${streaks.longestStreak} days`);
} catch (error) {
  console.error('  ✗ Streak calculation failed:', error.message);
  process.exit(1);
}

console.log('\n✅ All tests passed!\n');
console.log('The worker code is ready for deployment.');
console.log('\nNext steps:');
console.log('1. Add your GitHub token to .dev.vars (GITHUB_TOKEN=ghp_...)');
console.log('2. Test locally: npm run dev');
console.log('3. Deploy to Cloudflare: npm run deploy');
