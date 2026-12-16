import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";

const rootDir = path.resolve(process.cwd());
const config = JSON.parse(await fs.readFile(path.join(rootDir, "profile/config.json"), "utf8"));
const svgDir = path.join(rootDir, "profile/svg");
let data;
try {
  data = JSON.parse(await fs.readFile(path.join(rootDir, "profile/data/github.json"), "utf8"));
} catch {
  data = {
    isSample: true,
    stats: { commits: 148, prs: 19, issues: 11, stars: 24, repos: 16 },
    streak: {
      totalContributions: 412,
      currentStreak: 9,
      longestStreak: 27,
      longestStart: "2026-09-12",
      longestEnd: "2026-10-08",
      days: Array.from({ length: 364 }, (_, i) => ({ date: "2026-01-01", count: i % 3, level: i % 5 }))
    },
    languages: [
      { name: "Python", pct: 38, color: "#3776AB" },
      { name: "JavaScript", pct: 34, color: "#F7DF1E" },
      { name: "HTML/CSS", pct: 18, color: "#E34F26" },
      { name: "Shell", pct: 10, color: "#4EAA25" }
    ]
  };
}

await fs.mkdir(svgDir, { recursive: true });
const esc = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function getAvatar40x40() {
  const avatarPath = path.join(rootDir, "profile/avatar.jpg");
  try {
    const py = "import sys; from PIL import Image; im=Image.open(sys.argv[1]).convert('L').resize((40,40)); print(','.join(str(min(4,max(0,int(v/52)))) for v in im.getdata()))";
    const out = execFileSync("python3", ["-c", py, avatarPath], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
    const arr = out.split(",").map(Number);
    if (arr.length === 1600 && arr.every((n) => !Number.isNaN(n))) return arr;
  } catch {}
  return Array.from({ length: 1600 }, (_, i) => {
    const x = i % 40, y = Math.floor(i / 40);
    const d = Math.hypot((x - 19.5) / 11, (y - 18.5) / 13);
    return d < 0.72 ? 4 : d < 1.05 ? 3 : (x + y) % 5 === 0 ? 2 : 1;
  });
}

const FONT = {
  A: ["01110","10001","10001","11111","10001","10001","10001"],
  H: ["10001","10001","10001","11111","10001","10001","10001"],
  N: ["10001","11001","10101","10011","10001","10001","10001"],
  S: ["01111","10000","10000","01110","00001","00001","11110"],
  T: ["11111","00100","00100","00100","00100","00100","00100"],
  W: ["10001","10001","10001","10101","10101","11011","10001"],
  Y: ["10001","10001","01010","00100","00100","00100","00100"]
};

const pal = (m) => m === "dark"
  ? { bg: "#090b0f", panel: "#10141c", border: "#1f2733", text: "#f9fafb", muted: "#9ca3af", sq0: "#161b22", sq1: "#450a0a", sq2: "#7f1d1d", sq3: "#dc2626", sq4: "#ef4444", accent: "#ef4444" }
  : { bg: "#ffffff", panel: "#f8fafc", border: "#e2e8f0", text: "#0f172a", muted: "#475569", sq0: "#ebedf0", sq1: "#fecaca", sq2: "#f87171", sq3: "#ef4444", sq4: "#b91c1c", accent: "#dc2626" };

function buildHeader(mode) {
  const p = pal(mode), av = getAvatar40x40();
  let avSvg = "";
  for (let i = 0; i < 1600; i++) {
    const x = 24 + (i % 40) * 6, y = 24 + Math.floor(i / 40) * 6, lv = av[i];
    const fill = [p.sq0, p.sq1, p.sq2, p.sq3, p.sq4][lv] || p.accent;
    avSvg += `<rect x="${x}" y="${y}" width="5" height="5" rx="1" fill="${fill}" opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.3s" begin="${(((i%40)+Math.floor(i/40))*0.014).toFixed(2)}s" fill="freeze"/></rect>`;
  }
  const chars = config.shortName.toUpperCase().slice(0, 8).split("");
  let nameSvg = "";
  chars.forEach((ch, idx) => {
    const pat = FONT[ch] || FONT.A;
    const lx = 285 + idx * 65;
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
      const on = pat[r][c] === "1";
      const rx = lx + c * 11, ry = 36 + r * 11;
      const d = (0.35 + idx * 0.1 + c * 0.03).toFixed(2);
      nameSvg += on
        ? `<rect x="${rx}" y="${ry}" width="9" height="9" rx="2" fill="${p.accent}" opacity="0.2"><animate attributeName="opacity" values="0.2;1;1;0.2" keyTimes="0;0.15;0.88;1" dur="7s" begin="${d}s" repeatCount="indefinite"/></rect>`
        : `<rect x="${rx}" y="${ry}" width="9" height="9" rx="2" fill="${p.sq0}" opacity="0.65"/>`;
    }
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 285" width="100%">
  <rect width="820" height="285" rx="12" fill="${p.bg}" stroke="${p.border}"/>
  ${avSvg}${nameSvg}
  <text x="285" y="148" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">${esc(config.role)}</text>
  <text x="285" y="174" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="13">${esc(config.fullName)} · ${esc(config.location)}</text>
</svg>`;
}

function buildAbout(mode) {
  const p = pal(mode);
  const rows = config.aboutCommits.slice(0, 4).map((c, i) => {
    const y = 66 + i * 42;
    return `<g opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.35s" begin="${(i*0.4).toFixed(2)}s" fill="freeze"/><circle cx="48" cy="${y-4}" r="5" fill="${p.accent}"/><text x="68" y="${y}" fill="${p.accent}" font-family="ui-monospace,monospace" font-size="12">${esc(c.hash)}</text><text x="136" y="${y}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13">${esc(c.msg)}</text><text x="795" y="${y}" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="12">${esc(c.when)}</text></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 245" width="100%"><rect width="820" height="245" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="24" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">$ git log --oneline (HEAD -&gt; main)</text><line x1="48" y1="54" x2="48" y2="205" stroke="${p.accent}" stroke-width="2" stroke-dasharray="160" stroke-dashoffset="160"><animate attributeName="stroke-dashoffset" from="160" to="0" dur="1.3s" fill="freeze"/></line>${rows}</svg>`;
}

function buildStack(mode) {
  const p = pal(mode);
  const tiles = config.stack.slice(0, 16).map((t, i) => {
    const x = 24 + (i % 8) * 97, y = 52 + Math.floor(i / 8) * 82;
    return `<g transform="translate(${x},${y})" opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.3s" begin="${(i*0.07).toFixed(2)}s" fill="freeze"/><rect width="88" height="68" rx="8" fill="${p.panel}" stroke="${p.border}"/><rect x="32" y="10" width="24" height="24" rx="5" fill="${p.accent}"/><text x="44" y="26" text-anchor="middle" fill="#fff" font-family="ui-monospace,monospace" font-size="10" font-weight="700">${esc(t.slice(0,2).toUpperCase())}</text><text x="44" y="52" text-anchor="middle" fill="${p.text}" font-family="ui-monospace,monospace" font-size="10">${esc(t)}</text></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 225" width="100%"><rect width="820" height="225" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="24" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">$ stack --grid 8x2</text>${tiles}</svg>`;
}

function buildStats(mode) {
  const p = pal(mode);
  const items = [["Commits", data.stats.commits], ["PRs", data.stats.prs], ["Issues", data.stats.issues], ["Stars", data.stats.stars], ["Repos", data.stats.repos]];
  const towers = items.map(([lbl, val], idx) => {
    const x = 36 + idx * 72, h = Math.max(1, Math.min(8, Math.round(Math.log10(Math.max(1, val) + 1) * 5)));
    let blocks = "";
    for (let b = 0; b < h; b++) blocks += `<rect x="${x+10}" y="${185-b*14}" width="24" height="10" rx="2" fill="${p.accent}" opacity="0"><animate attributeName="opacity" from="0" to="1" dur="0.25s" begin="${(idx*0.1+b*0.05).toFixed(2)}s" fill="freeze"/></rect>`;
    return `${blocks}<text x="${x+22}" y="${185-h*14-6}" text-anchor="middle" fill="${p.text}" font-family="ui-monospace,monospace" font-size="11" font-weight="700">${val}</text><text x="${x+22}" y="212" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="10">${lbl}</text>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 235" width="100%"><rect width="410" height="235" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="20" y="30" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">Stats (log towers)</text>${towers}</svg>`;
}

function buildLanguages(mode) {
  const p = pal(mode), langs = data.languages.slice(0, 4), cells = [];
  for (const l of langs) for (let i = 0; i < l.pct; i++) if (cells.length < 100) cells.push(l);
  while (cells.length < 100) cells.push({ name: "Other", pct: 0, color: p.sq0 });
  const grid = cells.map((c, i) => `<rect x="${24+(i%10)*17}" y="${48+Math.floor(i/10)*17}" width="13" height="13" rx="2" fill="${c.color}" opacity="0.15"><animate attributeName="opacity" from="0.15" to="1" dur="0.2s" begin="${(i*0.015).toFixed(2)}s" fill="freeze"/></rect>`).join("");
  const leg = langs.map((l, i) => `<rect x="215" y="${46+i*34}" width="12" height="12" rx="2" fill="${l.color}"/><text x="235" y="${56+i*34}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="12">${esc(l.name)} (${l.pct}%)</text>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 410 235" width="100%"><rect width="410" height="235" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="20" y="30" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">Languages (100 squares)</text>${grid}${leg}</svg>`;
}

function buildStreak(mode) {
  const p = pal(mode), days = data.streak.days.slice(-364);
  let sq = "";
  for (let i = 0; i < Math.min(days.length, 364); i++) {
    const col = Math.floor(i / 7), row = i % 7, lv = days[i].level ?? 0;
    const base = [p.sq0, p.sq1, p.sq2, p.sq3, p.sq4][lv] || p.sq0;
    const hi = days[i].count > 0 && i >= days.length - Math.min(days.length, data.streak.longestStreak);
    sq += `<rect x="${22+col*10}" y="${48+row*10}" width="7" height="7" rx="1.5" fill="${hi ? p.accent : base}" opacity="0.2"><animate attributeName="opacity" from="0.2" to="1" dur="0.25s" begin="${(i*0.004).toFixed(2)}s" fill="freeze"/></rect>`;
  }
  const badge = data.isSample ? `<rect x="705" y="14" width="92" height="22" rx="4" fill="${p.panel}" stroke="${p.border}"/><text x="751" y="29" text-anchor="middle" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">Sample data</text>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 220" width="100%"><rect width="820" height="220" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="22" y="30" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">Contribution Streak</text>${badge}${sq}<line x1="570" y1="48" x2="570" y2="188" stroke="${p.border}"/><text x="588" y="68" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">Total Contributions</text><text x="588" y="86" fill="${p.text}" font-family="ui-monospace,monospace" font-size="15" font-weight="700">${data.streak.totalContributions}</text><text x="588" y="114" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">Current Streak</text><text x="588" y="132" fill="${p.accent}" font-family="ui-monospace,monospace" font-size="15" font-weight="700">${data.streak.currentStreak} days</text><text x="588" y="160" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">Longest (${esc(data.streak.longestStart)} → ${esc(data.streak.longestEnd)})</text><text x="588" y="178" fill="${p.text}" font-family="ui-monospace,monospace" font-size="15" font-weight="700">${data.streak.longestStreak} days</text></svg>`;
}

function buildProjects(mode) {
  const p = pal(mode);
  const cards = config.projects.slice(0, 4).map((pr, i) => {
    const x = 20 + (i % 2) * 396, y = 52 + Math.floor(i / 2) * 112;
    return `<a href="${esc(pr.url)}" target="_blank"><rect x="${x}" y="${y}" width="384" height="98" rx="10" fill="${p.panel}" stroke="${p.border}"/><circle cx="${x+20}" cy="${y+24}" r="5" fill="${esc(pr.color || p.accent)}"/><text x="${x+34}" y="${y+28}" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">${esc(pr.name)}</text><text x="${x+368}" y="${y+28}" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">${esc(pr.language)}</text><text x="${x+16}" y="${y+52}" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="11">${esc(pr.description.slice(0, 50))}</text><text x="${x+16}" y="${y+78}" fill="${p.accent}" font-family="ui-monospace,monospace" font-size="11">${esc((pr.tags||[]).slice(0,3).map(t=>"#"+t).join(" "))}</text></a>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 286" width="100%"><rect width="820" height="286" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="20" y="32" fill="${p.text}" font-family="ui-monospace,monospace" font-size="14" font-weight="700">Featured Builds</text>${cards}</svg>`;
}

function buildLinks(mode) {
  const p = pal(mode);
  const btns = config.links.slice(0, 4).map((l, i) => {
    const x = 20 + i * 198;
    return `<a href="${esc(l.url)}" target="_blank"><rect x="${x}" y="18" width="186" height="44" rx="8" fill="${p.panel}" stroke="${p.border}"/><rect x="${x+12}" y="28" width="24" height="24" rx="5" fill="${p.accent}"/><text x="${x+24}" y="44" text-anchor="middle" fill="#fff" font-family="ui-monospace,monospace" font-size="10" font-weight="700">${esc(l.code)}</text><text x="${x+46}" y="44" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13">${esc(l.label)}</text></a>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 80" width="100%">${btns}</svg>`;
}

function buildFooter(mode) {
  const p = pal(mode);
  let bar = "";
  for (let i = 0; i < 20; i++) bar += `<rect x="${225+i*14}" y="22" width="10" height="14" rx="2" fill="${p.accent}" opacity="0.15"><animate attributeName="opacity" from="0.15" to="1" dur="0.2s" begin="${(0.3+i*0.05).toFixed(2)}s" fill="freeze"/></rect>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 62" width="100%"><rect width="820" height="62" rx="12" fill="${p.bg}" stroke="${p.border}"/><text x="20" y="34" fill="${p.text}" font-family="ui-monospace,monospace" font-size="13" font-weight="700">$ git push origin main</text>${bar}<text x="800" y="34" text-anchor="end" fill="${p.muted}" font-family="ui-monospace,monospace" font-size="12">Everything up-to-date</text></svg>`;
}

for (const mode of ["dark", "light"]) {
  await fs.writeFile(path.join(svgDir, `header-${mode}.svg`), buildHeader(mode));
  await fs.writeFile(path.join(svgDir, `about-${mode}.svg`), buildAbout(mode));
  await fs.writeFile(path.join(svgDir, `stack-${mode}.svg`), buildStack(mode));
  await fs.writeFile(path.join(svgDir, `stats-${mode}.svg`), buildStats(mode));
  await fs.writeFile(path.join(svgDir, `languages-${mode}.svg`), buildLanguages(mode));
  await fs.writeFile(path.join(svgDir, `streak-${mode}.svg`), buildStreak(mode));
  await fs.writeFile(path.join(svgDir, `projects-${mode}.svg`), buildProjects(mode));
  await fs.writeFile(path.join(svgDir, `links-${mode}.svg`), buildLinks(mode));
  await fs.writeFile(path.join(svgDir, `footer-${mode}.svg`), buildFooter(mode));
}

const readme = `<div align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/header-dark.svg"><img alt="Header" src="./profile/svg/header-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/about-dark.svg"><img alt="About" src="./profile/svg/about-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/stack-dark.svg"><img alt="Stack" src="./profile/svg/stack-light.svg"></picture>
<table><tr><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/stats-dark.svg"><img alt="Stats" src="./profile/svg/stats-light.svg"></picture></td><td width="50%" align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/languages-dark.svg"><img alt="Languages" src="./profile/svg/languages-light.svg"></picture></td></tr></table>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/streak-dark.svg"><img alt="Streak" src="./profile/svg/streak-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/projects-dark.svg"><img alt="Projects" src="./profile/svg/projects-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/links-dark.svg"><img alt="Links" src="./profile/svg/links-light.svg"></picture>
<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/svg/footer-dark.svg"><img alt="Footer" src="./profile/svg/footer-light.svg"></picture>
</div>
`;

await fs.writeFile(path.join(rootDir, "README.md"), readme);
console.log("Built dark & light SVGs + README.md for Boya Yashwanth Kumar");
