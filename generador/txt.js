// Texto -> contornos SVG (sin depender de fuentes en el navegador).
const fs = require("fs"), path = require("path");
const opentype = require("opentype.js");
const F = path.join(__dirname, "node_modules/@fontsource");
const cache = {};
function font(name) {
  if (!cache[name]) {
    const b = fs.readFileSync(path.join(F, name));
    cache[name] = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  }
  return cache[name];
}
// Fuentes pixel (OFL): Press Start 2P para el nombre y las cifras, VT323 para todo lo demás.
const FONTS = {
  ps2p: "press-start-2p/files/press-start-2p-latin-400-normal.woff",
  vt: "vt323/files/vt323-latin-400-normal.woff"
};
const n = (v, dp = 2) => { const m = 10 ** dp, r = Math.round(v * m) / m; return Object.is(r, -0) ? "0" : String(r); };
function toD(cmds, dp = 2) {
  let px = null, py = null;
  cmds = cmds.filter(c => { const same = c.type === "L" && n(c.x, dp) === px && n(c.y, dp) === py; if (c.type !== "Z") { px = n(c.x, dp); py = n(c.y, dp); } return !same; });
  return cmds.map(c => c.type === "Z" ? "Z" : c.type === "C" ? `C${n(c.x1, dp)} ${n(c.y1, dp)} ${n(c.x2, dp)} ${n(c.y2, dp)} ${n(c.x, dp)} ${n(c.y, dp)}`
    : c.type === "Q" ? `Q${n(c.x1, dp)} ${n(c.y1, dp)} ${n(c.x, dp)} ${n(c.y, dp)}` : `${c.type}${n(c.x, dp)} ${n(c.y, dp)}`).join("");
}
// Devuelve { d, width } para un texto; spacing en px extra por letra.
function layout(key, text, size, spacing = 0) {
  const f = font(FONTS[key]);
  const glyphs = Array.from(text).map(c => f.charToGlyph(c));
  const k = size / f.unitsPerEm;
  let x = 0; const parts = [];
  glyphs.forEach((g, i) => { parts.push({ g, x }); x += g.advanceWidth * k + (i < glyphs.length - 1 ? spacing : 0); });
  return {
    width: x,
    path(x0, y0) { return parts.map(p => toD(p.g.getPath(x0 + p.x, y0, size).commands)).join(""); }
  };
}
// Atajo: path alineado ("start" | "middle" | "end").
function text(key, str, size, x, y, { spacing = 0, anchor = "start" } = {}) {
  const L = layout(key, str, size, spacing);
  const x0 = anchor === "middle" ? x - L.width / 2 : anchor === "end" ? x - L.width : x;
  return { d: L.path(x0, y), width: L.width, x0 };
}
module.exports = { text, layout, FONTS };

// Conjunto de glifos reutilizables: cada letra se define una vez en <defs> y se repite con <use>.
function glyphSet(prefix = "g") {
  const defs = new Map();
  function t(key, str, size, x, y, { spacing = 0, anchor = "start", fill = "#fff", extra = "" } = {}) {
    const f = require("./txt.js")._font(key);
    const k = size / f.unitsPerEm;
    const chars = Array.from(str);
    let w = 0; const pos = [];
    chars.forEach((ch, i) => { const g = f.charToGlyph(ch); pos.push([ch, g, w]); w += g.advanceWidth * k + (i < chars.length - 1 ? spacing : 0); });
    const x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
    let uses = "";
    for (const [ch, g, gx] of pos) {
      const id = `${prefix}${key}${size}_${g.index}`.replace(/[^\w]/g, "");
      if (!defs.has(id)) {
        const cmds = g.getPath(0, 0, size).commands;
        defs.set(id, cmds.length ? `<path id="${id}" d="${toD(cmds, 1)}"/>` : "");
      }
      if (defs.get(id)) uses += `<use href="#${id}" x="${(x0 + gx).toFixed(1)}" y="${y.toFixed(1)}"/>`;
    }
    return { svg: `<g fill="${fill}"${extra}>${uses}</g>`, width: w, x0 };
  }
  return { t, defs: () => [...defs.values()].join("") };
}
module.exports.glyphSet = glyphSet;
module.exports._font = key => font(FONTS[key]);
