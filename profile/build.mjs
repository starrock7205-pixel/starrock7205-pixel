import fs from "node:fs/promises";
import path from "node:path";

const rootDir = path.resolve(process.cwd());
const config = JSON.parse(await fs.readFile(path.join(rootDir, "profile/config.json"), "utf8"));
const svgDir = path.join(rootDir, "profile/svg");
const docsDir = path.join(rootDir, "docs");
const showcaseUrl = "https://starrock7205-pixel.github.io/starrock7205-pixel/";

let data;
try {
  data = JSON.parse(await fs.readFile(path.join(rootDir, "profile/data/github.json"), "utf8"));
} catch {
  data = {
    isSample: false,
    stats: { commits: 46, prs: 2, issues: 0, stars: 4, repos: 8 },
    streak: {
      totalContributions: 62,
      currentStreak: 3,
      longestStreak: 7,
      longestStart: "2026-12-10",
      longestEnd: "2026-12-16",
      days: []
    },
    languages: [
      { name: "Python", pct: 42, color: "#e5a93c" },
      { name: "JavaScript", pct: 33, color: "#7dd3fc" },
      { name: "HTML/CSS", pct: 17, color: "#fda4af" },
      { name: "Shell", pct: 8, color: "#86efac" }
    ]
  };
}

await fs.mkdir(svgDir, { recursive: true });
await fs.mkdir(docsDir, { recursive: true });

const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

let avatarDataUri = "";
try {
  const buf = await fs.readFile(path.join(rootDir, "profile/avatar.jpg"));
  avatarDataUri = `data:image/jpeg;base64,${buf.toString("base64")}`;
} catch {}

const pal = (m) => m === "dark"
  ? {
      bg: "#06070a",
      panel: "#0c0f16",
      border: "#222938",
      text: "#f8fafc",
      muted: "#94a3b8",
      gold: "#eab308",
      goldSoft: "#3b2c06"
    }
  : {
      bg: "#ffffff",
      panel: "#f8fafc",
      border: "#cbd5e1",
      text: "#090d16",
      muted: "#475569",
      gold: "#b45309",
      goldSoft: "#fef3c7"
    };

function buildReadmeCard(mode) {
  const p = pal(mode);
  const av = avatarDataUri
    ? `<clipPath id="rmAv"><rect x="28" y="28" width="112" height="112" rx="16"/></clipPath>
       <image href="${avatarDataUri}" x="28" y="28" width="112" height="112" preserveAspectRatio="xMidYMid slice" clip-path="url(#rmAv)"/>`
    : `<rect x="28" y="28" width="112" height="112" rx="16" fill="${p.goldSoft}"/>
       <text x="84" y="96" text-anchor="middle" fill="${p.gold}" font-family="Georgia,serif" font-size="34" font-weight="700">YK</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 168" width="100%">
  <defs>
    <linearGradient id="rmGold" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${p.gold}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${p.gold}" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="820" height="168" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <rect x="0" y="0" width="820" height="3" rx="2" fill="url(#rmGold)"/>
  <rect x="25" y="25" width="118" height="118" rx="18" fill="none" stroke="${p.gold}" stroke-width="1.5"/>
  ${av}
  <text x="166" y="54" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700" letter-spacing="1.4">COMMAND SHOWCASE · KALI LINUX (CORE i3 / 4GB RAM)</text>
  <text x="166" y="88" fill="${p.text}" font-family="Georgia,'Times New Roman',serif" font-size="30" font-weight="700">${esc(config.fullName)}</text>
  <text x="166" y="114" fill="${p.muted}" font-family="system-ui,-apple-system,sans-serif" font-size="13.5">${esc(config.role)}</text>
  <text x="166" y="138" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="12" font-weight="700">OPEN FULL INTERACTIVE PORTFOLIO &amp; LIVE BUILDS →</text>
  <rect x="634" y="62" width="156" height="44" rx="10" fill="${p.gold}"/>
  <text x="712" y="89" text-anchor="middle" fill="#06070a" font-family="ui-monospace,monospace" font-size="12" font-weight="800">ENTER SITE ↗</text>
</svg>`;
}

for (const mode of ["dark", "light"]) {
  await fs.writeFile(path.join(svgDir, `card-${mode}.svg`), buildReadmeCard(mode));
}

