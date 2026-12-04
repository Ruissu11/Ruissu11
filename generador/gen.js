// Genera las tarjetas SVG del perfil (EN y ES), estilo Blackout: portada, resumen, sobre mí,
// habilidades, íconos, tech stack, trayectoria y títulos, más sus versiones "-m" para celular.
// Todo el texto va como contornos reutilizables (<defs> + <use>): no depende de fuentes del navegador.
// Uso: npm install && npm run build   (o: node gen.js <carpeta assets>)
const fs = require("fs"), path = require("path");
const opentype = require("opentype.js");
const { glyphSet, FONTS } = require("./txt.js");
const OUT = process.argv[2] || path.join(__dirname, "..", "assets");
const si = require("simple-icons");
const icon = s => si["si" + s[0].toUpperCase() + s.slice(1)];

// Color de marca, aclarado si es tan oscuro que se perdería sobre negro.
const OVERRIDE = { bun: "#FBF0DF", github: "#FFFFFF", flutter: "#54C5F8" };
const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const lum = hex => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const mix = (hex, t) => "#" + [16, 8, 0].map(s => Math.round(((parseInt(hex.slice(1), 16) >> s) & 255) * (1 - t) + 255 * t).toString(16).padStart(2, "0")).join("").toUpperCase();
function brand(slug) {
  if (OVERRIDE[slug]) return OVERRIDE[slug];
  let hex = "#" + icon(slug).hex, t = 0;
  while (lum(mix(hex, t)) < 0.14 && t < 0.9) t += 0.05;
  return mix(hex, t);
}

// Ola de color: cada elemento toma su color de marca por turnos (GitHub no permite :hover en imágenes).
function wave(items, { step = 0.32, inS = 0.3, hold = 0.8, outS = 0.6, lead = 0.6, pause = 2.2 }) {
  const turns = Math.max(...items.map((it, i) => it.idx ?? i)) + 1;
  const T = +(lead + (turns - 1) * step + inS + hold + outS + pause).toFixed(2);
  const pc = x => +(x / T * 100).toFixed(2);
  let css = "";
  items.forEach((it, i) => {
    const { cls, prop, from, to } = it;
    const s = lead + (it.idx ?? i) * step;
    css += `.${cls}{animation:${cls} ${T}s infinite}@keyframes ${cls}{0%,${pc(s)}%,${pc(s + inS + hold + outS)}%,100%{${prop}:${from}}${pc(s + inS)}%,${pc(s + inS + hold)}%{${prop}:${to}}}`;
  });
  return `<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>`;
}

const C = {
  card: "#09090B", tile: "#111113", line: "#27272A", edge: "#3F3F46",
  ink: "#F4F4F5", ink2: "#A1A1AA", ink3: "#71717A", bar: "#E4E4E7", barSoft: "#52525B"
};
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const svg = (w, h, label, body, G, extra = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}"><defs>${G.defs()}</defs>${extra}${body}</svg>\n`;
const write = (lang, name, content) => {
  const dir = path.join(OUT, lang);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), content);
};

// Comprueba que la fuente tenga cada carácter (evita cuadros vacíos).
function checkGlyphs(key, str) {
  const b = fs.readFileSync(path.join(__dirname, "node_modules/@fontsource", FONTS[key]));
  const f = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  const miss = [...new Set(str)].filter(ch => ch !== " " && f.charToGlyph(ch).index === 0);
  if (miss.length) throw new Error(`${key} no tiene: ${miss.join(" ")}`);
}

