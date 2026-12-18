// Generic QA checks driven by qa.config.json. Run by every gate (checkpoint and final).
//
// Accessibility (@a11y, required in qa.config.json by default): axe-core on every page in "pages".
//   "a11y": { "tags": [...axe tags], "disableRules": ["rule-id"], "exclude": ["css selector"] }
//   Failure message lists: page, rule (impact), element selector, short help text.
//   Also part of @a11y: reflow at 320 CSS px (WCAG 1.4.10, = 400 % zoom) without horizontal scroll (mobile project only).
//
// Primary CTA (@cta, optional): off while "primaryCta" is null. Enable per project:
//   "primaryCta": { "selector": "[data-testid=primary-cta]", "pages": [""], "dismiss": null }
//   Checks at 390×844 (mobile project) and 1440×900 (desktop project) before any scrolling: the CTA is visible,
//   fully inside the viewport and not covered, and the page's single H1 is fully inside the first screen.
//   The final gate requires primaryCta to be set; @cta then becomes a required feature.
//   "dismiss": optional selector clicked first (e.g. a cookie banner's reject button), only if it is visible.
//
// Fonts in use (@fonts, required by every gate): for every visible text's family/weight/style the first family of its
// font-family stack is a loaded self-hosted @font-face with that weight and style and the Lithuanian letters.
//   "fonts": { "system": ["Georgia"] } – deliberate system fonts (reason in DESIGN.md); unused fonts are never required.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { fontIssues, LT_CHARS } from '../scripts/fonts-check.mjs';

const CFG = JSON.parse(readFileSync('qa.config.json', 'utf8'));
const A11Y = { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], disableRules: [], exclude: [], ...(CFG.a11y || {}) };
const go = (page, p) => page.goto(p || './', { waitUntil: 'load' });

test.describe('accessibility @a11y', () => {
  for (const path of CFG.pages) {
    test(`/${path}: no axe violations`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' }); // final state of entrance animations, no mid-fade contrast
      await go(page, path);
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      let axe = new AxeBuilder({ page }).withTags(A11Y.tags);
      if (A11Y.disableRules.length) axe = axe.disableRules(A11Y.disableRules);
      for (const sel of A11Y.exclude) axe = axe.exclude(sel);
      const { violations } = await axe.analyze();
      const lines = violations.flatMap(v => v.nodes.slice(0, 3).map(n =>
        `/${path} ${v.id} (${v.impact}) → ${n.target.join(' ')} – ${v.help}`));
      const more = violations.reduce((s, v) => s + Math.max(0, v.nodes.length - 3), 0);
      const summary = `axe: ${lines.join(' | ')}${more ? ` | +${more} more nodes` : ''}`;
      expect(lines, summary).toEqual([]);
    });
    // WCAG 1.4.10 reflow: 320 CSS px = 1280 px at 400 % zoom; no horizontal scrolling, nothing wider than the viewport.
    test(`/${path}: reflows at 320 px (400 % zoom) without horizontal scroll`, async ({ page }, info) => {
      test.skip(info.project.name !== 'mobile', 'checked once, in the mobile project');
      await page.setViewportSize({ width: 320, height: 640 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await go(page, path);
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      const r = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const sw = document.scrollingElement.scrollWidth;
        const wide = [...document.querySelectorAll('body *')].filter(el => {
          const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || s.position === 'fixed') return false;
          const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.right > vw + 1)) return false;
          // deliberately clipped (carousel, scroller): an ancestor clips overflow and itself fits the viewport
          for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
            if (getComputedStyle(a).overflowX !== 'visible' && a.getBoundingClientRect().right <= vw + 1) return false;
          }
          return true;
        }).slice(0, 3).map(el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''));
        return { vw, sw, wide };
      });
      expect(r.sw <= r.vw + 1 && r.wide.length === 0, `/${path} at 320 px: scrollWidth ${r.sw} > ${r.vw}; overflowing: ${r.wide.join(', ')}`).toBe(true);
    });
  }
});

