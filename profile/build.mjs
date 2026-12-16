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
  ? {
      bg: "#050608",
      surface: "#0b0e14",
      surface2: "#111622",
      border: "#1e2636",
      text: "#f8fafc",
      muted: "#94a3b8",
      gold: "#fbbf24",
      goldDeep: "#b45309",
      cyan: "#38bdf8",
      sq0: "#10141d",
      sq1: "#451a03",
      sq2: "#92400e",
      sq3: "#d97706",
      sq4: "#fbbf24"
    }
  : {
      bg: "#ffffff",
      surface: "#f8fafc",
      surface2: "#f1f5f9",
      border: "#cbd5e1",
      text: "#090d16",
      muted: "#475569",
      gold: "#d97706",
      goldDeep: "#92400e",
      cyan: "#0284c7",
      sq0: "#e2e8f0",
      sq1: "#fde68a",
      sq2: "#fcd34d",
      sq3: "#f59e0b",
      sq4: "#b45309"
    };

function buildHero(mode) {
  const p = pal(mode);
  const avatarNode = avatarDataUri
    ? `<clipPath id="heroAv"><rect x="36" y="38" width="168" height="168" rx="24"/></clipPath>
       <image href="${avatarDataUri}" x="36" y="38" width="168" height="168" preserveAspectRatio="xMidYMid slice" clip-path="url(#heroAv)"/>`
    : `<rect x="36" y="38" width="168" height="168" rx="24" fill="${p.surface2}"/>
       <text x="120" y="134" text-anchor="middle" fill="${p.gold}" font-family="system-ui,sans-serif" font-size="44" font-weight="900">BYK</text>`;

  const metrics = [
    { k: "CONTRIBUTIONS", v: String(data.streak.totalContributions) },
    { k: "COMMITS", v: String(data.stats.commits) },
    { k: "STREAK", v: `${data.streak.currentStreak}d` },
    { k: "REPOS", v: String(data.stats.repos) }
  ];

  const metricPills = metrics.map((m, i) => {
    const x = 36 + i * 192;
    return `<rect x="${x}" y="232" width="178" height="58" rx="12" fill="${p.surface}" stroke="${p.border}"/>
      <text x="${x + 16}" y="254" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="10" font-weight="700" letter-spacing="1">${m.k}</text>
      <text x="${x + 16}" y="278" fill="${i === 2 ? p.gold : p.text}" font-family="system-ui,sans-serif" font-size="20" font-weight="800">${m.v}</text>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 316" width="100%">
  <defs>
    <radialGradient id="amberGlow" cx="18%" cy="15%" r="65%">
      <stop offset="0%" stop-color="${p.gold}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cyanGlow" cx="88%" cy="85%" r="55%">
      <stop offset="0%" stop-color="${p.cyan}" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="${p.bg}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="goldEdge" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.gold}"/>
      <stop offset="50%" stop-color="${p.cyan}"/>
      <stop offset="100%" stop-color="${p.gold}"/>
    </linearGradient>
    <linearGradient id="ctaFill" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#f59e0b"/>
      <stop offset="100%" stop-color="#fbbf24"/>
    </linearGradient>
  </defs>

  <rect width="820" height="316" rx="18" fill="${p.bg}" stroke="${p.border}"/>
  <rect width="820" height="316" rx="18" fill="url(#amberGlow)"/>
  <rect width="820" height="316" rx="18" fill="url(#cyanGlow)"/>

  <rect x="32" y="34" width="176" height="176" rx="26" fill="none" stroke="url(#goldEdge)" stroke-width="2.2">
    <animate attributeName="stroke-opacity" values="0.5;1;0.5" dur="3.2s" repeatCount="indefinite"/>
  </rect>
  ${avatarNode}

  <rect x="232" y="36" width="272" height="26" rx="13" fill="${p.surface2}" stroke="${p.border}"/>
  <circle cx="248" cy="49" r="4.5" fill="#22c55e">
    <animate attributeName="opacity" values="1;0.25;1" dur="1.6s" repeatCount="indefinite"/>
  </circle>
  <text x="261" y="53" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700" letter-spacing="0.6">KALI LINUX · CORE i3 · 4GB RAM</text>

  <text x="784" y="53" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11.5">📍 ${esc(config.location)}</text>

  <text x="232" y="106" fill="${p.text}" font-family="system-ui,-apple-system,sans-serif" font-size="36" font-weight="900" letter-spacing="-0.6">${esc(config.fullName)}</text>
  <text x="232" y="134" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="13.5" font-weight="700">AI Builder &amp; Security Researcher · Google Student Ambassador</text>
  <text x="232" y="158" fill="${p.muted}" font-family="system-ui,sans-serif" font-size="13.5">ZPHS alumnus building offline-first AI systems, vision copilots &amp; security tools.</text>

  <rect x="232" y="174" width="322" height="34" rx="10" fill="url(#ctaFill)"/>
  <text x="393" y="195" text-anchor="middle" fill="#050608" font-family="ui-monospace,monospace" font-size="12" font-weight="900" letter-spacing="0.5">OPEN INTERACTIVE 3D SHOWCASE ↗</text>

  <rect x="566" y="174" width="218" height="34" rx="10" fill="${p.surface2}" stroke="${p.border}"/>
  <text x="675" y="195" text-anchor="middle" fill="${p.text}" font-family="ui-monospace,monospace" font-size="11.5" font-weight="700">EXECUTION &gt; HARDWARE</text>

  ${metricPills}
</svg>`;
}

function buildTelemetry(mode) {
  const p = pal(mode);
  const langs = data.languages.slice(0, 4);
  let barX = 24;
  const barSegs = langs.map((l) => {
    const w = Math.max(10, Math.round((l.pct / 100) * 356));
    const el = `<rect x="${barX}" y="54" width="${w}" height="12" rx="3" fill="${l.color}"/>`;
    barX += w + 2;
    return el;
  }).join("");

  const langLegend = langs.map((l, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 24 + col * 185, y = 88 + row * 24;
    return `<circle cx="${x + 5}" cy="${y - 4}" r="4.5" fill="${l.color}"/>
      <text x="${x + 16}" y="${y}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="11.5">${esc(l.name)} <tspan fill="${p.muted}">${l.pct}%</tspan></text>`;
  }).join("");

  const commits = config.aboutCommits.slice(0, 3).map((c, i) => {
    const y = 62 + i * 32;
    return `<circle cx="430" cy="${y - 4}" r="4" fill="${i === 0 ? p.gold : p.cyan}"/>
      <text x="444" y="${y}" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">${esc(c.hash)}</text>
      <text x="502" y="${y}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="11.5">${esc(c.msg.slice(0, 38))}</text>`;
  }).join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 154" width="100%">
  <rect width="820" height="154" rx="16" fill="${p.bg}" stroke="${p.border}"/>
  <text x="24" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="12.5" font-weight="800">LANGUAGE TELEMETRY</text>
  ${barSegs}
  ${langLegend}
  <line x1="406" y1="22" x2="406" y2="132" stroke="${p.border}"/>
  <text x="426" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="12.5" font-weight="800">RECENT SHIP LOG</text>
  ${commits}
</svg>`;
}

function buildProjectCard(pr, index, mode) {
  const p = pal(mode);
  const tags = (pr.tags || []).slice(0, 3).map((t) => `#${t}`).join("  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 144" width="100%">
  <defs>
    <radialGradient id="cardGlow${index}" cx="92%" cy="12%" r="60%">
      <stop offset="0%" stop-color="${esc(pr.color || p.gold)}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${p.surface}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="144" rx="14" fill="${p.surface}" stroke="${p.border}"/>
  <rect width="400" height="144" rx="14" fill="url(#cardGlow${index})"/>
  <rect x="20" y="20" width="64" height="22" rx="6" fill="${p.surface2}" stroke="${p.border}"/>
  <text x="52" y="34" text-anchor="middle" fill="${p.cyan}" font-family="ui-monospace,monospace" font-size="10.5" font-weight="700">${esc(pr.language)}</text>
  <text x="380" y="35" text-anchor="end" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="800">LIVE DEMO ↗</text>
  <text x="20" y="68" fill="${p.text}" font-family="system-ui,sans-serif" font-size="20" font-weight="800">${esc(pr.name)}</text>
  <text x="20" y="92" fill="${p.muted}" font-family="system-ui,sans-serif" font-size="12.5">${esc(pr.description.slice(0, 56))}</text>
  <text x="20" y="122" fill="${p.gold}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">${esc(tags)}</text>
</svg>`;
}

function buildLinkCard(l, mode) {
  const p = pal(mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 195 54" width="100%">
  <rect width="195" height="54" rx="12" fill="${p.surface}" stroke="${p.border}"/>
  <rect x="12" y="13" width="28" height="28" rx="8" fill="${p.gold}"/>
  <text x="26" y="31" text-anchor="middle" fill="#050608" font-family="ui-monospace,monospace" font-size="11" font-weight="900">${esc(l.code)}</text>
  <text x="50" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">${esc(l.label)} ↗</text>
</svg>`;
}

const projects = config.projects.slice(0, 4);
const links = config.links.slice(0, 4);

for (const mode of ["dark", "light"]) {
  await fs.writeFile(path.join(svgDir, `hero-${mode}.svg`), buildHero(mode));
  await fs.writeFile(path.join(svgDir, `telemetry-${mode}.svg`), buildTelemetry(mode));
  for (let i = 0; i < projects.length; i++) {
    await fs.writeFile(path.join(svgDir, `project-${i}-${mode}.svg`), buildProjectCard(projects[i], i, mode));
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
<a href="${showcaseUrl}">${pic("hero", "Boya Yashwanth Kumar")}</a>
<table>
${projectRows}
</table>
${pic("telemetry", "Language Telemetry & Recent Ship Log")}
<table><tr>${linkCols}</tr></table>
</div>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme);

const htmlCards = config.projects.map((pr, idx) => `
  <article class="card reveal" data-lang="${esc(pr.language)}" style="--delay:${idx * 80}ms;--accent:${esc(pr.color || "#fbbf24")}">
    <div class="card-glow"></div>
    <div class="card-top">
      <span class="lang-badge">${esc(pr.language)}</span>
      <span class="idx">BUILD // 0${idx + 1}</span>
    </div>
    <h3>${esc(pr.name)}</h3>
    <p>${esc(pr.description)}</p>
    <div class="tags">${(pr.tags || []).map((t) => `<span>#${esc(t)}</span>`).join("")}</div>
    <a class="btn" href="${esc(pr.url)}" target="_blank" rel="noopener">Launch Live Deployment ↗</a>
  </article>`).join("");

const htmlCommits = config.aboutCommits.map((c) => `
  <div class="log-item">
    <span class="hash">${esc(c.hash)}</span>
    <span class="msg">${esc(c.msg)}</span>
    <span class="when">${esc(c.when)}</span>
  </div>`).join("");

const htmlStack = config.stack.map((s) => `<span class="chip">${esc(s)}</span>`).join("");
const htmlLinks = config.links.map((l) => `<a class="pill" href="${esc(l.url)}" target="_blank" rel="noopener"><strong>${esc(l.code)}</strong> ${esc(l.label)} ↗</a>`).join("");

const indexHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(config.fullName)} — AI Builder & Security Researcher</title>
<style>
  :root {
    --bg:#050608;
    --panel:#0b0e14;
    --panel2:#111622;
    --border:#1e2636;
    --text:#f8fafc;
    --muted:#94a3b8;
    --gold:#fbbf24;
    --gold2:#f59e0b;
    --cyan:#38bdf8;
  }
  * { box-sizing:border-box; margin:0; padding:0; }
  html { scroll-behavior:smooth; }
  body {
    background:
      radial-gradient(circle at 12% 8%, rgba(251,191,36,0.16), transparent 38%),
      radial-gradient(circle at 88% 18%, rgba(56,189,248,0.12), transparent 40%),
      var(--bg);
    color:var(--text);
    font-family:system-ui,-apple-system,sans-serif;
    line-height:1.6;
    overflow-x:hidden;
  }
  .grid-bg {
    position:fixed; inset:0; pointer-events:none; z-index:0;
    background-image:linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px),
                     linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px);
    background-size:48px 48px;
    mask-image:radial-gradient(circle at 50% 25%, black 35%, transparent 85%);
  }
  .wrap { position:relative; z-index:1; max-width:1100px; margin:0 auto; padding:36px 20px 96px; }
  nav {
    display:flex; justify-content:space-between; align-items:center;
    padding:14px 20px; margin-bottom:28px;
    background:rgba(11,14,20,0.75); backdrop-filter:blur(14px);
    border:1px solid var(--border); border-radius:14px;
    position:sticky; top:14px; z-index:20;
  }
  .brand { font:800 13px ui-monospace,monospace; color:var(--gold); letter-spacing:1px; }
  .nav-links { display:flex; gap:18px; }
  .nav-links a { color:var(--muted); text-decoration:none; font:600 12px ui-monospace,monospace; transition:.2s color; }
  .nav-links a:hover { color:var(--text); }
  .hero {
    border:1px solid var(--border);
    background:linear-gradient(155deg, rgba(17,22,34,0.92), rgba(7,9,13,0.96));
    border-radius:24px; padding:42px;
    box-shadow:0 30px 80px rgba(0,0,0,0.65);
    position:relative; overflow:hidden;
  }
  .hero::after {
    content:""; position:absolute; inset:-1px; border-radius:24px; padding:1px;
    background:linear-gradient(120deg, rgba(251,191,36,0.5), rgba(56,189,248,0.2), transparent 65%);
    -webkit-mask:linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite:xor; mask-composite:exclude; pointer-events:none;
  }
  .status {
    display:inline-flex; align-items:center; gap:9px;
    font:700 11.5px ui-monospace,monospace; color:var(--gold);
    background:rgba(251,191,36,0.08); border:1px solid rgba(251,191,36,0.3);
    padding:7px 14px; border-radius:999px; margin-bottom:20px;
  }
  .dot { width:8px; height:8px; border-radius:50%; background:#22c55e; box-shadow:0 0 12px #22c55e; animation:pulse 1.6s infinite; }
  h1 {
    font-size:clamp(2.3rem,5vw,3.8rem); font-weight:900; letter-spacing:-0.03em; line-height:1.08;
    background:linear-gradient(180deg, #ffffff 30%, #cbd5e1 100%);
    -webkit-background-clip:text; -webkit-text-fill-color:transparent;
    margin-bottom:12px;
  }
  .sub { color:var(--gold); font:700 15px ui-monospace,monospace; margin-bottom:16px; }
  .bio { color:var(--muted); max-width:740px; font-size:16px; margin-bottom:28px; }
  .metrics { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:14px; margin-bottom:28px; }
  .m-box { background:var(--panel); border:1px solid var(--border); border-radius:14px; padding:16px 18px; }
  .m-box span { display:block; font:700 10.5px ui-monospace,monospace; color:var(--muted); letter-spacing:1px; }
  .m-box strong { font-size:26px; font-weight:900; color:var(--text); }
  .m-box strong.gold { color:var(--gold); }
  .pills { display:flex; flex-wrap:wrap; gap:10px; }
  .pill {
    text-decoration:none; color:var(--text); background:var(--panel2);
    border:1px solid var(--border); padding:10px 16px; border-radius:11px;
    font:700 12.5px ui-monospace,monospace; transition:.22s transform,.22s border-color,.22s background;
  }
  .pill strong { color:var(--gold); margin-right:6px; }
  .pill:hover { transform:translateY(-2px); border-color:var(--gold); background:#161d2c; }
  .sec-head {
    margin:64px 0 24px; display:flex; flex-wrap:wrap; gap:14px;
    justify-content:space-between; align-items:center;
  }
  .sec-head h2 { font-size:24px; font-weight:800; letter-spacing:-0.02em; }
  .filters { display:flex; gap:8px; flex-wrap:wrap; }
  .f-btn {
    background:var(--panel); color:var(--muted); border:1px solid var(--border);
    padding:7px 13px; border-radius:9px; font:700 11.5px ui-monospace,monospace;
    cursor:pointer; transition:.2s;
  }
  .f-btn.active, .f-btn:hover { color:#050608; background:var(--gold); border-color:var(--gold); }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:22px; }
  .card {
    position:relative; overflow:hidden;
    background:linear-gradient(160deg, var(--panel2), var(--panel));
    border:1px solid var(--border); border-radius:18px; padding:26px;
    display:flex; flex-direction:column; gap:14px;
    opacity:0; transform:translateY(28px);
    transition:opacity .65s ease var(--delay), transform .65s ease var(--delay), border-color .25s, box-shadow .25s;
    transform-style:preserve-3d;
  }
  .card.in { opacity:1; transform:translateY(0); }
  .card:hover { border-color:var(--accent); box-shadow:0 20px 50px rgba(0,0,0,0.55); }
  .card-glow {
    position:absolute; inset:0; pointer-events:none;
    background:radial-gradient(circle at var(--mx,80%) var(--my,20%), color-mix(in srgb, var(--accent) 22%, transparent), transparent 55%);
    opacity:0; transition:opacity .3s;
  }
  .card:hover .card-glow { opacity:1; }
  .card-top { display:flex; justify-content:space-between; align-items:center; font:700 11px ui-monospace,monospace; }
  .lang-badge { color:var(--cyan); background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.25); padding:4px 10px; border-radius:7px; }
  .idx { color:var(--muted); }
  .card h3 { font-size:22px; font-weight:800; }
  .card p { color:var(--muted); font-size:14.5px; flex:1; }
  .tags { display:flex; flex-wrap:wrap; gap:8px; font:700 11px ui-monospace,monospace; color:var(--gold); }
  .btn {
    margin-top:6px; text-align:center; text-decoration:none;
    background:linear-gradient(90deg, var(--gold2), var(--gold));
    color:#050608; font:900 12.5px ui-monospace,monospace;
    padding:12px 16px; border-radius:11px; transition:transform .2s, filter .2s;
  }
  .btn:hover { filter:brightness(1.08); transform:translateY(-1px); }
  .split { display:grid; grid-template-columns:1.2fr 1fr; gap:22px; margin-top:56px; }
  @media (max-width:820px) { .split { grid-template-columns:1fr; } .hero { padding:26px; } }
  .box { background:var(--panel); border:1px solid var(--border); border-radius:18px; padding:24px; }
  .box h3 { font:800 14px ui-monospace,monospace; color:var(--gold); margin-bottom:16px; letter-spacing:0.6px; }
  .log-item { display:flex; gap:12px; align-items:baseline; padding:10px 0; border-bottom:1px solid rgba(30,38,54,0.7); font:12.5px ui-monospace,monospace; }
  .log-item:last-child { border-bottom:none; }
  .hash { color:var(--gold); font-weight:800; }
  .msg { color:var(--text); flex:1; }
  .when { color:var(--muted); font-size:11px; }
  .chips { display:flex; flex-wrap:wrap; gap:9px; }
  .chip { background:var(--panel2); border:1px solid var(--border); color:var(--text); padding:7px 12px; border-radius:9px; font:600 12px ui-monospace,monospace; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.25} }
</style>
</head>
<body>
<div class="grid-bg"></div>
<main class="wrap">
  <nav>
    <div class="brand">STARROCK7205 // PORTFOLIO</div>
    <div class="nav-links">
      <a href="#projects">DEPLOYMENTS</a>
      <a href="#telemetry">SHIP LOG</a>
      <a href="https://github.com/starrock7205-pixel" target="_blank" rel="noopener">GITHUB ↗</a>
    </div>
  </nav>

  <section class="hero">
    <div class="status"><span class="dot"></span> LIVE FROM KALI LINUX · INTEL CORE i3 · 4GB RAM</div>
    <h1>${esc(config.fullName)}</h1>
    <div class="sub">${esc(config.role)}</div>
    <p class="bio">ZPHS alumnus proving execution beats hardware specs—shipping offline-first AI workspaces, vision safety copilots, deterministic JSON workflows, and security tools.</p>
    <div class="metrics">
      <div class="m-box"><span>CONTRIBUTIONS</span><strong>${data.streak.totalContributions}</strong></div>
      <div class="m-box"><span>COMMITS</span><strong>${data.stats.commits}</strong></div>
      <div class="m-box"><span>ACTIVE STREAK</span><strong class="gold">${data.streak.currentStreak} days</strong></div>
      <div class="m-box"><span>PUBLIC REPOS</span><strong>${data.stats.repos}</strong></div>
    </div>
    <div class="pills">${htmlLinks}</div>
  </section>

  <div id="projects" class="sec-head">
    <h2>Featured Deployments</h2>
    <div class="filters">
      <button class="f-btn active" data-filter="ALL">ALL BUILDS</button>
      <button class="f-btn" data-filter="JavaScript">JAVASCRIPT</button>
      <button class="f-btn" data-filter="Python">PYTHON</button>
    </div>
  </div>
  <section class="grid" id="projectGrid">${htmlCards}</section>

  <section id="telemetry" class="split">
    <div class="box">
      <h3>$ git log --oneline (SHIP HISTORY)</h3>
      ${htmlCommits}
    </div>
    <div class="box">
      <h3>$ arsenal --low-memory-stack</h3>
      <div class="chips">${htmlStack}</div>
    </div>
  </section>
</main>
<script>
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("in"); });
  }, { threshold: 0.12 });
  document.querySelectorAll(".card").forEach((el) => io.observe(el));

  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty("--mx", x + "%");
      card.style.setProperty("--my", y + "%");
      const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
      const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
      card.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-4px)";
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });

  document.querySelectorAll(".f-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".f-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const f = btn.dataset.filter;
      document.querySelectorAll(".card").forEach((c) => {
        c.style.display = (f === "ALL" || c.dataset.lang === f) ? "flex" : "none";
      });
    });
  });
</script>
</body>
</html>`;

await fs.writeFile(path.join(docsDir, "index.html"), indexHtml);
console.log("Built flagship hero SVG, compact README.md, and interactive 3D showcase");
