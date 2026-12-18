// Fonts in use (pure; covered by scripts/fonts-check.test.mjs → npm run qa:verdict-test).
// Checks only what the page actually renders: for every visible text's (family, weight, style) the first family of
// its font-family stack must be a self-hosted @font-face that is loaded, covers that weight and style (no faux
// bold/italic) and covers the Lithuanian letters – or be listed in qa.config.json "fonts": { "system": [...] }
// as a deliberate system font (reason in DESIGN.md). Declared but unused fonts are never required.

export const LT_CHARS = 'ąčęėįšųūžĄČĘĖĮŠŲŪŽ';
const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif',
  'ui-monospace', 'ui-rounded', 'emoji', 'math', 'fangsong', '-apple-system', 'blinkmacsystemfont']);
const norm = s => String(s || '').trim().replace(/^["']|["']$/g, '').toLowerCase();

export const firstFamily = stack => String(stack || '').split(',')[0].trim().replace(/^["']|["']$/g, '');

// "U+0000-00FF, U+0131, U+4??" → [[lo, hi], …]; empty = whole Unicode
export function parseRange(r) {
  if (!r || !String(r).trim()) return [[0, 0x10ffff]];
  return String(r).split(',').map(s => s.trim().replace(/^u\+/i, '')).filter(Boolean).map(s => {
    if (s.includes('?')) return [parseInt(s.replace(/\?/g, '0'), 16), parseInt(s.replace(/\?/g, 'F'), 16)];
    const [a, b] = s.split('-');
    return [parseInt(a, 16), parseInt(b ?? a, 16)];
  });
}

const kw = { normal: 400, bold: 700 };
function weightRange(w) {
  const parts = String(w ?? '400').trim().split(/\s+/).map(x => kw[x] ?? Number(x));
  return [parts[0], parts[1] ?? parts[0]];
}
const isSlanted = s => /^(italic|oblique)/i.test(String(s || 'normal').trim());
const styleOk = (face, want) => isSlanted(face) === isSlanted(want);

// used:  [{ family, weight, style, sample }] – unique combinations rendered on the page
// faces: [{ family, weight, style, unicodeRange, status }] – document.fonts after loading the used combinations
export function fontIssues(used, faces, { system = [] } = {}) {
  const issues = [];
  const allowed = new Set(system.map(norm));
  const reported = new Set(); // one "no @font-face" message per family
  for (const u of used) {
    const fam = norm(u.family);
    const where = `${u.sample || 'text'} (${u.weight} ${u.style})`;
    if (allowed.has(fam)) continue;
    const fs = faces.filter(f => norm(f.family) === fam);
    if (!fs.length) {
      if (reported.has(fam)) continue;
      reported.add(fam);
      issues.push(GENERIC.has(fam)
        ? `"${u.family}" (generic family) used by ${where} – self-host the intended font or list it in qa.config.json fonts.system with a reason in DESIGN.md`
        : `"${u.family}" used by ${where} has no @font-face – the browser shows a fallback font; self-host it or list it in qa.config.json fonts.system`);
      continue;
    }
    const w = Number(weightRange(u.weight)[0]);
    const fit = fs.filter(f => { const [lo, hi] = weightRange(f.weight); return styleOk(f.style, u.style) && w >= lo && w <= hi; });
    if (!fit.length) {
      issues.push(`"${u.family}" ${u.weight} ${u.style} used by ${where}: no @font-face with this weight/style – the browser fakes or substitutes it (have: ${fs.map(f => `${f.weight} ${f.style}`).join(', ')})`);
      continue;
    }
    const ok = fit.filter(f => f.status === 'loaded');
    if (!ok.length) {
      issues.push(`"${u.family}" ${u.weight} ${u.style} used by ${where}: font file not loaded (status: ${[...new Set(fit.map(f => f.status))].join(', ')})`);
      continue;
    }
    const ranges = ok.flatMap(f => parseRange(f.unicodeRange));
    const missing = [...LT_CHARS].filter(ch => !ranges.some(([lo, hi]) => ch.codePointAt(0) >= lo && ch.codePointAt(0) <= hi));
    if (missing.length) issues.push(`"${u.family}" ${u.weight} ${u.style} used by ${where}: no loaded face covers Lithuanian letters ${missing.join('')} (add the latin-ext subset)`);
  }
  return issues;
}