const L = {
  en: {
    prompt: "ruissu11@github:~$ whoami",
    role: "FULLSTACK DEVELOPER",
    tag: "WEB · MOBILE · BACKEND",
    heads: { about: "ABOUT ME", contact: "CONTACT", tools: "LANGUAGES & TOOLS", stack: "TECH STACK", track: "TRACK RECORD" },
    kpi: [["1,930", "COMMITS"], ["155", "PULL REQUESTS"], ["7", "PROJECTS"], ["92", "ACTIVE DAYS"]],
    byType: "COMMITS BY TYPE",
    byMonth: "COMMITS BY MONTH",
    types: ["Features", "Fixes", "Docs", "Refactors", "Tests", "Chores", "Other"],
    months: ["AUG*", "SEP", "OCT", "NOV", "DEC*"],
    note: "* Aug from the 9th · Dec up to the 3rd · 2026",
    alt: "Track record: 1,930 commits, 155 pull requests, 7 projects, 92 active days. Commits by type: features 805, fixes 361, docs 176, refactors 128, tests 106, chores 105, other 249. Commits by month in 2026: August 154 (from the 9th), September 514, October 597, November 584, December 81 (up to the 3rd)."
  },
  es: {
    prompt: "ruissu11@github:~$ whoami",
    role: "FULLSTACK DEVELOPER",
    tag: "WEB · MÓVIL · BACKEND",
    heads: { about: "SOBRE MÍ", contact: "CONTACTO", tools: "LENGUAJES Y HERRAMIENTAS", stack: "TECH STACK", track: "TRAYECTORIA" },
    kpi: [["1930", "COMMITS"], ["155", "PULL REQUESTS"], ["7", "PROYECTOS"], ["92", "DÍAS ACTIVOS"]],
    byType: "COMMITS POR TIPO",
    byMonth: "COMMITS POR MES",
    types: ["Funciones", "Arreglos", "Docs", "Refactor", "Pruebas", "Manten.", "Otros"],
    months: ["AGO*", "SEP", "OCT", "NOV", "DIC*"],
    note: "* Ago desde el 9 · Dic hasta el 3 · 2026",
    alt: "Trayectoria: 1930 commits, 155 pull requests, 7 proyectos, 92 días activos. Commits por tipo: funciones 805, arreglos 361, docs 176, refactor 128, pruebas 106, mantenimiento 105, otros 249. Commits por mes en 2026: agosto 154 (desde el 9), septiembre 514, octubre 597, noviembre 584, diciembre 81 (hasta el 3)."
  }
};
// Datos de la trayectoria: commits por tipo y por mes (PARTIAL marca meses incompletos).
const TYPES = [805, 361, 176, 128, 106, 105, 249];
const MONTHS = [154, 514, 597, 584, 81];
const PARTIAL = [true, false, false, false, true];

// ---------- Portada ----------
function hero(t) {
  const W = 900, H = 230, cx = W / 2, G = glyphSet();
  const prompt = G.t("vt", t.prompt, 24, cx, 46, { anchor: "middle", spacing: 1, fill: C.ink3 });
  const shadow = G.t("ps2p", "LUIS FERNANDO", 44, cx + 4, 122, { anchor: "middle", spacing: 2, fill: C.edge });
  const name = G.t("ps2p", "LUIS FERNANDO", 44, cx, 118, { anchor: "middle", spacing: 2, fill: C.ink, extra: ` filter="url(#glow)"` });
  const role = G.t("vt", t.role, 34, cx, 168, { anchor: "middle", spacing: 6, fill: "#E4E4E7" });
  const tag = G.t("vt", t.tag, 24, cx, 204, { anchor: "middle", spacing: 4, fill: C.ink2 });
  const ruleY = 157, gap = 22, ruleW = 70;
  const rl = role.x0 - gap, rr = role.x0 + role.width + gap;
  const extra = `<defs><filter id="glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feColorMatrix in="b" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .28 0" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><style>.cur{animation:b 1.1s steps(1) infinite}@keyframes b{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>`;
  const body =
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>` +
    prompt.svg + shadow.svg + name.svg +
    `<rect x="${(rl - ruleW).toFixed(1)}" y="${ruleY}" width="${ruleW}" height="2" fill="${C.edge}"/>` +
    `<rect x="${(rr + 14).toFixed(1)}" y="${ruleY}" width="${ruleW - 14}" height="2" fill="${C.edge}"/>` +
    role.svg +
    `<rect class="cur" x="${(rr - gap + 10).toFixed(1)}" y="143" width="12" height="26" fill="${C.ink}"/>` +
    tag.svg;
  return svg(W, H, `Luis Fernando · ${t.role} · ${t.tag}`, body, G, extra);
}

// Portada para celular: nombre en dos líneas y textos más grandes en un lienzo angosto.
function heroMobile(t) {
  const W = 420, H = 300, cx = W / 2, G = glyphSet();
  const prompt = G.t("vt", t.prompt, 21, cx, 40, { anchor: "middle", spacing: 1, fill: C.ink3 });
  let shadow = "", name = "";
  [["LUIS", 104], ["FERNANDO", 156]].forEach(([w, y]) => {
    shadow += G.t("ps2p", w, 38, cx + 3, y + 3, { anchor: "middle", spacing: 2, fill: C.edge }).svg;
    name += G.t("ps2p", w, 38, cx, y, { anchor: "middle", spacing: 2, fill: C.ink, extra: ` filter="url(#glow)"` }).svg;
  });
  const role = G.t("vt", t.role, 30, cx, 214, { anchor: "middle", spacing: 4, fill: "#E4E4E7" });
  const tag = G.t("vt", t.tag, 22, cx, 256, { anchor: "middle", spacing: 3, fill: C.ink2 });
  const rr = role.x0 + role.width;
  const extra = `<defs><filter id="glow" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="4" result="b"/><feColorMatrix in="b" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .28 0" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><style>.cur{animation:b 1.1s steps(1) infinite}@keyframes b{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.cur{animation:none}}</style>`;
  const body =
    `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>` +
    prompt.svg + shadow + name +
    `<rect x="${cx - 60}" y="182" width="120" height="2" fill="${C.edge}"/>` +
    role.svg + `<rect class="cur" x="${(rr + 6).toFixed(1)}" y="191" width="10" height="24" fill="${C.ink}"/>` +
    tag.svg;
  return svg(W, H, `Luis Fernando · ${t.role} · ${t.tag}`, body, G, extra);
}

