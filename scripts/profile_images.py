#!/usr/bin/env python3
"""Generate the profile README images from the GitHub GraphQL API.

Uses only the Python standard library. Reads a token from GITHUB_TOKEN and
writes SVG files into the output directory:

    stats.svg, stats-dark.svg          Headline numbers.
    top-langs.svg, top-langs-dark.svg  Language breakdown of owned repos.
    streak.svg, streak-dark.svg        All-time contribution streaks.
    contrib-3d.svg, contrib-3d-dark.svg  Isometric contribution calendar.
    header.svg, footer.svg             Banner and footer wave.

Contribution dates come from GitHub's calendar, which is in UTC.
"""

import argparse
import datetime
import json
import math
import os
import pathlib
import sys
import urllib.error
import urllib.request
from xml.sax.saxutils import escape

API_URL = "https://api.github.com/graphql"
FONT = "'Segoe UI', Ubuntu, 'Helvetica Neue', sans-serif"
LANGUAGE_COUNT = 8

# Octicons (MIT licence, GitHub Inc.), 16px path data.
ICONS = {
    "star": '<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z"/>',
    "commit": '<path d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"/>',
    "pull-request": '<path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/>',
    "issue": '<path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"/><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"/>',
    "repo": '<path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"/>',
    "flame": '<path d="M9.533.753V.752c.217 2.385 1.463 3.626 2.653 4.81C13.37 6.74 14.498 7.863 14.498 10c0 3.5-3 6-6.5 6S1.5 13.512 1.5 10c0-1.298.536-2.56 1.425-3.286.376-.308.862 0 1.035.454C4.46 8.487 5.581 8.419 6 8c.282-.282.341-.811-.003-1.5C4.34 3.187 7.035.75 8.77.146c.39-.137.726.194.763.607ZM7.998 14.5c2.832 0 5-1.98 5-4.5 0-1.463-.68-2.19-1.879-3.383l-.036-.037c-1.013-1.008-2.3-2.29-2.834-4.434-.322.256-.63.579-.864.953-.432.696-.621 1.58-.046 2.73.473.947.67 2.284-.278 3.232-.61.61-1.545.84-2.403.633a2.79 2.79 0 0 1-1.436-.874A3.198 3.198 0 0 0 3 10c0 2.53 2.164 4.5 4.998 4.5Z"/>',
}

THEMES = {
    "light": {
        "suffix": "",
        "background": "#fffefe",
        "title": "#2f80ed",
        "text": "#434d58",
        "muted": "#6e7781",
        "icon": "#4c71f2",
        "accent": "#2f80ed",
        "flame": "#fb8c00",
        "divider": "#e4e2e2",
        # Calendar colours from no contributions up to the top quartile.
        "levels": ["#ebedf0", "#9be9a8", "#40c463", "#30a14e", "#216e39"],
    },
    "dark": {
        "suffix": "-dark",
        "background": "#1a1b27",
        "title": "#70a5fd",
        "text": "#38bdae",
        "muted": "#a9b1d6",
        "icon": "#bf91f3",
        "accent": "#bf91f3",
        "flame": "#ff9e64",
        "divider": "#2f3348",
        "levels": ["#2a2e42", "#2b4c7e", "#3d6fd1", "#7aa2f7", "#bb9af7"],
    },
}

LEVEL_INDEX = {
    "NONE": 0,
    "FIRST_QUARTILE": 1,
    "SECOND_QUARTILE": 2,
    "THIRD_QUARTILE": 3,
    "FOURTH_QUARTILE": 4,
}

# Banner and footer gradient, left to right.
GRADIENT = ["#0285ff", "#7aa2f7", "#bb9af7"]

PROFILE_QUERY = """
query($login: String!) {
  user(login: $login) {
    name
    login
    createdAt
    contributionsCollection {
      totalCommitContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount contributionLevel }
        }
      }
    }
    repositoriesContributedTo(
      first: 1
      contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]
    ) { totalCount }
    pullRequests(first: 1) { totalCount }
    issues { totalCount }
  }
}
"""

