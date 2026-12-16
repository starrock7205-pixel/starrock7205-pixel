import fs from "node:fs/promises";
import path from "node:path";

const rootDir = path.resolve(process.cwd());
const config = JSON.parse(await fs.readFile(path.join(rootDir, "profile/config.json"), "utf8"));
const outDir = path.join(rootDir, "profile/data");
const outFile = path.join(outDir, "github.json");
const token = process.env.GITHUB_TOKEN;

function buildSampleData(username) {
  const days = [];
  const start = new Date("2026-01-01T00:00:00Z");
  for (let i = 0; i < 365; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const level = (i * 7 + 3) % 5;
    days.push({ date: d.toISOString().slice(0, 10), count: level * 2, level });
  }
  return {
    isSample: true,
    username,
    fetchedAt: new Date().toISOString(),
    stats: { commits: 148, prs: 19, issues: 11, stars: 24, repos: 16 },
    streak: {
      totalContributions: 412,
      currentStreak: 9,
      longestStreak: 27,
      longestStart: "2026-09-12",
      longestEnd: "2026-10-08",
      days
    },
    languages: [
      { name: "Python", pct: 38, color: "#3776AB" },
      { name: "JavaScript", pct: 34, color: "#F7DF1E" },
      { name: "HTML/CSS", pct: 18, color: "#E34F26" },
      { name: "Shell", pct: 10, color: "#4EAA25" }
    ]
  };
}

await fs.mkdir(outDir, { recursive: true });

if (!token) {
  console.log("No GITHUB_TOKEN set; generating sample data with Sample data badge.");
  await fs.writeFile(outFile, JSON.stringify(buildSampleData(config.username), null, 2));
  process.exit(0);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      repositories(first: 50, ownerAffiliations: OWNER, orderBy: {field: STARGAZERS, direction: DESC}) {
        totalCount
        nodes {
          name
          stargazerCount
          languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
            edges { size node { name color } }
          }
        }
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
    }
  }
`;

const levelMap = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

try {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": config.username
    },
    body: JSON.stringify({ query, variables: { login: config.username } })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const user = json?.data?.user;
  if (!user) throw new Error("Missing user data");

  const allDays = user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
    w.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: levelMap[d.contributionLevel] ?? 0
    }))
  );

  let currentStreak = 0, longestStreak = 0, run = 0, runStart = null, bestStart = null, bestEnd = null;
  for (const day of allDays) {
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run >= longestStreak) {
        longestStreak = run;
        bestStart = runStart;
        bestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }
  for (let i = allDays.length - 1; i >= 0; i--) {
    if (allDays[i].count > 0) currentStreak += 1;
    else break;
  }

  const langTotals = new Map();
  let totalStars = 0;
  for (const repo of user.repositories.nodes) {
    totalStars += repo.stargazerCount;
    for (const edge of repo.languages?.edges ?? []) {
      const prev = langTotals.get(edge.node.name) ?? { name: edge.node.name, color: edge.node.color || "#ef4444", size: 0 };
      prev.size += edge.size;
      langTotals.set(edge.node.name, prev);
    }
  }

  const sumSize = [...langTotals.values()].reduce((a, b) => a + b.size, 0) || 1;
  const topLangs = [...langTotals.values()].sort((a, b) => b.size - a.size).slice(0, 4);
  let used = 0;
  const languages = topLangs.map((item, i) => {
    const pct = i === topLangs.length - 1 ? Math.max(0, 100 - used) : Math.max(1, Math.round((item.size / sumSize) * 100));
    used += pct;
    return { name: item.name, pct, color: item.color };
  });

  await fs.writeFile(outFile, JSON.stringify({
    isSample: false,
    username: config.username,
    fetchedAt: new Date().toISOString(),
    stats: {
      commits: user.contributionsCollection.totalCommitContributions,
      prs: user.contributionsCollection.totalPullRequestContributions,
      issues: user.contributionsCollection.totalIssueContributions,
      stars: totalStars,
      repos: user.repositories.totalCount
    },
    streak: {
      totalContributions: user.contributionsCollection.contributionCalendar.totalContributions,
      currentStreak,
      longestStreak,
      longestStart: bestStart || allDays[0]?.date || "",
      longestEnd: bestEnd || allDays[allDays.length - 1]?.date || "",
      days: allDays.slice(-364)
    },
    languages
  }, null, 2));
  console.log("Live GitHub metrics saved to profile/data/github.json");
} catch (e) {
  console.warn(`GraphQL fallback (${e.message}); writing sample data.`);
  await fs.writeFile(outFile, JSON.stringify(buildSampleData(config.username), null, 2));
}