// ---------- Títulos de sección ----------
function heading(label) {
  const size = 30, padX = 16, H = 46, base = 32, G = glyphSet();
  const pr = G.t("vt", ">", size, padX, base, { fill: C.ink3 });
  const tx = G.t("vt", label, size, padX + pr.width + 12, base, { spacing: 3, fill: C.ink });
  const W = Math.ceil(padX + pr.width + 12 + tx.width + padX);
  const body = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="6" fill="${C.card}" stroke="${C.edge}"/>` + pr.svg + tx.svg;
  return svg(W, H, label, body, G);
}

// ---------- Trayectoria ----------
// Barra con el extremo de dato redondeado (4px) y la base recta.
const hbar = (x, y, len, h, r = 4) => len <= r ? `M${x} ${y}h${len}v${h}h${-len}Z`
  : `M${x} ${y}H${x + len - r}A${r} ${r} 0 0 1 ${x + len} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + len - r} ${y + h}H${x}Z`;
const vbar = (x, base, w, len, r = 4) =>
  `M${x} ${base}V${base - len + r}A${r} ${r} 0 0 1 ${x + r} ${base - len}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${base - len + r}V${base}Z`;
const f1 = v => +v.toFixed(1);

function track(t) {
  const W = 900, H = 600, P = 24, G = glyphSet();
  let b = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>`;
  const T = (key, str, size, x, y, fill, o = {}) => { const r = G.t(key, str, size, x, y, { ...o, fill }); b += r.svg; return r; };

  // Indicadores
  const gap = 16, tw = (W - 2 * P - 3 * gap) / 4, th = 112, ty = P;
  t.kpi.forEach(([val, lab], i) => {
    const x = P + i * (tw + gap), cx = x + tw / 2;
    b += `<rect x="${f1(x + .5)}" y="${ty + .5}" width="${f1(tw - 1)}" height="${th - 1}" rx="6" fill="${C.tile}" stroke="${C.line}"/>`;
    T("ps2p", val, 28, cx, ty + 58, C.ink, { anchor: "middle", spacing: 1 });
    T("vt", lab, 22, cx, ty + 92, C.ink2, { anchor: "middle", spacing: 2 });
  });

  // Paneles
  const py = ty + th + 20, ph = H - py - P, pw = (W - 2 * P - gap) / 2;
  [0, 1].forEach(i => {
    b += `<rect x="${f1(P + i * (pw + gap) + .5)}" y="${py + .5}" width="${f1(pw - 1)}" height="${ph - 1}" rx="6" fill="${C.tile}" stroke="${C.line}"/>`;
  });

  // Commits por tipo (barras horizontales; "Otros" siempre al final, atenuado)
  {
    const x0 = P + 20, top = py + 44;
    T("vt", t.byType, 24, x0, py + 32, C.ink, { spacing: 2 });
    const labW = 96, valW = 92, maxLen = pw - 40 - labW - valW, max = Math.max(...TYPES);
    const total = TYPES.reduce((a, v) => a + v, 0);
    const rowH = (ph - 64) / TYPES.length, bh = 14;
    TYPES.forEach((v, i) => {
      const cy = top + i * rowH + rowH / 2;
      T("vt", t.types[i], 21, x0, cy + 6, C.ink2);
      const bx = x0 + labW, len = Math.max(2, (v / max) * maxLen);
      b += `<path fill="${i === TYPES.length - 1 ? C.barSoft : C.bar}" d="${hbar(bx, f1(cy - bh / 2), f1(len), bh)}"/>`;
      const vt = T("vt", String(v), 21, bx + len + 8, cy + 6, C.ink);
      T("vt", Math.round((v / total) * 100) + "%", 21, bx + len + 8 + vt.width + 8, cy + 6, C.ink3);
    });
  }

  // Commits por mes (columnas; meses incompletos atenuados y marcados con *)
  {
    const px = P + pw + gap, x0 = px + 20, inner = pw - 40;
    T("vt", t.byMonth, 24, x0, py + 32, C.ink, { spacing: 2 });
    const base = py + ph - 64, maxH = base - (py + 84), max = Math.max(...MONTHS);
    const band = inner / MONTHS.length, cw = 24;
    b += `<rect x="${f1(x0)}" y="${base}" width="${f1(inner)}" height="1" fill="${C.edge}"/>`;
    MONTHS.forEach((v, i) => {
      const cx = x0 + band * i + band / 2, h = (v / max) * maxH;
      b += `<path fill="${PARTIAL[i] ? C.barSoft : C.bar}" d="${vbar(f1(cx - cw / 2), base, cw, f1(h))}"/>`;
      T("vt", String(v), 21, cx, base - h - 8, C.ink, { anchor: "middle" });
      T("vt", t.months[i], 21, cx, base + 24, C.ink2, { anchor: "middle", spacing: 1 });
    });
    T("vt", t.note, 18, x0, py + ph - 16, C.ink3);
  }
  return svg(W, H, t.alt, b, G);
}