REPOSITORIES_QUERY = """
query($login: String!, $after: String) {
  user(login: $login) {
    repositories(first: 100, ownerAffiliations: OWNER, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        isFork
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name color } }
        }
      }
    }
  }
}
"""


def graphql(token, query, variables):
    """Run a GraphQL query and return its data, raising on any error."""
    body = json.dumps({"query": query, "variables": variables}).encode()
    request = urllib.request.Request(
        API_URL,
        data=body,
        headers={
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
            "User-Agent": "profile-images-script",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            payload = json.load(response)
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")
        raise RuntimeError(f"GitHub API returned {error.code}: {detail}") from error
    if payload.get("errors"):
        raise RuntimeError(f"GitHub API errors: {json.dumps(payload['errors'])}")
    return payload["data"]


def fetch_repositories(token, login):
    """Fetch every repository the user owns, following pagination."""
    repositories = []
    cursor = None
    while True:
        data = graphql(token, REPOSITORIES_QUERY, {"login": login, "after": cursor})
        page = data["user"]["repositories"]
        repositories.extend(page["nodes"])
        if not page["pageInfo"]["hasNextPage"]:
            return repositories
        cursor = page["pageInfo"]["endCursor"]


def fetch_daily_counts(token, login, created_at, today):
    """Fetch contribution counts for every day since the account was created."""
    # One aliased contributionsCollection per calendar year, as the API caps each range at a year.
    fields = []
    for year in range(created_at.year, today.year + 1):
        end = f"{year}-12-31T23:59:59Z" if year < today.year else f"{today.isoformat()}T23:59:59Z"
        fields.append(
            f'y{year}: contributionsCollection(from: "{year}-01-01T00:00:00Z", to: "{end}") '
            "{ contributionCalendar { weeks { contributionDays { date contributionCount } } } }"
        )
    query = "query($login: String!) { user(login: $login) { " + " ".join(fields) + " } }"
    data = graphql(token, query, {"login": login})["user"]

    counts = {}
    for collection in data.values():
        for week in collection["contributionCalendar"]["weeks"]:
            for day in week["contributionDays"]:
                date = datetime.date.fromisoformat(day["date"])
                if date <= today:
                    counts[date] = day["contributionCount"]
    return dict(sorted(counts.items()))


def language_breakdown(repositories):
    """Sum language sizes across owned, non-fork repositories and keep the top few."""
    sizes = {}
    colours = {}
    for repository in repositories:
        if repository["isFork"]:
            continue
        for edge in repository["languages"]["edges"]:
            name = edge["node"]["name"]
            sizes[name] = sizes.get(name, 0) + edge["size"]
            colours[name] = edge["node"]["color"] or "#858585"
    top = sorted(sizes.items(), key=lambda item: item[1], reverse=True)[:LANGUAGE_COUNT]
    # Percentages are shares of the languages shown, matching github-readme-stats.
    total = sum(size for _, size in top)
    return [(name, colours[name], size * 100 / total) for name, size in top]


def streaks(counts, today):
    """Work out total contributions plus the current and longest streaks."""
    total = sum(counts.values())
    active_days = [date for date, count in counts.items() if count > 0]
    first_contribution = active_days[0] if active_days else today

    longest = (0, today, today)
    run_start = None
    previous = None
    for date in active_days:
        if previous is None or date - previous != datetime.timedelta(days=1):
            run_start = date
        length = (date - run_start).days + 1
        if length > longest[0]:
            longest = (length, run_start, date)
        previous = date

    # A streak still counts if today has no contributions yet.
    end = today if counts.get(today, 0) > 0 else today - datetime.timedelta(days=1)
    start = end
    while counts.get(start, 0) > 0:
        start -= datetime.timedelta(days=1)
    current_length = (end - start).days
    current = (current_length, start + datetime.timedelta(days=1), end)

    return {
        "total": total,
        "first": first_contribution,
        "current": current,
        "longest": longest,
    }


def format_date(date):
    """Format a date as '3 Apr 2008'."""
    return f"{date.day} {date:%b %Y}"


def format_range(start, end, today):
    """Format a date range, using 'Present' when it runs to today."""
    end_text = "Present" if end >= today - datetime.timedelta(days=1) else format_date(end)
    return f"{format_date(start)} - {end_text}"


def icon(name, x, y, colour, size=16):
    """Place an octicon at (x, y), scaled from its 16px grid."""
    scale = size / 16
    return f'<g transform="translate({x} {y}) scale({scale})" fill="{colour}">{ICONS[name]}</g>'


def card(width, height, theme, body, title):
    """Wrap card content in an SVG with a rounded background."""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}" role="img" aria-label="{escape(title)}">'
        f"<title>{escape(title)}</title>"
        f'<rect width="{width}" height="{height}" rx="6" fill="{theme["background"]}"/>'
        f'<g font-family="{FONT}">{body}</g>'
        "</svg>\n"
    )


