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
      days: Array.from({ length: 364 }, (_, i) => ({ date: "2026-01-01", count: i % 3, level: i % 5 }))
    },
    languages: [
      { name: "Python", pct: 42, color: "#f59e0b" },
      { name: "JavaScript", pct: 33, color: "#38bdf8" },
      { name: "HTML/CSS", pct: 17, color: "#fb7185" },
      { name: "Shell", pct: 8, color: "#34d399" }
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
  ? { bg: "#07080b", panel: "#0e1117", panel2: "#141923", border: "#232a38", text: "#f8fafc", muted: "#94a3b8", gold: "#f59e0b", goldSoft: "#78350f", cyan: "#38bdf8", sq0: "#131720", sq1: "#451a03", sq2: "#92400e", sq3: "#d97706", sq4: "#f59e0b" }
  : { bg: "#ffffff", panel: "#f8fafc", panel2: "#f1f5f9", border: "#cbd5e1", text: "#0f172a", muted: "#475569", gold: "#d97706", goldSoft: "#fef3c7", cyan: "#0284c7", sq0: "#e2e8f0", sq1: "#fde68a", sq2: "#fcd34d", sq3: "#f59e0b", sq4: "#b45309" };

function buildHeader(mode) {
  const p = pal(mode);
  const avatarNode = avatarDataUri
    ? `<clipPath id="avClip"><rect x="34" y="34" width="144" height="144" rx="18"/></clipPath>
       <image href="${avatarDataUri}" x="34" y="34" width="144" height="144" preserveAspectRatio="xMidYMid slice" clip-path="url(#avClip)"/>`
    : `<rect x="34" y="34" width="144" height="144" rx="18" fill="${p.panel2}"/>
       <text x="106" y="116" text-anchor="middle" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="38" font-weight="800">BYK</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 220" width="100%">
  <defs>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.gold}"/>
      <stop offset="100%" stop-color="${p.cyan}"/>
    </linearGradient>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="${p.border}" stroke-width="0.6" opacity="0.45"/>
    </pattern>
  </defs>
  <rect width="820" height="220" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <rect width="820" height="220" rx="14" fill="url(#grid)"/>
  <rect x="30" y="30" width="152" height="152" rx="20" fill="none" stroke="url(#goldGrad)" stroke-width="2">
    <animate attributeName="stroke-opacity" values="0.45;1;0.45" dur="3.5s" repeatCount="indefinite"/>
  </rect>
  ${avatarNode}
  <rect x="208" y="32" width="196" height="24" rx="6" fill="${p.panel2}" stroke="${p.border}"/>
  <circle cx="222" cy="44" r="4" fill="#22c55e">
    <animate attributeName="opacity" values="1;0.25;1" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <text x="234" y="48" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">LIVE · KALI LINUX RIG</text>
  <text x="208" y="94" fill="${p.text}" font-family="system-ui,-apple-system,sans-serif" font-size="30" font-weight="800" letter-spacing="0.5">${esc(config.fullName)}</text>
  <text x="208" y="122" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">${esc(config.role)}</text>
  <text x="208" y="148" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="12">ZPHS Alumnus · Shipping AI &amp; Security Systems on a 14-yr Core i3 (4GB RAM)</text>
  <rect x="208" y="164" width="230" height="24" rx="6" fill="${p.panel}" stroke="${p.border}"/>
  <text x="220" y="180" fill="${p.text}" font-family="ui-monospace,monospace" font-size="11">📍 ${esc(config.location)}</text>
  <rect x="448" y="164" width="338" height="24" rx="6" fill="${p.panel}" stroke="${p.gold}">
    <animate attributeName="stroke-opacity" values="0.4;1;0.4" dur="3s" repeatCount="indefinite"/>
  </rect>
  <text x="617" y="180" text-anchor="middle" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">↗ CLICK TO OPEN INTERACTIVE SCROLL SHOWCASE</text>
</svg>`;
}

function buildAbout(mode) {
  const p = pal(mode);
  const rows = config.aboutCommits.slice(0, 4).map((c, i) => {
    const y = 68 + i * 40;
    return `<circle cx="44" cy="${y-4}" r="4.5" fill="${i === 0 ? p.gold : p.cyan}"/>
      <text x="62" y="${y}" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="12" font-weight="700">${esc(c.hash)}</text>
      <text x="128" y="${y}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="12.5">${esc(c.msg)}</text>
      <text x="794" y="${y}" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">${esc(c.when)}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 225" width="100%">
  <rect width="820" height="225" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <text x="24" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">$ git log --graph --oneline (HEAD -&gt; main)</text>
  <line x1="44" y1="54" x2="44" y2="194" stroke="${p.border}" stroke-width="2"/>
  <circle cx="44" cy="64" r="8" fill="none" stroke="${p.gold}" stroke-width="1.5">
    <animate attributeName="r" values="5;10;5" dur="2.4s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.9;0;0.9" dur="2.4s" repeatCount="indefinite"/>
  </circle>
  ${rows}
</svg>`;
}

function buildStack(mode) {
  const p = pal(mode);
  const tiles = config.stack.slice(0, 16).map((t, i) => {
    const x = 22 + (i % 8) * 98, y = 50 + Math.floor(i / 8) * 52;
    return `<rect x="${x}" y="${y}" width="90" height="40" rx="8" fill="${p.panel}" stroke="${p.border}"/>
      <circle cx="${x+14}" cy="${y+20}" r="3.5" fill="${i % 2 === 0 ? p.gold : p.cyan}"/>
      <text x="${x+24}" y="${y+24}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="600">${esc(t.slice(0, 10))}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 165" width="100%">
  <rect width="820" height="165" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <text x="24" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">$ arsenal --low-memory-optimized</text>
  ${tiles}
</svg>`;
}

function buildStats(mode) {
  const p = pal(mode);
  const items = [
    ["Commits", data.stats.commits],
    ["PRs", data.stats.prs],
    ["Stars", data.stats.stars],
    ["Repos", data.stats.repos]
  ];
  const bars = items.map(([lbl, val], idx) => {
    const y = 52 + idx * 38;
    const w = Math.max(24, Math.min(220, Math.round(Math.log10(Math.max(1, val) + 1) * 115)));
    return `<text x="22" y="${y+14}" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="12">${lbl}</text>
      <rect x="96" y="${y}" width="230" height="20" rx="5" fill="${p.panel2}"/>
      <rect x="96" y="${y}" width="${w}" height="20" rx="5" fill="${idx % 2 === 0 ? p.gold : p.cyan}"/>
      <text x="386" y="${y+15}" text-anchor="end" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">${val}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 215" width="100%">
  <rect width="410" height="215" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <text x="22" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">GitHub Telemetry</text>
  ${bars}
</svg>`;
}

function buildLanguages(mode) {
  const p = pal(mode);
  const langs = data.languages.slice(0, 4);
  let offset = 22;
  const totalW = 366;
  const segs = langs.map((l) => {
    const w = Math.max(8, Math.round((l.pct / 100) * totalW));
    const rect = `<rect x="${offset}" y="52" width="${w}" height="16" rx="3" fill="${l.color}"/>`;
    offset += w + 2;
    return rect;
  }).join("");
  const rows = langs.map((l, i) => {
    const y = 96 + i * 28;
    return `<circle cx="28" cy="${y-4}" r="5" fill="${l.color}"/>
      <text x="44" y="${y}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="12.5">${esc(l.name)}</text>
      <text x="386" y="${y}" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="12.5" font-weight="700">${l.pct}%</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 215" width="100%">
  <rect width="410" height="215" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <text x="22" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">Language Distribution</text>
  ${segs}${rows}
</svg>`;
}

function buildStreak(mode) {
  const p = pal(mode);
  const days = data.streak.days.slice(-182);
  let cells = "";
  for (let i = 0; i < days.length; i++) {
    const col = Math.floor(i / 7), row = i % 7, lv = days[i].level ?? 0;
    const fill = [p.sq0, p.sq1, p.sq2, p.sq3, p.sq4][lv] || p.sq0;
    cells += `<rect x="${24+col*19}" y="${50+row*19}" width="14" height="14" rx="3" fill="${fill}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 205" width="100%">
  <rect width="820" height="205" rx="14" fill="${p.bg}" stroke="${p.border}"/>
  <text x="24" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">26-Week Contribution Matrix</text>
  ${cells}
  <line x1="540" y1="48" x2="540" y2="180" stroke="${p.border}"/>
  <text x="562" y="70" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">TOTAL CONTRIBUTIONS</text>
  <text x="562" y="92" fill="${p.text}" font-family="ui-monospace,monospace" font-size="18" font-weight="800">${data.streak.totalContributions}</text>
  <text x="562" y="122" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">CURRENT STREAK</text>
  <text x="562" y="144" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="18" font-weight="800">${data.streak.currentStreak} days</text>
  <text x="562" y="172" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">LONGEST: ${data.streak.longestStreak} days</text>
</svg>`;
}

function buildProjectCard(pr, mode) {
  const p = pal(mode);
  const tags = (pr.tags || []).slice(0, 3).map((t) => `#${t}`).join("  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 132" width="100%">
  <rect width="400" height="132" rx="12" fill="${p.panel}" stroke="${p.border}"/>
  <rect x="0" y="18" width="4" height="96" rx="2" fill="${esc(pr.color || p.gold)}"/>
  <text x="20" y="34" fill="${p.text}" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="800">${esc(pr.name)}</text>
  <text x="380" y="33" text-anchor="end" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">LAUNCH ↗</text>
  <text x="20" y="60" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11.5">${esc(pr.description.slice(0, 52))}</text>
  <text x="20" y="78" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11.5">${esc(pr.description.slice(52, 104))}</text>
  <text x="20" y="110" fill="${p.cyan}" font-family="ui-monospace,monospace" font-size="11" font-weight="600">${esc(tags)}</text>
  <text x="380" y="110" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">${esc(pr.language)}</text>
</svg>`;
}

function buildLinkCard(l, mode) {
  const p = pal(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 195 54" width="100%">
  <rect width="195" height="54" rx="10" fill="${p.panel}" stroke="${p.border}"/>
  <rect x="12" y="13" width="28" height="28" rx="7" fill="${p.gold}"/>
  <text x="26" y="31" text-anchor="middle" fill="#07080b" font-family="ui-monospace,monospace" font-size="11" font-weight="800">${esc(l.code)}</text>
  <text x="50" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">${esc(l.label)} ↗</text>
</svg>`;
}

function buildShowcaseBanner(mode) {
  const p = pal(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 68" width="100%">
  <rect width="820" height="68" rx="12" fill="${p.panel2}" stroke="${p.gold}">
    <animate attributeName="stroke-opacity" values="0.45;1;0.45" dur="2.8s" repeatCount="indefinite"/>
  </rect>
  <text x="24" y="30" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="13" font-weight="800">⚡ INTERACTIVE SCROLLABLE PROJECT SHOWCASE &amp; LIVE DEMOS</text>
  <text x="24" y="50" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11.5">Explore full animated cards, architecture breakdowns, and live deployments →</text>
  <text x="796" y="40" text-anchor="end" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="800">OPEN ↗</text>
</svg>`;
}

const projects = config.projects.slice(0, 4);
const links = config.links.slice(0, 4);

for (const mode of ["dark", "light"]) {
  await fs.writeFile(path.join(svgDir, `header-${mode}.svg`), buildHeader(mode));
  await fs.writeFile(path.join(svgDir, `about-${mode}.svg`), buildAbout(mode));
  await fs.writeFile(path.join(svgDir, `stack-${mode}.svg`), buildStack(mode));
  await fs.writeFile(path.join(svgDir, `stats-${mode}.svg`), buildStats(mode));
  await fs.writeFile(path.join(svgDir, `languages-${mode}.svg`), buildLanguages(mode));
  await fs.writeFile(path.join(svgDir, `streak-${mode}.svg`), buildStreak(mode));
  await fs.writeFile(path.join(svgDir, `banner-${mode}.svg`), buildShowcaseBanner(mode));
  for (let i = 0; i < projects.length; i++) {
    await fs.writeFile(path.join(svgDir, `project-${i}-${mode}.svg`), buildProjectCard(projects[i], mode));
  }
  for (let i = 0; i < links.length; i++) {
    await fs.writeFile(path.join(svgDir, `link-${i}-${mode}.svg`), buildLinkCard(links[i], mode));
  }
}

const pic = (name, alt) => `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/${name}-dark.svg"><img alt="${esc(alt)}" src="./profile/svg/${name}-light.svg"></picture>`;

const projectRows = [0, 2].map((start) => {
  const cols = [start, start + 1].filter((idx) => projects[idx]).map((idx) => {
    const pr = projects[idx];
    return `<td width="50%" align="center"><a href="${esc(pr.url)}">${pic(`project-${idx}`, pr.name)}</a></td>`;
  }).join("");
  return `<tr>${cols}</tr>`;
}).join("\n");

const linkCols = links.map((l, idx) => `<td width="25%" align="center"><a href="${esc(l.url)}">${pic(`link-${idx}`, l.label)}</a></td>`).join("");

const readme = `<div align="center">
<a href="${showcaseUrl}">${pic("header", "Boya Yashwanth Kumar")}</a>
${pic("about", "About")}
${pic("stack", "Tech Stack")}
<table><tr><td width="50%" align="center">${pic("stats", "Stats")}</td><td width="50%" align="center">${pic("languages", "Languages")}</td></tr></table>
${pic("streak", "Contribution Streak")}
<a href="${showcaseUrl}">${pic("banner", "Interactive Project Showcase")}</a>
<table>
${projectRows}
</table>
<table><tr>${linkCols}</tr></table>
</div>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme);

const htmlCards = config.projects.map((pr, idx) => `
  <article class="card reveal" style="--delay:${idx * 90}ms">
    <div class="card-top">
      <span class="lang-badge">${esc(pr.language)}</span>
      <span class="idx">0${idx + 1}</span>
    </div>
    <h3>${esc(pr.name)}</h3>
    <p>${esc(pr.description)}</p>
    <div class="tags">${(pr.tags || []).map((t) => `<span>#${esc(t)}</span>`).join("")}</div>
    <a class="btn" href="${esc(pr.url)}" target="_blank" rel="noopener">Launch Live Build ↗</a>
  </article>`).join("");

const htmlLinks = config.links.map((l) => `<a class="pill" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.code)}</strong> ${esc(l.label)} ↗</a>`).join("");

const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(config.fullName)} — AI Builder & Security Researcher</title>
<style>
  :root { --bg:#07080b; --panel:#0e1117; --border:#1f2737; --text:#f8fafc; --muted:#94a3b8; --gold:#f59e0b; --cyan:#38bdf8; }
  * { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  body { background:radial-gradient(circle at 15% 10%, #171207 0%, var(--bg) 45%); color:var(--text); font-family:system-ui,-apple-system,sans-serif; line-height:1.6; overflow-x:hidden; }
  .wrap { max-width:1040px; margin:0 auto; padding:48px 20px 80px; }
  .hero { border:1px solid var(--border); background:linear-gradient(145deg,#0f131b,#090b10); border-radius:20px; padding:36px; position:relative; overflow:hidden; box-shadow:0 24px 60px rgba(0,0,0,.55); }
  .status { display:inline-flex; align-items:center; gap:8px; font:700 12px ui-monospace,monospace; color:var(--gold); background:#17130a; border:1px solid #452c07; padding:6px 12px; border-radius:999px; margin-bottom:18px; }
  .dot { width:8px; height:8px; border-radius:50%; background:#22c55e; box-shadow:0 0 12px #22c55e; animation:pulse 1.8s infinite; }
  h1 { font-size:clamp(2rem,4.5vw,3.2rem); letter-spacing:-0.02em; margin-bottom:10px; }
  .sub { color:var(--gold); font:600 15px ui-monospace,monospace; margin-bottom:14px; }
  .bio { color:var(--muted); max-width:720px; font-size:15.5px; margin-bottom:24px; }
  .pills { display:flex; flex-wrap:wrap; gap:10px; }
  .pill { text-decoration:none; color:var(--text); background:#121722; border:1px solid var(--border); padding:9px 15px; border-radius:10px; font:600 13px ui-monospace,monospace; transition:.25s transform,.25s border-color; }
  .pill strong { color:var(--gold); margin-right:6px; }
  .pill:hover { transform:translateY(-2px); border-color:var(--gold); }
  .sec-title { margin:54px 0 22px; display:flex; justify-content:space-between; align-items:end; }
  .sec-title h2 { font-size:22px; }
  .sec-title span { font:600 12px ui-monospace,monospace; color:var(--muted); }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:20px; }
  .card { background:var(--panel); border:1px solid var(--border); border-radius:16px; padding:24px; display:flex; flex-direction:column; gap:12px; opacity:0; transform:translateY(26px); transition:opacity .65s ease var(--delay), transform .65s ease var(--delay), border-color .25s; }
  .card.in { opacity:1; transform:translateY(0); }
  .card:hover { border-color:var(--gold); transform:translateY(-4px); }
  .card-top { display:flex; justify-content:space-between; align-items:center; font:700 11px ui-monospace,monospace; }
  .lang-badge { color:var(--cyan); background:#0b1a26; padding:4px 9px; border-radius:6px; }
  .idx { color:var(--muted); }
  .card h3 { font-size:20px; }
  .card p { color:var(--muted); font-size:14px; flex:1; }
  .tags { display:flex; flex-wrap:wrap; gap:8px; font:600 11px ui-monospace,monospace; color:var(--gold); }
  .btn { margin-top:6px; text-align:center; text-decoration:none; background:linear-gradient(90deg,#d97706,#f59e0b); color:#07080b; font:800 13px ui-monospace,monospace; padding:11px 14px; border-radius:10px; transition:filter .2s; }
  .btn:hover { filter:brightness(1.1); }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.3} }
</style>
</head>
<body>
<main class="wrap">
  <section class="hero">
    <div class="status"><span class="dot"></span> SHIPPING FROM KALI LINUX · CORE i3 / 4GB RAM</div>
    <h1>${esc(config.fullName)}</h1>
    <div class="sub">${esc(config.role)}</div>
    <p class="bio">ZPHS alumnus proving execution beats hardware specs—building offline-first AI systems, safety copilots, deterministic business workflows, and security tools.</p>
    <div class="pills">${htmlLinks}</div>
  </section>
  <div class="sec-title"><h2>Featured Deployments</h2><span>SCROLL TO EXPLORE</span></div>
  <section class="grid">${htmlCards}</section>
</main>
<script>
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in"); });
  }, { threshold: 0.12 });
  document.querySelectorAll(".card").forEach((el) => io.observe(el));
</script>
</body>
</html>`;

await fs.writeFile(path.join(docsDir, "index.html"), indexHtml);
console.log("Built obsidian-gold SVGs, clickable README.md, and scrollable docs/index.html");