// Trayectoria para celular: indicadores 2×2 y los dos gráficos uno debajo del otro.
function trackMobile(t) {
  const W = 420, P = 16, G = glyphSet();
  let b = "";
  const T = (key, str, size, x, y, fill, o = {}) => { const r = G.t(key, str, size, x, y, { ...o, fill }); b += r.svg; return r; };
  const gap = 12, tw = (W - 2 * P - gap) / 2, th = 100;
  t.kpi.forEach(([val, lab], i) => {
    const x = P + (i % 2) * (tw + gap), y = P + Math.floor(i / 2) * (th + gap), cx = x + tw / 2;
    b += `<rect x="${f1(x + .5)}" y="${y + .5}" width="${f1(tw - 1)}" height="${th - 1}" rx="6" fill="${C.tile}" stroke="${C.line}"/>`;
    T("ps2p", val, 24, cx, y + 52, C.ink, { anchor: "middle", spacing: 1 });
    T("vt", lab, 21, cx, y + 82, C.ink2, { anchor: "middle", spacing: 2 });
  });
  const pw = W - 2 * P;
  // Commits por tipo
  const p1 = P + 2 * th + gap + 16, ph1 = 64 + TYPES.length * 34 + 8;
  b += `<rect x="${P + .5}" y="${p1 + .5}" width="${pw - 1}" height="${ph1 - 1}" rx="6" fill="${C.tile}" stroke="${C.line}"/>`;
  {
    const x0 = P + 16;
    T("vt", t.byType, 23, x0, p1 + 32, C.ink, { spacing: 2 });
    const labW = 92, valW = 84, maxLen = pw - 32 - labW - valW, max = Math.max(...TYPES);
    const total = TYPES.reduce((a, v) => a + v, 0), bh = 12;
    TYPES.forEach((v, i) => {
      const cy = p1 + 64 + i * 34 + 10;
      T("vt", t.types[i], 20, x0, cy + 6, C.ink2);
      const bx = x0 + labW, len = Math.max(2, (v / max) * maxLen);
      b += `<path fill="${i === TYPES.length - 1 ? C.barSoft : C.bar}" d="${hbar(bx, f1(cy - bh / 2), f1(len), bh)}"/>`;
      const vt = T("vt", String(v), 20, bx + len + 6, cy + 6, C.ink);
      T("vt", Math.round((v / total) * 100) + "%", 20, bx + len + 6 + vt.width + 6, cy + 6, C.ink3);
    });
  }
  // Commits por mes
  const p2 = p1 + ph1 + 16, ph2 = 330;
  b += `<rect x="${P + .5}" y="${p2 + .5}" width="${pw - 1}" height="${ph2 - 1}" rx="6" fill="${C.tile}" stroke="${C.line}"/>`;
  {
    const x0 = P + 16, inner = pw - 32;
    T("vt", t.byMonth, 23, x0, p2 + 32, C.ink, { spacing: 2 });
    const base = p2 + ph2 - 66, maxH = base - (p2 + 84), max = Math.max(...MONTHS);
    const band = inner / MONTHS.length, cw = 22;
    b += `<rect x="${f1(x0)}" y="${base}" width="${f1(inner)}" height="1" fill="${C.edge}"/>`;
    MONTHS.forEach((v, i) => {
      const cx = x0 + band * i + band / 2, h = (v / max) * maxH;
      b += `<path fill="${PARTIAL[i] ? C.barSoft : C.bar}" d="${vbar(f1(cx - cw / 2), base, cw, f1(h))}"/>`;
      T("vt", String(v), 20, cx, base - h - 8, C.ink, { anchor: "middle" });
      T("vt", t.months[i], 20, cx, base + 24, C.ink2, { anchor: "middle", spacing: 1 });
    });
    const nt = T("vt", t.note, 17, x0, p2 + ph2 - 14, C.ink3);
    if (nt.width > inner) throw new Error("nota del gráfico muy larga");
  }
  const H = p2 + ph2 + P;
  b = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>` + b;
  return svg(W, H, t.alt, b, G);
}

// ---------- Lenguajes y herramientas (cuadrícula con ola de color) ----------
const GRID = [
  ["typescript", "javascript", "html5", "css", "sass", "tailwindcss", "react", "vite"],
  ["astro", "flutter", "dart", "firebase", "bun", "nodedotjs", "postgresql", "redis"],
  ["docker", "nginx", "githubactions", "cloudflare", "git", "github"]
];
function stackGrid(per = 8) {
  const TILE = 72, GAP = 14, ICON = 34, PAD = 10, PER = per;
  const flat = GRID.flat();
  const rowsOf = per === 8 ? GRID : Array.from({ length: Math.ceil(flat.length / per) }, (_, r) => flat.slice(r * per, (r + 1) * per));
  const W = PAD * 2 + PER * TILE + (PER - 1) * GAP, H = PAD * 2 + rowsOf.length * TILE + (rowsOf.length - 1) * GAP;
  const k = ICON / 24;
  let tiles = "", icons = "", titles = [], anim = [], n = 0;
  rowsOf.forEach((row, r) => {
    const x0 = (W - (row.length * TILE + (row.length - 1) * GAP)) / 2;
    row.forEach((slug, c) => {
      const ic = icon(slug), col = brand(slug);
      titles.push(ic.title);
      const x = x0 + c * (TILE + GAP), y = PAD + r * (TILE + GAP);
      tiles += `<rect class="t${n}" x="${x}" y="${y}" width="${TILE}" height="${TILE}" rx="12"/>`;
      icons += `<path class="i${n}" transform="translate(${x + (TILE - ICON) / 2} ${y + (TILE - ICON) / 2}) scale(${k.toFixed(4)})" d="${ic.path}"/>`;
      anim.push({ cls: `i${n}`, prop: "fill", from: C.ink, to: col, idx: n }, { cls: `t${n}`, prop: "stroke", from: C.barSoft, to: col, idx: n });
      n++;
    });
  });
  // Ícono y borde de cada casilla cambian juntos (mismo turno).
  const style = wave(anim, {});
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${titles.join(", ")}">
  <defs>
    <linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C1C1F"/><stop offset="1" stop-color="#09090B"/></linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="2.6" result="b"/><feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 .45 0" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  ${style}
  <g fill="url(#tile)" stroke="${C.barSoft}" stroke-width="1.2">${tiles}</g>
  <g fill="${C.ink}" filter="url(#glow)">${icons}</g>
</svg>
`;
}