def stats_card(profile, stars, theme):
    """Render the headline numbers card."""
    contributions = profile["contributionsCollection"]
    rows = [
        ("star", "Total stars earned", stars),
        ("commit", "Commits (last year)", contributions["totalCommitContributions"]),
        ("pull-request", "Pull requests", profile["pullRequests"]["totalCount"]),
        ("issue", "Issues", profile["issues"]["totalCount"]),
        ("repo", "Contributed to (last year)", profile["repositoriesContributedTo"]["totalCount"]),
    ]
    name = profile["name"] or profile["login"]
    title = f"{name}'s GitHub stats"
    parts = [
        f'<text x="25" y="38" font-size="18" font-weight="600" fill="{theme["title"]}">{escape(title)}</text>'
    ]
    for index, (icon_name, label, value) in enumerate(rows):
        y = 70 + index * 25
        parts.append(icon(icon_name, 25, y - 12, theme["icon"]))
        parts.append(f'<text x="52" y="{y}" font-size="14" fill="{theme["text"]}">{escape(label)}</text>')
        parts.append(
            f'<text x="375" y="{y}" font-size="14" font-weight="700" text-anchor="end" '
            f'fill="{theme["text"]}">{value:,}</text>'
        )
    return card(400, 195, theme, "".join(parts), title)


def languages_card(languages, theme):
    """Render the compact language breakdown card."""
    width = 350
    bar_width = width - 50
    parts = [
        f'<text x="25" y="38" font-size="18" font-weight="600" fill="{theme["title"]}">Most used languages</text>',
        '<clipPath id="bar"><rect x="25" y="55" width="300" height="8" rx="4"/></clipPath>',
        '<g clip-path="url(#bar)">',
    ]
    offset = 25.0
    for _, colour, percentage in languages:
        segment = bar_width * percentage / 100
        parts.append(f'<rect x="{offset:.2f}" y="55" width="{segment:.2f}" height="8" fill="{colour}"/>')
        offset += segment
    parts.append("</g>")
    for index, (name, colour, percentage) in enumerate(languages):
        column, row = divmod(index, 4)
        x = 25 + column * 165
        y = 95 + row * 25
        parts.append(f'<circle cx="{x + 5}" cy="{y - 4}" r="5" fill="{colour}"/>')
        parts.append(
            f'<text x="{x + 18}" y="{y}" font-size="13" fill="{theme["text"]}">'
            f"{escape(name)} {percentage:.2f}%</text>"
        )
    return card(width, 195, theme, "".join(parts), "Most used languages")


