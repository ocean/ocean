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
}