// ---------- Tech Stack (insignias propias con la misma ola) ----------
const TECH = [["typescript", "TypeScript"], ["javascript", "JavaScript"], ["dart", "Dart"], ["react", "React"], ["astro", "Astro"], ["flutter", "Flutter"],
  ["bun", "Bun"], ["nodedotjs", "Node.js"], ["postgresql", "PostgreSQL"], ["redis", "Redis"], ["docker", "Docker"], ["cloudflare", "Cloudflare"]];
function techStack(W = 900) {
  const G = glyphSet(), bh = 40, gap = 10, ic = 18, fs = 22, maxRow = W - 20;
  const items = TECH.map(([slug, name]) => {
    const w = G.t("vt", name.toUpperCase(), fs, 0, 0, { spacing: 1 }).width;
    return { slug, name, bw: Math.ceil(14 + ic + 10 + w + 16) };
  });
  const rows = [[]]; let rw = 0;
  for (const it of items) { if (rw + it.bw > maxRow && rows.at(-1).length) { rows.push([]); rw = 0; } rows.at(-1).push(it); rw += it.bw + gap; }
  const H = rows.length * bh + (rows.length - 1) * 12 + 4;
  let body = "", anim = [], n = 0;
  rows.forEach((row, r) => {
    const total = row.reduce((a, it) => a + it.bw, 0) + gap * (row.length - 1);
    let x = (W - total) / 2; const y = 2 + r * (bh + 12);
    row.forEach(it => {
      const col = brand(it.slug);
      body += `<rect class="b${n}" x="${x.toFixed(1)}" y="${y}" width="${it.bw}" height="${bh}" rx="8" fill="${C.tile}" stroke="${C.edge}"/>`;
      body += `<path class="j${n}" fill="${C.ink}" transform="translate(${(x + 14).toFixed(1)} ${y + (bh - ic) / 2}) scale(${(ic / 24).toFixed(4)})" d="${icon(it.slug).path}"/>`;
      body += G.t("vt", it.name.toUpperCase(), fs, x + 14 + ic + 10, y + 27, { spacing: 1, fill: C.ink }).svg;
      anim.push({ cls: `j${n}`, prop: "fill", from: C.ink, to: col, idx: n }, { cls: `b${n}`, prop: "stroke", from: C.edge, to: col, idx: n });
      x += it.bw + gap; n++;
    });
  });
  return svg(W, H, TECH.map(t => t[1]).join(", "), body, G, wave(anim, {}));
}