test.describe('H1 and primary CTA above the fold @cta', () => {
  const cta = CFG.primaryCta;
  const VIEWPORT = { mobile: [390, 844], desktop: [1440, 900] };
  for (const path of cta?.pages || ['']) {
    test(`/${path}: H1 and primary CTA visible and uncovered in the first screen`, async ({ page }, info) => {
      test.skip(!cta?.selector, 'primaryCta not set in qa.config.json'); // the gate blocks this in --final
      const [W, H] = VIEWPORT[info.project.name] || [390, 844];
      await page.setViewportSize({ width: W, height: H });
      await go(page, path);
      await page.evaluate(() => document.fonts?.ready).catch(() => {});
      if (cta.dismiss) {
        const d = page.locator(cta.dismiss).first();
        if (await d.isVisible()) await d.click();
      }
      const el = page.locator(cta.selector).first();
      await expect(el, `CTA ${cta.selector} on /${path}`).toBeVisible();
      const r = await el.evaluate(node => {
        const b = node.getBoundingClientRect();
        const pts = [[0.5, 0.5], [0.15, 0.5], [0.85, 0.5]].map(([fx, fy]) => [b.left + b.width * fx, b.top + b.height * fy]);
        const coveredBy = pts.map(([x, y]) => document.elementFromPoint(x, y))
          .filter(hit => !hit || !(hit === node || node.contains(hit)))
          .map(hit => hit ? `${hit.tagName.toLowerCase()}${hit.id ? '#' + hit.id : ''}${hit.className && typeof hit.className === 'string' ? '.' + hit.className.trim().split(/\s+/).join('.') : ''}` : 'outside viewport');
        return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, scrollY: window.scrollY, coveredBy };
      });
      expect(r.scrollY, 'page must not be scrolled on load').toBe(0);
      const inside = r.top >= 0 && r.left >= 0 && r.bottom <= H && r.right <= W;
      expect(inside, `CTA /${path} not fully in the first screen: top ${Math.round(r.top)}, bottom ${Math.round(r.bottom)} (viewport ${W}×${H})`).toBe(true);
      expect(r.coveredBy, `CTA /${path} covered by: ${[...new Set(r.coveredBy)].join(', ')}`).toEqual([]);
      const h1 = page.locator('h1');
      await expect(h1, `/${path} must have exactly one H1`).toHaveCount(1);
      const hb = await h1.evaluate(n => { const b = n.getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; });
      expect(hb.top >= 0 && hb.bottom <= H, `H1 /${path} not fully in the first screen: top ${Math.round(hb.top)}, bottom ${Math.round(hb.bottom)} (viewport ${W}×${H})`).toBe(true);
    });
  }
});

test.describe('fonts in use @fonts', () => {
  for (const path of CFG.pages) {
    test(`/${path}: fonts in use are loaded with their weights and Lithuanian letters`, async ({ page }) => {
      await go(page, path);
      const { used, faces } = await page.evaluate(async LT => {
        await document.fonts.ready;
        const combos = new Map();
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n; (n = walker.nextNode());) {
          const el = n.parentElement;
          if (!el || !n.nodeValue.trim() || el.closest('script,style,noscript,template')) continue;
          const cs = getComputedStyle(el);
          if (cs.visibility === 'hidden' || !el.getClientRects().length) continue;
          const family = cs.fontFamily.split(',')[0].trim().replace(/^["']|["']$/g, '');
          const key = `${family}|${cs.fontWeight}|${cs.fontStyle}`;
          if (!combos.has(key)) combos.set(key, { family, weight: cs.fontWeight, style: cs.fontStyle,
            sample: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : '') });
        }
        for (const c of combos.values()) await document.fonts.load(`${c.style} ${c.weight} 16px "${c.family}"`, `${LT}Aa`).catch(() => {});
        await document.fonts.ready;
        return { used: [...combos.values()],
          faces: [...document.fonts].map(f => ({ family: f.family, weight: f.weight, style: f.style, unicodeRange: f.unicodeRange, status: f.status })) };
      }, LT_CHARS);
      const issues = fontIssues(used, faces, CFG.fonts || {});
      expect(issues, `fonts: ${issues.join(' | ')}`).toEqual([]);
    });
  }
});