def streak_card(streak, today, theme):
    """Render the total, current and longest streak card."""
    current_length, current_start, current_end = streak["current"]
    longest_length, longest_start, longest_end = streak["longest"]
    current_range = (
        format_range(current_start, current_end, today) if current_length else format_date(today)
    )
    parts = [
        f'<line x1="165" y1="28" x2="165" y2="167" stroke="{theme["divider"]}"/>',
        f'<line x1="330" y1="28" x2="330" y2="167" stroke="{theme["divider"]}"/>',
        # Total contributions.
        f'<text x="82.5" y="82" font-size="28" font-weight="700" text-anchor="middle" fill="{theme["title"]}">{streak["total"]:,}</text>',
        f'<text x="82.5" y="118" font-size="14" text-anchor="middle" fill="{theme["text"]}">Total contributions</text>',
        f'<text x="82.5" y="144" font-size="12" text-anchor="middle" fill="{theme["muted"]}">{escape(format_range(streak["first"], today, today))}</text>',
        # Current streak in a ring with a flame on top.
        f'<circle cx="247.5" cy="72" r="40" fill="none" stroke="{theme["accent"]}" stroke-width="5"/>',
        f'<rect x="235.5" y="20" width="24" height="24" fill="{theme["background"]}"/>',
        icon("flame", 237.5, 22, theme["flame"], size=20),
        f'<text x="247.5" y="82" font-size="28" font-weight="700" text-anchor="middle" fill="{theme["title"]}">{current_length:,}</text>',
        f'<text x="247.5" y="140" font-size="14" font-weight="700" text-anchor="middle" fill="{theme["accent"]}">Current streak</text>',
        f'<text x="247.5" y="162" font-size="12" text-anchor="middle" fill="{theme["muted"]}">{escape(current_range)}</text>',
        # Longest streak.
        f'<text x="412.5" y="82" font-size="28" font-weight="700" text-anchor="middle" fill="{theme["title"]}">{longest_length:,}</text>',
        f'<text x="412.5" y="118" font-size="14" text-anchor="middle" fill="{theme["text"]}">Longest streak</text>',
        f'<text x="412.5" y="144" font-size="12" text-anchor="middle" fill="{theme["muted"]}">{escape(format_range(longest_start, longest_end, today))}</text>',
    ]
    return card(495, 195, theme, "".join(parts), "Contribution streaks")


def shade(colour, factor):
    """Darken a #rrggbb colour by a factor between 0 and 1."""
    red, green, blue = (int(colour[i:i + 2], 16) for i in (1, 3, 5))
    return "#{:02x}{:02x}{:02x}".format(*(round(c * factor) for c in (red, green, blue)))


def isometric_card(calendar, theme):
    """Render the last year's contribution calendar as isometric bars."""
    weeks = calendar["weeks"]
    # Screen offsets for one week step (right, slightly down) and one day step (left, down).
    week_x, week_y = 11.0, 3.6
    day_x, day_y = -5.5, 6.5
    max_height = 70
    margin = 30
    top = 75
    width = round(len(weeks) * week_x - 7 * day_x + margin * 2)
    height = round(top + max_height + len(weeks) * week_y + 7 * day_y + margin)
    origin_x = margin - 7 * day_x
    origin_y = top + max_height

    days = []
    for week_index, week in enumerate(weeks):
        for day in week["contributionDays"]:
            weekday = datetime.date.fromisoformat(day["date"]).isoweekday() % 7
            days.append((week_index, weekday, day["contributionCount"], day["contributionLevel"]))
    busiest = max((count for _, _, count, _ in days), default=0) or 1

    def points(*pairs):
        return " ".join(f"{px:.1f},{py:.1f}" for px, py in pairs)

    faces = []
    # Paint from the back corner forwards so nearer bars cover further ones.
    for week_index, weekday, count, level in sorted(days, key=lambda d: d[0] + d[1]):
        bar = 2 + (math.sqrt(count / busiest) * max_height if count else 0)
        # Corners of the cell's footprint: back, right, front and left.
        back = (origin_x + week_index * week_x + weekday * day_x, origin_y + week_index * week_y + weekday * day_y)
        right = (back[0] + week_x, back[1] + week_y)
        left = (back[0] + day_x, back[1] + day_y)
        front = (right[0] + day_x, right[1] + day_y)

        def raised(corner):
            return (corner[0], corner[1] - bar)

        colour = theme["levels"][LEVEL_INDEX[level]]
        faces.append(
            f'<polygon points="{points(raised(left), raised(front), front, left)}" fill="{shade(colour, 0.85)}"/>'
            f'<polygon points="{points(raised(front), raised(right), right, front)}" fill="{shade(colour, 0.7)}"/>'
            f'<polygon points="{points(raised(back), raised(right), raised(front), raised(left))}" fill="{colour}"/>'
        )

    total = calendar["totalContributions"]
    title = f"{total:,} contributions in the last year"
    body = (
        f'<text x="{margin}" y="45" font-size="20" font-weight="600" fill="{theme["title"]}">{escape(title)}</text>'
        + "".join(faces)
    )
    return card(width, height, theme, body, title)