// ---------- Sobre mí (tarjeta de código) ----------
L.en.heads.skills = "SKILLS";
L.es.heads.skills = "HABILIDADES";
L.en.about = {
  file: "about-me.ts",
  fields: [["role", "Fullstack Developer"], ["company", "CorAll D&R"], ["focus", ["Web", "Mobile", "Backend"]],
    ["education", "Computer Systems Eng. · UPN"], ["languages", ["Spanish", "English B1–B2"]],
    ["location", "Trujillo, Peru"], ["openTo", ["Freelance", "Collabs", "Jobs"]]],
  comment: "// learning: AWS · AI & LLMs",
  alt: "About me: Fullstack Developer at CorAll D&R. Focus: web, mobile and backend. Education: Computer Systems Engineering, UPN. Languages: Spanish (native) and English (B1–B2). Location: Trujillo, Peru. Open to freelance, collaborations and job opportunities. Learning AWS and AI & LLMs."
};
L.es.about = {
  file: "sobre-mi.ts",
  fields: [["rol", "Fullstack Developer"], ["empresa", "CorAll D&R"], ["enfoque", ["Web", "Móvil", "Backend"]],
    ["formacion", "Ing. de Sistemas · UPN"], ["idiomas", ["Español", "Inglés B1–B2"]],
    ["ubicacion", "Trujillo, Perú"], ["disponible", ["Freelance", "Colaboraciones", "Empleo"]]],
  comment: "// aprendiendo: AWS · IA y LLMs",
  alt: "Sobre mí: Fullstack Developer en CorAll D&R. Enfoque: web, móvil y backend. Formación: Ingeniería de Sistemas Computacionales, UPN. Idiomas: español (nativo) e inglés (B1–B2). Ubicación: Trujillo, Perú. Disponible para freelance, colaboraciones y ofertas de empleo. Aprendiendo AWS e IA y LLMs."
};

