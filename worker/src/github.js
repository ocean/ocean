/**
 * GitHub API client for fetching user statistics
 */

export class GitHubClient {
  constructor(token) {
    this.token = token;
    this.baseUrl = 'https://api.github.com';
    this.graphqlUrl = 'https://api.github.com/graphql';
  }

  async fetch(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Accept': 'application/vnd.github.v3+json',
        'User-Agent': 'GitHub-Stats-Worker',
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async graphql(query, variables = {}) {
    const response = await fetch(this.graphqlUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'GitHub-Stats-Worker',
      },
      body: JSON.stringify({ query, variables }),
    });

    const data = await response.json();

    if (data.errors) {
      throw new Error(`GraphQL error: ${JSON.stringify(data.errors)}`);
    }

    return data.data;
  }

  /**
   * Get user profile information
   */
  async getUserProfile(username) {
    return this.fetch(`${this.baseUrl}/users/${username}`);
  }

  /**
   * Get user's repositories
   */
  async getUserRepos(username, page = 1, perPage = 100) {
    return this.fetch(
      `${this.baseUrl}/users/${username}/repos?sort=updated&per_page=${perPage}&page=${page}`
    );
  }

  /**
   * Get contribution calendar data for isometric view
   */
  async getContributionCalendar(username) {
    const query = `
      query($username: String!) {
        user(login: $username) {
          contributionsCollection {
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  contributionCount
                  date
                  weekday
                }
              }
            }
          }
        }
      }
    `;

    const data = await this.graphql(query, { username });
    return data.user.contributionsCollection.contributionCalendar;
  }

  /**
   * Get comprehensive user statistics
   */
  async getUserStats(username) {
    const query = `
      query($username: String!) {
        user(login: $username) {
          login
          name
          contributionsCollection {
            totalCommitContributions
            totalIssueContributions
            totalPullRequestContributions
            totalPullRequestReviewContributions
            restrictedContributionsCount
          }
          repositories(first: 100, ownerAffiliations: OWNER, orderBy: {field: UPDATED_AT, direction: DESC}) {
            totalCount
            nodes {
              name
              stargazerCount
              forkCount
              primaryLanguage {
                name
                color
              }
              languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
                edges {
                  size
                  node {
                    name
                    color
                  }
                }
              }
            }
          }
          pullRequests(first: 100, states: [OPEN, MERGED, CLOSED]) {
            totalCount
          }
          issues(first: 100, states: [OPEN, CLOSED]) {
            totalCount
          }
        }
      }
    `;

    return this.graphql(query, { username });
  }

  /**
   * Get comprehensive data including habits and streaks
   */
  async getEnhancedStats(username) {
    const query = `
      query($username: String!) {
        user(login: $username) {
          login
          name
          contributionsCollection {
            totalCommitContributions
            totalIssueContributions
            totalPullRequestContributions
            totalPullRequestReviewContributions
            restrictedContributionsCount
            contributionCalendar {
              totalContributions
              weeks {
                contributionDays {
                  contributionCount
                  date
                  weekday
                }
              }
            }
            commitContributionsByRepository(maxRepositories: 100) {
              repository {
                name
                owner {
                  login
                }
              }
              contributions(first: 100) {
                totalCount
                nodes {
                  occurredAt
                  commitCount
                }
              }
            }
          }
          repositories(first: 100, ownerAffiliations: OWNER, orderBy: {field: UPDATED_AT, direction: DESC}) {
            totalCount
            nodes {
              name
              stargazerCount
              forkCount
              primaryLanguage {
                name
                color
              }
              languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
                edges {
                  size
                  node {
                    name
                    color
                  }
                }
              }
            }
          }
          pullRequests(first: 100, states: [OPEN, MERGED, CLOSED], orderBy: {field: CREATED_AT, direction: DESC}) {
            totalCount
            nodes {
              title
              createdAt
              mergedAt
              additions
              deletions
              repository {
                name
                owner {
                  login
                }
              }
            }
          }
          issues(first: 100, states: [OPEN, CLOSED]) {
            totalCount
          }
        }
      }
    `;

    return this.graphql(query, { username });
  }

  /**
   * Calculate language statistics from repositories
   */
  calculateLanguageStats(repos) {
    const languageMap = new Map();
    let totalSize = 0;

    repos.forEach(repo => {
      if (repo.languages && repo.languages.edges) {
        repo.languages.edges.forEach(({ size, node }) => {
          const current = languageMap.get(node.name) || { size: 0, color: node.color };
          languageMap.set(node.name, {
            size: current.size + size,
            color: node.color,
          });
          totalSize += size;
        });
      }
    });

    // Convert to array and sort by size
    const languages = Array.from(languageMap.entries())
      .map(([name, data]) => ({
        name,
        size: data.size,
        color: data.color,
        percentage: ((data.size / totalSize) * 100).toFixed(1),
      }))
      .sort((a, b) => b.size - a.size)
      .slice(0, 8); // Top 8 languages

    return languages;
  }

  /**
   * Calculate streak statistics from contribution calendar
   */
  calculateStreaks(calendar) {
    const days = calendar.weeks.flatMap(week => week.contributionDays);

    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    // Calculate from most recent day backwards for current streak
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = days.length - 1; i >= 0; i--) {
      const day = days[i];
      const dayDate = new Date(day.date);
      dayDate.setHours(0, 0, 0, 0);

      if (day.contributionCount > 0) {
        if (currentStreak === 0 || dayDate <= today) {
          currentStreak++;
        }
        tempStreak++;
        longestStreak = Math.max(longestStreak, tempStreak);
      } else {
        if (currentStreak === 0) {
          // Haven't found any contributions yet
          continue;
        }
        tempStreak = 0;
      }
    }

    return {
      currentStreak,
      longestStreak,
      totalDays: days.filter(d => d.contributionCount > 0).length,
    };
  }

  /**
   * Analyze coding habits (best time to code, most active days)
   */
  analyzeCodingHabits(commitsByRepo) {
    const hourCounts = new Array(24).fill(0);
    const dayCounts = new Array(7).fill(0);
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    commitsByRepo.forEach(repo => {
      if (repo.contributions && repo.contributions.nodes) {
        repo.contributions.nodes.forEach(contribution => {
          const date = new Date(contribution.occurredAt);
          const hour = date.getUTCHours();
          const day = date.getUTCDay();

          hourCounts[hour] += contribution.commitCount;
          dayCounts[day] += contribution.commitCount;
        });
      }
    });

    // Find best hours (top 3)
    const hourStats = hourCounts
      .map((count, hour) => ({ hour, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    // Find most active day
    const dayStats = dayCounts
      .map((count, day) => ({ day: dayNames[day], count }))
      .sort((a, b) => b.count - a.count);

    return {
      bestHours: hourStats.map(h => ({
        hour: h.hour,
        label: `${h.hour.toString().padStart(2, '0')}:00 - ${(h.hour + 1).toString().padStart(2, '0')}:00`,
        count: h.count,
      })),
      mostActiveDay: dayStats[0],
      dayDistribution: dayStats,
      hourDistribution: hourCounts,
    };
  }

  /**
   * Find notable contributions (large PRs, high-impact commits)
   */
  findNotableContributions(pullRequests, maxResults = 5) {
    // Filter and score PRs based on size and merge status
    const scoredPRs = pullRequests
      .filter(pr => pr.mergedAt) // Only merged PRs
      .map(pr => {
        const totalChanges = pr.additions + pr.deletions;
        const score = totalChanges + (pr.additions > pr.deletions ? 100 : 0);

        return {
          title: pr.title,
          repo: `${pr.repository.owner.login}/${pr.repository.name}`,
          additions: pr.additions,
          deletions: pr.deletions,
          totalChanges,
          mergedAt: pr.mergedAt,
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, maxResults);

    return scoredPRs;
  }
}