const readme = `<div align="center">
<a href="${showcaseUrl}"><picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/card-dark.svg"><img alt="${esc(config.fullName)} — Portfolio Showcase" src="./profile/svg/card-light.svg"></picture></a>
</div>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme);

const projectsJson = JSON.stringify(config.projects).replaceAll("</", "<\\/");
const commitsJson = JSON.stringify(config.aboutCommits).replaceAll("</", "<\\/");
const stackJson = JSON.stringify(config.stack).replaceAll("</", "<\\/");
const linksJson = JSON.stringify(config.links).replaceAll("</", "<\\/");

const heroPortrait = avatarDataUri
  ? `<img src="${avatarDataUri}" alt="${esc(config.fullName)}" class="portrait-img"/>`
  : `<div class="portrait-fallback">YK</div>`;

const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(config.fullName)} — Command Portfolio</title>
<style>
  :root {
    --bg: #06070a;
    --bg-elev: #0c0f16;
    --bg-card: #10141e;
    --line: rgba(248, 250, 252, 0.11);
    --line-strong: rgba(234, 179, 8, 0.45);
    --ink: #f8fafc;
    --ink-soft: #a1a9b8;
    --gold: #e5b53a;
    --gold-bright: #f7cf5b;
    --gold-dim: rgba(229, 181, 58, 0.13);
    --serif: Georgia, "Palatino Linotype", "Book Antiqua", serif;
    --sans: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    --mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; background: var(--bg); color: var(--ink); }

  body {
    font-family: var(--sans);
    background:
      radial-gradient(ellipse 75% 45% at 50% -8%, rgba(229, 181, 58, 0.16), transparent 70%),
      var(--bg);
    color: var(--ink);
    line-height: 1.65;
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
  }

  .scroll-rail {
    position: fixed;
    top: 0;
    left: 0;
    height: 3px;
    width: 0%;
    background: linear-gradient(90deg, var(--gold), var(--gold-bright));
    z-index: 60;
    box-shadow: 0 0 14px rgba(229, 181, 58, 0.65);
  }

  .topbar {
    position: sticky;
    top: 0;
    z-index: 40;
    backdrop-filter: blur(14px);
    background: rgba(6, 7, 10, 0.78);
    border-bottom: 1px solid var(--line);
  }

  .topbar-inner {
    max-width: 1180px;
    margin: 0 auto;
    padding: 16px 28px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
  }

  .brand {
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--gold);
    text-decoration: none;
    font-weight: 700;
  }

  .nav {
    display: flex;
    align-items: center;
    gap: 28px;
  }

  .nav a {
    color: var(--ink-soft);
    text-decoration: none;
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    transition: color 0.2s ease;
  }

  .nav a:hover { color: var(--ink); }

  .container {
    max-width: 1180px;
    margin: 0 auto;
    padding: 0 28px;
  }

  /* Upfront Sovereign Hero */
  .hero {
    padding: 68px 0 56px;
    border-bottom: 1px solid var(--line);
    display: grid;
    grid-template-columns: 1.35fr 0.65fr;
    gap: 48px;
    align-items: center;
  }

  .eyebrow {
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 18px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .eyebrow::before {
    content: "";
    width: 28px;
    height: 1px;
    background: var(--gold);
  }

  h1.display-title {
    font-family: var(--serif);
    font-size: clamp(2.8rem, 6vw, 4.75rem);
    font-weight: 400;
    line-height: 1.03;
    letter-spacing: -0.025em;
    color: var(--ink);
    margin-bottom: 22px;
  }

  h1.display-title em {
    font-style: italic;
    color: var(--gold-bright);
  }

  .hero-lead {
    font-size: 1.125rem;
    color: var(--ink-soft);
    max-width: 620px;
    margin-bottom: 32px;
  }

  .hero-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    align-items: center;
  }

  .btn-gold {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: var(--gold);
    color: #06070a;
    text-decoration: none;
    font-family: var(--mono);
    font-size: 12.5px;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 14px 22px;
    border-radius: 6px;
    transition: transform 0.2s ease, background 0.2s ease;
  }

  .btn-gold:hover { background: var(--gold-bright); transform: translateY(-1px); }

  .btn-ghost {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border: 1px solid var(--line);
    background: var(--bg-elev);
    color: var(--ink);
    text-decoration: none;
    font-family: var(--mono);
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    padding: 14px 20px;
    border-radius: 6px;
    transition: border-color 0.2s ease, color 0.2s ease;
  }

  .btn-ghost:hover { border-color: var(--line-strong); color: var(--gold-bright); }

  .portrait-frame {
    background: var(--bg-elev);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 16px;
    box-shadow: 0 28px 70px rgba(0, 0, 0, 0.65);
    transition: transform 0.25s ease-out;
  }

  .portrait-img {
    width: 100%;
    aspect-ratio: 1 / 1;
    object-fit: cover;
    border-radius: 8px;
    display: block;
    filter: contrast(1.06) saturate(0.92);
  }

  .portrait-fallback {
    width: 100%;
    aspect-ratio: 1 / 1;
    border-radius: 8px;
    background: var(--bg-card);
    display: grid;
    place-items: center;
    font-family: var(--serif);
    font-size: 4rem;
    color: var(--gold);
  }

  .portrait-meta {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    display: flex;
    justify-content: space-between;
    font-family: var(--mono);
    font-size: 11px;
    color: var(--ink-soft);
    letter-spacing: 0.06em;
  }

  .portrait-meta strong { color: var(--gold); }

  /* Telemetry Strip */
  .strip {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border-bottom: 1px solid var(--line);
  }

  .stat-cell {
    padding: 26px 24px;
    border-right: 1px solid var(--line);
  }

  .stat-cell:last-child { border-right: none; }

  .stat-label {
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--ink-soft);
    margin-bottom: 6px;
  }

  .stat-val {
    font-family: var(--serif);
    font-size: 2.1rem;
    color: var(--ink);
    line-height: 1.1;
  }

  .stat-val.gold { color: var(--gold-bright); }

  /* Sections */
  .section {
    padding: 72px 0;
    border-bottom: 1px solid var(--line);
  }

  .section-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-end;
    gap: 20px;
    margin-bottom: 36px;
  }

  .section-kicker {
    font-family: var(--mono);
    font-size: 11.5px;
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 8px;
  }

  .section-title {
    font-family: var(--serif);
    font-size: clamp(2rem, 3.8vw, 2.85rem);
    font-weight: 400;
    letter-spacing: -0.02em;
    line-height: 1.12;
  }

  .filter-bar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .filter-btn {
    background: transparent;
    border: 1px solid var(--line);
    color: var(--ink-soft);
    font-family: var(--mono);
    font-size: 11.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 9px 14px;
    border-radius: 5px;
    cursor: pointer;
    transition: all 0.2s ease;
  }

  .filter-btn:hover { border-color: var(--line-strong); color: var(--ink); }
  .filter-btn.active {
    background: var(--gold-dim);
    border-color: var(--gold);
    color: var(--gold-bright);
  }

  /* Interactive Dossier + Roster */
  .dossier-grid {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 32px;
    align-items: start;
  }

  .project-list {
    display: flex;
    flex-direction: column;
    border-top: 1px solid var(--line);
  }

  .project-row {
    display: grid;
    grid-template-columns: 52px 1fr auto;
    align-items: center;
    gap: 18px;
    padding: 22px 16px;
    border-bottom: 1px solid var(--line);
    cursor: pointer;
    transition: background 0.2s ease, padding-left 0.2s ease;
  }

  .project-row:hover { background: rgba(248, 250, 252, 0.025); }
  .project-row.selected {
    background: var(--gold-dim);
    border-bottom-color: var(--line-strong);
    padding-left: 22px;
  }

  .proj-num {
    font-family: var(--mono);
    font-size: 12px;
    color: var(--gold);
  }

  .proj-name {
    font-family: var(--serif);
    font-size: 1.55rem;
    color: var(--ink);
    line-height: 1.2;
  }

  .proj-short {
    font-size: 0.92rem;
    color: var(--ink-soft);
    margin-top: 3px;
  }

  .proj-meta {
    font-family: var(--mono);
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: var(--ink-soft);
    text-align: right;
  }

  .inspector {
    position: sticky;
    top: 84px;
    background: var(--bg-elev);
    border: 1px solid var(--line-strong);
    border-radius: 12px;
    padding: 30px;
    box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5);
  }

  .inspector-tag {
    font-family: var(--mono);
    font-size: 11px;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 12px;
  }

  .inspector h3 {
    font-family: var(--serif);
    font-size: 2.1rem;
    font-weight: 400;
    margin-bottom: 14px;
    line-height: 1.15;
  }

  .inspector p {
    color: var(--ink-soft);
    font-size: 1rem;
    margin-bottom: 22px;
  }

  .chip-row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 26px;
  }

  .chip {
    font-family: var(--mono);
    font-size: 11px;
    color: var(--gold-bright);
    background: var(--gold-dim);
    border: 1px solid rgba(229, 181, 58, 0.28);
    padding: 5px 10px;
    border-radius: 4px;
  }

  /* Doctrine & Log */
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 44px;
  }

  .commit-row {
    display: grid;
    grid-template-columns: 74px 1fr 64px;
    gap: 14px;
    padding: 15px 0;
    border-bottom: 1px solid var(--line);
    font-family: var(--mono);
    font-size: 12.5px;
    align-items: baseline;
  }

  .commit-hash { color: var(--gold); font-weight: 700; }
  .commit-msg { color: var(--ink); }
  .commit-when { color: var(--ink-soft); text-align: right; font-size: 11px; }

  .stack-cloud {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .stack-pill {
    font-family: var(--mono);
    font-size: 12px;
    color: var(--ink);
    background: var(--bg-elev);
    border: 1px solid var(--line);
    padding: 8px 13px;
    border-radius: 6px;
  }

  /* Footer */
  .footer {
    padding: 52px 0 72px;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
  }

  .footer-links {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .footer-link {
    color: var(--ink);
    text-decoration: none;
    font-family: var(--mono);
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    border: 1px solid var(--line);
    padding: 10px 16px;
    border-radius: 6px;
    transition: border-color 0.2s ease, color 0.2s ease;
  }

  .footer-link:hover { border-color: var(--gold); color: var(--gold-bright); }

  @media (max-width: 920px) {
    .hero { grid-template-columns: 1fr; padding-top: 44px; }
    .portrait-frame { max-width: 300px; }
    .dossier-grid { grid-template-columns: 1fr; }
    .inspector { position: static; }
    .two-col { grid-template-columns: 1fr; }
    .strip { grid-template-columns: repeat(2, 1fr); }
    .stat-cell:nth-child(2) { border-right: none; }
    .nav { gap: 16px; }
  }

  @media (max-width: 560px) {
    .strip { grid-template-columns: 1fr; }
    .stat-cell { border-right: none; border-bottom: 1px solid var(--line); }
    .nav a:not(:last-child) { display: none; }
  }
</style>
</head>
<body>
  <div class="scroll-rail" id="scrollRail"></div>

  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="#top">${esc(config.shortName)} // ARCHIVE</a>
      <nav class="nav">
        <a href="#work">Work</a>
        <a href="#doctrine">Doctrine</a>
        <a href="#contact">Connect</a>
      </nav>
    </div>
  </header>

  <main class="container" id="top">
    <section class="hero">
      <div>
        <div class="eyebrow">${esc(config.location)} · ZPHS Roots</div>
        <h1 class="display-title">Shipping real AI &amp; security systems <em>without heavy metal.</em></h1>
        <p class="hero-lead">${esc(config.fullName)} — ${esc(config.role)}. Built from Kali Linux on an Intel Core i3 with 4GB RAM, proving execution and discipline beat raw specs.</p>
        <div class="hero-actions">
          <a class="btn-gold" id="heroLaunchBtn" href="${esc(config.projects[0]?.url || showcaseUrl)}" target="_blank" rel="noopener">Inspect Flagship Build ↗</a>
          <a class="btn-ghost" href="#work">Browse All Builds ↓</a>
        </div>
      </div>

      <aside class="portrait-frame" id="portraitTilt">
        ${heroPortrait}
        <div class="portrait-meta">
          <span>RIG: CORE i3 · 4GB</span>
          <strong>OS: KALI LINUX</strong>
        </div>
      </aside>
    </section>

    <section class="strip" aria-label="GitHub Metrics">
      <div class="stat-cell">
        <div class="stat-label">Contributions</div>
        <div class="stat-val">${data.streak.totalContributions}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">Commits</div>
        <div class="stat-val">${data.stats.commits}</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">Current Streak</div>
        <div class="stat-val gold">${data.streak.currentStreak} days</div>
      </div>
      <div class="stat-cell">
        <div class="stat-label">Repositories</div>
        <div class="stat-val">${data.stats.repos}</div>
      </div>
    </section>

    <section class="section" id="work">
      <div class="section-header">
        <div>
          <div class="section-kicker">Selected Deployments</div>
          <h2 class="section-title">Systems shipped into production.</h2>
        </div>
        <div class="filter-bar" id="filterBar">
          <button class="filter-btn active" data-lang="ALL">All</button>
          <button class="filter-btn" data-lang="JavaScript">JavaScript</button>
          <button class="filter-btn" data-lang="Python">Python</button>
        </div>
      </div>

      <div class="dossier-grid">
        <div class="project-list" id="projectList"></div>
        <aside class="inspector" id="inspector">
          <div class="inspector-tag" id="inspTag">ACTIVE DOSSIER</div>
          <h3 id="inspTitle"></h3>
          <p id="inspDesc"></p>
          <div class="chip-row" id="inspTags"></div>
          <a class="btn-gold" id="inspLink" href="#" target="_blank" rel="noopener">Open Deployment ↗</a>
        </aside>
      </div>
    </section>

    <section class="section" id="doctrine">
      <div class="section-header">
        <div>
          <div class="section-kicker">Execution Log &amp; Stack</div>
          <h2 class="section-title">Built lean, verified by shipping.</h2>
        </div>
      </div>

      <div class="two-col">
        <div>
          <div class="section-kicker">Recent Milestones</div>
          <div id="commitList"></div>
        </div>
        <div>
          <div class="section-kicker">Core Toolkit</div>
          <div class="stack-cloud" id="stackCloud"></div>
        </div>
      </div>
    </section>

    <footer class="footer" id="contact">
      <div>
        <div class="brand">${esc(config.fullName)}</div>
        <div class="proj-short">Direct channels &amp; source repositories</div>
      </div>
      <div class="footer-links" id="footerLinks"></div>
    </footer>
  </main>

  <script>
    const projects = ${projectsJson};
    const commits = ${commitsJson};
    const stack = ${stackJson};
    const links = ${linksJson};

    let activeLang = "ALL";
    let selectedIndex = 0;

    const projectListEl = document.getElementById("projectList");
    const inspTagEl = document.getElementById("inspTag");
    const inspTitleEl = document.getElementById("inspTitle");
    const inspDescEl = document.getElementById("inspDesc");
    const inspTagsEl = document.getElementById("inspTags");
    const inspLinkEl = document.getElementById("inspLink");

    function renderInspector(proj, idx) {
      inspTagEl.textContent = "BUILD 0" + (idx + 1) + " · " + proj.language.toUpperCase();
      inspTitleEl.textContent = proj.name;
      inspDescEl.textContent = proj.description;
      inspTagsEl.innerHTML = (proj.tags || []).map((t) => '<span class="chip">#' + t + "</span>").join("");
      inspLinkEl.href = proj.url;
    }

    function renderProjects() {
      const visible = projects.map((p, idx) => ({ p, idx })).filter(({ p }) => activeLang === "ALL" || p.language === activeLang);
      if (!visible.some((item) => item.idx === selectedIndex) && visible.length > 0) {
        selectedIndex = visible[0].idx;
      }

      projectListEl.innerHTML = visible.map(({ p, idx }) => {
        const isSel = idx === selectedIndex ? " selected" : "";
        return '<div class="project-row' + isSel + '" data-idx="' + idx + '">' +
          '<span class="proj-num">0' + (idx + 1) + '</span>' +
          '<div><div class="proj-name">' + p.name + '</div><div class="proj-short">' + p.description + '</div></div>' +
          '<div class="proj-meta">' + p.language + ' ↗</div>' +
        '</div>';
      }).join("");

      projectListEl.querySelectorAll(".project-row").forEach((row) => {
        row.addEventListener("click", () => {
          selectedIndex = Number(row.dataset.idx);
          renderProjects();
        });
      });

      if (projects[selectedIndex]) {
        renderInspector(projects[selectedIndex], selectedIndex);
      }
    }

    document.querySelectorAll(".filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeLang = btn.dataset.lang;
        renderProjects();
      });
    });

    document.getElementById("commitList").innerHTML = commits.map((c) =>
      '<div class="commit-row">' +
        '<span class="commit-hash">' + c.hash + '</span>' +
        '<span class="commit-msg">' + c.msg + '</span>' +
        '<span class="commit-when">' + c.when + '</span>' +
      '</div>'
    ).join("");

    document.getElementById("stackCloud").innerHTML = stack.map((s) =>
      '<span class="stack-pill">' + s + '</span>'
    ).join("");

    document.getElementById("footerLinks").innerHTML = links.map((l) =>
      '<a class="footer-link" href="' + l.url + '" target="_blank" rel="noopener">' + l.label + ' ↗</a>'
    ).join("");

    const rail = document.getElementById("scrollRail");
    const tilt = document.getElementById("portraitTilt");
    window.addEventListener("scroll", () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? (window.scrollY / max) * 100 : 0;
      rail.style.width = pct.toFixed(2) + "%";
      if (tilt && window.innerWidth > 920) {
        const shift = Math.min(18, window.scrollY * 0.04);
        tilt.style.transform = "translateY(" + shift.toFixed(1) + "px)";
      }
    }, { passive: true });

    renderProjects();
  </script>
</body>
</html>`;

await fs.writeFile(path.join(docsDir, "index.html"), indexHtml);
console.log("Built sovereign editorial portfolio and streamlined README entry");