function aboutCard(t, maxChars = Infinity) {
  const G = glyphSet(), fs = 21, lh = 29, padX = 20, top = 40, narrow = maxChars !== Infinity;
  const tok = { kw: C.ink3, id: C.ink, key: C.ink2, str: C.ink, pun: C.barSoft, com: C.ink3, num: C.edge };
  const lines = [[["const", "kw"], [" luis", "id"], [" = {", "pun"]]];
  const keyW = narrow ? 0 : Math.max(...t.about.fields.map(([k]) => k.length));
  const len = segs => segs.reduce((a, [x]) => a + x.length, 0);
  for (const [k, v] of t.about.fields) {
    const seg = [["  " + k, "key"], [":" + " ".repeat(Math.max(0, keyW - k.length) + 1), "pun"]];
    if (Array.isArray(v)) {
      const one = [...seg, ["[", "pun"]];
      v.forEach((s, i) => { one.push([`"${s}"`, "str"]); if (i < v.length - 1) one.push([", ", "pun"]); });
      one.push(["],", "pun"]);
      if (len(one) <= maxChars) lines.push(one);
      else { lines.push([...seg, ["[", "pun"]]); v.forEach(s => lines.push([[`    "${s}"`, "str"], [",", "pun"]])); lines.push([["  ],", "pun"]]); }
    } else {
      const one = [...seg, [`"${v}"`, "str"], [",", "pun"]];
      if (len(one) <= maxChars) lines.push(one);
      else lines.push([["  " + k, "key"], [":", "pun"]], [[`    "${v}"`, "str"], [",", "pun"]]);
    }
  }
  lines.push([["};", "pun"]]);
  // Comentario final: en celular se parte en varias líneas "// ...".
  if (t.about.comment.length <= maxChars) lines.push([[t.about.comment, "com"]]);
  else {
    let cur = "//";
    for (const w of t.about.comment.replace(/^\/\/\s*/, "").split(" ")) {
      if ((cur + " " + w).length > maxChars) { lines.push([[cur, "com"]]); cur = "//"; }
      cur += " " + w;
    }
    lines.push([[cur, "com"]]);
  }
  const cw = 0.4 * fs, codeX = padX + 30;
  const widest = Math.max(...lines.map(len));
  const W = narrow ? 420 : Math.ceil(codeX + widest * cw + padX), H = top + 22 + lines.length * lh;
  if (narrow && codeX + Math.max(...lines.map(len)) * cw + padX > W) throw new Error("tarjeta: línea muy larga: " + lines.map(l => l.map(x => x[0]).join("")).filter(l => codeX + l.length * cw + padX > W).join(" | "));
  let b = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>`;
  b += `<rect x="1" y="${top}" width="${W - 2}" height="1" fill="${C.line}"/>`;
  [0, 1, 2].forEach(i => { b += `<circle cx="${22 + i * 18}" cy="${top / 2}" r="5" fill="${C.edge}"/>`; });
  b += G.t("vt", t.about.file, 20, W / 2, top / 2 + 6, { anchor: "middle", fill: C.ink3 }).svg;
  lines.forEach((segs, i) => {
    const y = top + 30 + i * lh;
    b += G.t("vt", String(i + 1), fs, codeX - 14, y, { anchor: "end", fill: tok.num }).svg;
    let x = codeX;
    for (const [s, kind] of segs) { b += G.t("vt", s, fs, x, y, { fill: tok[kind] }).svg; x += s.length * cw; }
  });
  return svg(W, H, t.about.alt, b, G);
}

// ---------- Habilidades ----------
L.en.skills = {
  groups: [["FRONTEND", ["Web apps with React and Ant Design", "Fast sites with Astro", "State with Zustand and TanStack Query", "Animations with GSAP"]],
    ["BACKEND", ["APIs with Bun and Elysia", "Data modeling in PostgreSQL", "Drizzle ORM and Zod validation", "Caching with Redis"]],
    ["MOBILE", ["Apps with Flutter and Riverpod", "Offline mode with Drift", "React Native with Expo", "Push notifications with Firebase"]],
    ["DEVOPS & QUALITY", ["Docker, Nginx and Dokploy", "CI/CD with GitHub Actions", "Testing with Playwright and Vitest", "Error monitoring with Sentry"]],
    ["DIGITAL STRATEGY", ["Diagnosis and strategy in cycles", "Local SEO: Search Console and Maps", "Social media and WhatsApp Business", "Measurement and progress reports"]],
    ["SOFT SKILLS", ["Clear communication", "Teamwork", "Problem solving", "Autonomy", "Fast learning"]]]
};
L.es.skills = {
  groups: [["FRONTEND", ["Apps web con React y Ant Design", "Sitios rápidos con Astro", "Estado con Zustand y TanStack Query", "Animaciones con GSAP"]],
    ["BACKEND", ["APIs con Bun y Elysia", "Modelado de datos en PostgreSQL", "Drizzle ORM y validación con Zod", "Caché con Redis"]],
    ["MÓVIL", ["Apps con Flutter y Riverpod", "Modo sin conexión con Drift", "React Native con Expo", "Notificaciones con Firebase"]],
    ["DEVOPS Y CALIDAD", ["Docker, Nginx y Dokploy", "CI/CD con GitHub Actions", "Pruebas con Playwright y Vitest", "Monitoreo de errores con Sentry"]],
    ["ESTRATEGIA DIGITAL", ["Diagnóstico y estrategia por ciclos", "SEO local: Search Console y Maps", "Redes sociales y WhatsApp Business", "Medición y reportes de avance"]],
    ["HABILIDADES BLANDAS", ["Comunicación clara", "Trabajo en equipo", "Resolución de problemas", "Autonomía", "Aprendizaje rápido"]]]
};

function skills(t, cols = 2, W = 900) {
  // Tarjetas de `cols` en `cols`; cada fila toma la altura de su tarjeta más larga.
  const G = glyphSet(), gap = 16, cwid = (W - gap * (cols - 1)) / cols, fs = 21, step = 28;
  const groups = t.skills.groups;
  let b = "", y = 0;
  for (let r = 0; r < groups.length; r += cols) {
    const pair = groups.slice(r, r + cols);
    const ch = 74 + Math.max(...pair.map(([, it]) => it.length)) * step;
    pair.forEach(([title, items], c) => {
      const x = c * (cwid + gap);
      b += `<rect x="${(x + .5).toFixed(1)}" y="${y + .5}" width="${(cwid - 1).toFixed(1)}" height="${ch - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>`;
      b += `<rect x="${x + 22}" y="${y + 22}" width="10" height="10" fill="${C.ink}"/>`;
      b += G.t("vt", title, 25, x + 42, y + 34, { spacing: 2, fill: C.ink }).svg;
      b += `<rect x="${x + 22}" y="${y + 48}" width="${(cwid - 44).toFixed(1)}" height="1" fill="${C.line}"/>`;
      items.forEach((s, j) => {
        const yy = y + 80 + j * step;
        b += `<rect x="${x + 24}" y="${yy - 9}" width="6" height="6" fill="${C.ink3}"/>`;
        b += G.t("vt", s, fs, x + 42, yy, { fill: "#D4D4D8" }).svg;
        if (x + 42 + G.t("vt", s, fs, 0, 0).width > x + cwid - 16) throw new Error("no entra: " + s);
      });
    });
    y += ch + gap;
  }
  const H = y - gap;
  const alt = groups.map(([g, it]) => `${g}: ${it.join(", ")}`).join(". ") + ".";
  return svg(W, H, alt, b, G);
}

