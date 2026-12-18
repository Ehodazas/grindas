// DESIGN.md checks (pure; covered by scripts/design-check.test.mjs → npm run qa:verdict-test).
// The gate verifies that art-direction really ran before the design was built, not just that files were read:
//   every gate:  "## Research" with a chosen depth, enough sources for that depth (art-direction references/research.md),
//                competitor scores with references/evaluation.md (x/52), and "### Research → decisions" rows that apply
//                cited, verified/assumption-marked findings to composition, colour, type, functions and motion;
//                "## Motion plan" names the motion personality (references/web-motion-patterns.md).
//   final gate:  "- Motion pass:" says how animate (and choreograph) were used, or why the pass was skipped.

export const MIN_SOURCES = { light: 7, standard: 10, deep: 12 }; // research.md: light 3 client + 2 LT dev + 2 foreign …
export const AREAS = {
  composition: /compos|kompozic|layout|grid|tinklel|hierarch/i,
  colour: /colou?r|spalv|palet/i,
  type: /\btype\b|typograph|tipograf|šrift|font/i,
  functions: /function|feature|funkc/i,
  motion: /motion|judes|animac/i,
};
const URL_RE = /https?:\/\/[^\s)>\]|,]+/g;
const HAS_URL = /https?:\/\/\S/;
const MARK_RE = /\b(verified|assumption)\b|patikrinta|prielaida/i;

function section(md, headingRe) {
  const lines = md.split(/\r?\n/);
  const i = lines.findIndex(l => headingRe.test(l));
  if (i < 0) return null;
  const end = lines.findIndex((l, j) => j > i && /^##\s/.test(l));
  return lines.slice(i, end < 0 ? undefined : end).join('\n');
}

const cells = row => row.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
const filled = s => s.length >= 15 && !/…|\.\.\.|^_+$|^\s*$/.test(s);

export function designBlockers(md, { final } = {}) {
  if (md == null) return ['DESIGN.md missing – run the art-direction step before building'];
  const b = [];
  const research = section(md, /^##\s+Research\b/i);
  if (!research) b.push('DESIGN.md: no "## Research" section (art-direction step 0, references/research.md)');
  else {
    const depth = (research.match(/^\s*-\s*Depth:\s*(light|standard|deep)\b(?![^\n]*\|)/im)
      || research.match(/^##\s+Research\s*\(\s*(?:depth:\s*)?(light|standard|deep)\b(?![^\n]*\|)/im) || [])[1]?.toLowerCase();
    if (!depth) b.push('DESIGN.md Research: choose the depth – "- Depth: light | standard | deep – why" (one value)');
    const urls = new Set(research.match(URL_RE) || []);
    const min = MIN_SOURCES[depth || 'light'];
    if (urls.size < min) b.push(`DESIGN.md Research: ${urls.size} source links, ${depth || 'light'} research needs ≥${min} pages actually read (research.md)`);
    const scores = research.match(/\b\d{1,2}\s*\/\s*52\b/g) || [];
    if (scores.length < 2) b.push(`DESIGN.md Research: competitor scores with evaluation.md (x/52) for ≥2 sites – found ${scores.length}`);
    const decisions = section(md.replace(/^###\s+Research\s*(→|->)\s*decisions/im, '## Research → decisions'), /^##\s+Research\s*(→|->)\s*decisions/i);
    if (!decisions) b.push('DESIGN.md: no "### Research → decisions" table (findings applied to the design)');
    else {
      const rows = decisions.split(/\r?\n/).filter(l => /^\s*\|/.test(l) && !/^\s*\|\s*-{3}/.test(l)).slice(1).map(cells);
      const good = rows.filter(([finding = '', , decision = '']) => (HAS_URL.test(finding) || /\bS\d+\b/.test(finding)) && MARK_RE.test(finding) && filled(decision));
      const missing = Object.entries(AREAS).filter(([, re]) => !good.some(([, applied = '']) => re.test(applied))).map(([a]) => a);
      if (missing.length) b.push(`DESIGN.md Research → decisions: no sourced (URL or S#), verified/assumption-marked finding with a concrete decision for: ${missing.join(', ')}`);
    }
  }
  const motion = section(md, /^##\s+Motion plan\b/i);
  if (!motion) b.push('DESIGN.md: no "## Motion plan" section (art-direction step 9)');
  else if (!/personality:\s*[^\s…;)|]/i.test(motion)) b.push('DESIGN.md Motion plan: name the motion personality ("personality: …", web-motion-patterns.md)');
  if (final) {
    const pass = (md.match(/^\s*-\s*Motion pass:\s*(.*)$/im) || [])[1] || '';
    const ok = !/…|\.\.\./.test(pass) && (/^skipped\b.{20,}/i.test(pass) || (/\banimate\b/i.test(pass) && /\bchoreograph\b/i.test(pass) && pass.length >= 40));
    if (!ok) b.push('DESIGN.md: "- Motion pass:" must say what animate changed and whether choreograph was used (or why not) – or "skipped – reason"');
  }
  return b;
}