def gradient_definition(identifier):
    """Return a left-to-right linear gradient using the banner colours."""
    stops = "".join(
        f'<stop offset="{index / (len(GRADIENT) - 1):.2f}" stop-color="{colour}"/>'
        for index, colour in enumerate(GRADIENT)
    )
    return f'<defs><linearGradient id="{identifier}" x1="0" y1="0" x2="1" y2="0">{stops}</linearGradient></defs>'


def header_banner(greeting):
    """Render the speech-bubble banner with the greeting."""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="170" viewBox="0 0 1200 170" '
        f'role="img" aria-label="{escape(greeting)}"><title>{escape(greeting)}</title>'
        + gradient_definition("banner")
        + '<rect x="0" y="0" width="1200" height="140" rx="28" fill="url(#banner)"/>'
        '<path d="M110 138 L190 138 L96 170 Z" fill="#0285ff"/>'
        f'<text x="600" y="88" font-family="{FONT}" font-size="56" font-weight="700" '
        f'text-anchor="middle" fill="#ffffff">{escape(greeting)}</text>'
        "</svg>\n"
    )


def footer_wave():
    """Render the decorative footer wave."""
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="100" viewBox="0 0 1200 100" '
        'role="img" aria-label="Footer"><title>Footer</title>'
        + gradient_definition("wave")
        + '<path d="M0 45 C200 5 400 85 600 45 S1000 5 1200 45 V100 H0 Z" fill="url(#wave)" opacity="0.45"/>'
        '<path d="M0 60 C250 25 450 95 700 60 S1050 25 1200 60 V100 H0 Z" fill="url(#wave)"/>'
        "</svg>\n"
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--login", required=True, help="GitHub username to report on.")
    parser.add_argument("--greeting", required=True, help="Text for the header banner.")
    parser.add_argument("--out", required=True, type=pathlib.Path, help="Directory to write SVGs into.")
    arguments = parser.parse_args()

    token = os.environ.get("GITHUB_TOKEN")
    if not token:
        sys.exit("GITHUB_TOKEN is not set.")

    today = datetime.datetime.now(datetime.timezone.utc).date()
    profile = graphql(token, PROFILE_QUERY, {"login": arguments.login})["user"]
    if profile is None:
        sys.exit(f"GitHub user {arguments.login!r} not found.")
    repositories = fetch_repositories(token, arguments.login)
    created_at = datetime.datetime.fromisoformat(profile["createdAt"].replace("Z", "+00:00")).date()
    counts = fetch_daily_counts(token, arguments.login, created_at, today)

    stars = sum(repository["stargazerCount"] for repository in repositories)
    languages = language_breakdown(repositories)
    streak = streaks(counts, today)
    calendar = profile["contributionsCollection"]["contributionCalendar"]

    files = {"header.svg": header_banner(arguments.greeting), "footer.svg": footer_wave()}
    for theme in THEMES.values():
        suffix = theme["suffix"]
        files[f"stats{suffix}.svg"] = stats_card(profile, stars, theme)
        files[f"top-langs{suffix}.svg"] = languages_card(languages, theme)
        files[f"streak{suffix}.svg"] = streak_card(streak, today, theme)
        files[f"contrib-3d{suffix}.svg"] = isometric_card(calendar, theme)

    arguments.out.mkdir(parents=True, exist_ok=True)
    for name, content in files.items():
        (arguments.out / name).write_text(content, encoding="utf-8")
        print(f"Wrote {arguments.out / name}")


if __name__ == "__main__":
    main()