// ---------- Resumen profesional (tarjeta) ----------
// **texto** = resaltado en blanco; el resto en gris claro.
L.en.summary = {
  title: "PROFESSIONAL PROFILE",
  text: "I'm the kind of developer who takes an idea and doesn't stop until it's **running in production**. I like to understand the business before writing a single line, design data that scales and build interfaces people enjoy using. I work with **discipline, clean code and clear communication**, because the best products are built as a team. Curious by nature, I learn fast, and my best ideas come at night, with a good Spotify playlist playing."
};
L.es.summary = {
  title: "PERFIL PROFESIONAL",
  text: "Soy el tipo de desarrollador que toma una idea y no se detiene hasta verla **funcionando en producción**. Me gusta entender el negocio antes de escribir una sola línea, diseñar datos que escalen y construir interfaces que la gente disfrute usar. Trabajo con **disciplina, código limpio y comunicación clara**, porque los mejores productos se construyen en equipo. Curioso por naturaleza, aprendo rápido, y mis mejores ideas llegan de noche, con una buena playlist de Spotify sonando."
};
function summaryCard(t, W = 900) {
  const G = glyphSet(), padX = 22, fs = 22, lh = 31, maxW = W - padX * 2 - 4;
  // Palabras (unidades sin espacios) hechas de tramos normales o resaltados: "producción." no se separa del punto.
  const words = []; let cur = [], hi = false;
  const src = t.summary.text;
  for (let i = 0; i < src.length; i++) {
    if (src.startsWith("**", i)) { hi = !hi; i++; continue; }
    const ch = src[i];
    if (/\s/.test(ch)) { if (cur.length) words.push(cur); cur = []; continue; }
    if (!cur.length || cur.at(-1).hi !== hi) cur.push({ s: "", hi });
    cur.at(-1).s += ch;
  }
  if (cur.length) words.push(cur);
  const wWidth = wd => wd.reduce((a, sg) => a + G.t("vt", sg.s, fs, 0, 0).width, 0);
  const space = G.t("vt", " ", fs, 0, 0).width || fs * 0.4;
  const lines = [[]]; let lw = 0;
  for (const wd of words) {
    const ww = wWidth(wd);
    if (lw && lw + space + ww > maxW) { lines.push([]); lw = 0; }
    lines.at(-1).push(wd); lw += (lw ? space : 0) + ww;
  }
  const top = 80, H = top + (lines.length - 1) * lh + 28;
  let b = `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="8" fill="${C.card}" stroke="${C.line}"/>`;
  b += `<rect x="${padX}" y="22" width="10" height="10" fill="${C.ink}"/>`;
  b += G.t("vt", t.summary.title, 25, padX + 20, 34, { spacing: 2, fill: C.ink }).svg;
  b += `<rect x="${padX}" y="48" width="${W - padX * 2}" height="1" fill="${C.line}"/>`;
  lines.forEach((line, i) => {
    let x = padX; const y = top + i * lh;
    line.forEach((wd, j) => {
      for (const sg of wd) { const r = G.t("vt", sg.s, fs, x, y, { fill: sg.hi ? C.ink : C.ink2 }); b += r.svg; x += r.width; }
      if (j < line.length - 1) x += space;
    });
  });
  return svg(W, H, t.summary.text.replace(/\*\*/g, ""), b, G);
}

fs.writeFileSync(path.join(OUT, "stack.svg"), stackGrid());
fs.writeFileSync(path.join(OUT, "techstack.svg"), techStack());
fs.writeFileSync(path.join(OUT, "stack-m.svg"), stackGrid(5));
fs.writeFileSync(path.join(OUT, "techstack-m.svg"), techStack(420));

for (const [lang, t] of Object.entries(L)) {
  checkGlyphs("vt", JSON.stringify(t.about) + JSON.stringify(t.skills) + TECH.map(x => x[1].toUpperCase()).join(""));
  write(lang, "sobre-mi.svg", aboutCard(t));
  write(lang, "habilidades.svg", skills(t));
  checkGlyphs("vt", t.summary.text.replace(/\*\*/g, "") + t.summary.title);
  write(lang, "resumen.svg", summaryCard(t));
  write(lang, "resumen-m.svg", summaryCard(t, 420));
  write(lang, "sobre-mi-m.svg", aboutCard(t, 41));
  write(lang, "habilidades-m.svg", skills(t, 1, 420));
  write(lang, "hero-m.svg", heroMobile(t));
  write(lang, "trayectoria-m.svg", trackMobile(t));
  checkGlyphs("ps2p", "LUIS FERNANDO" + t.kpi.map(k => k[0]).join(""));
  checkGlyphs("vt", t.prompt + t.role + t.tag + Object.values(t.heads).join("") + t.kpi.map(k => k[1]).join("") + t.byType + t.byMonth + t.types.join("") + t.months.join("") + t.note + ">%0123456789");
  write(lang, "hero.svg", hero(t));
  for (const [k, v] of Object.entries(t.heads)) write(lang, `h-${k}.svg`, heading(v));
  write(lang, "trayectoria.svg", track(t));
}
console.log("ok", fs.readdirSync(path.join(OUT, "en")).join(" "));
