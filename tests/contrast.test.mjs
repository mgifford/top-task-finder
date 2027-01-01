/**
 * Color contrast of the design tokens in assets/css/app.css.
 *
 * Text must reach WCAG 2.2 AA (4.5:1) in the light and dark themes, with and
 * without a contrast preference. `prefers-contrast: more` must reach AAA (7:1).
 * `prefers-contrast: less` must be softer than the default, and still reach AA.
 *
 * This checks token values only. It does not replace checking the rendered page.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../assets/css/app.css', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '');

function tokens(source, selector) {
  const start = source.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `${selector} block not found`);
  const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/--color-([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(([, name, value]) => [name, value]),
  );
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const moreStart = css.indexOf('@media (prefers-contrast: more)');
assert.notEqual(moreStart, -1, 'prefers-contrast: more block not found');
const lessStart = css.indexOf('@media (prefers-contrast: less)');
assert.ok(lessStart !== -1 && lessStart < moreStart, 'prefers-contrast: less block not found before more');
const base = css.slice(0, lessStart);
const less = css.slice(lessStart, moreStart);
const more = css.slice(moreStart);

const light = tokens(base, ':root');
const dark = { ...light, ...tokens(base, '[data-theme="dark"]') };
const themes = {
  light,
  dark,
  'light, less contrast': { ...light, ...tokens(less, ':root') },
  'dark, less contrast': { ...dark, ...tokens(less, ':root'), ...tokens(less, '[data-theme="dark"]') },
  'light, more contrast': { ...light, ...tokens(more, ':root') },
  'dark, more contrast': { ...dark, ...tokens(more, ':root'), ...tokens(more, '[data-theme="dark"]') },
};

// [text token, background token]
const TEXT_PAIRS = [
  ['text', 'bg'], ['text', 'bg-panel'],
  ['text-secondary', 'bg'], ['text-secondary', 'bg-panel'], ['text-secondary', 'footer-bg'],
  ['heading', 'bg'], ['heading', 'bg-panel'],
  ['link', 'bg'], ['link', 'bg-panel'], ['link', 'footer-bg'],
  ['link-hover', 'bg'], ['link-hover', 'bg-panel'], ['link-hover', 'footer-bg'],
  ['primary-text', 'primary'], ['primary-text', 'link-hover'],
  ['secondary-text', 'secondary-bg'],
  ['primary', 'info-bg'], ['link-hover', 'info-bg'],
  ['info-text', 'info-bg'], ['success-text', 'success-bg'],
  ['warning-text', 'warning-bg'], ['error-text', 'error-bg'],
];

for (const [theme, values] of Object.entries(themes)) {
  const minimum = theme.endsWith('more contrast') ? 7 : 4.5;
  test(`text tokens reach ${minimum}:1 (${theme})`, () => {
    for (const [fg, bg] of TEXT_PAIRS) {
      const name = `${theme}: ${fg} on ${bg}`;
      assert.ok(values[fg] && values[bg], `${name}: token missing`);
      const ratio = contrast(values[fg], values[bg]);
      assert.ok(ratio >= minimum, `${name} is ${ratio.toFixed(2)}:1, needs ${minimum}:1`);
    }
  });

  test(`control borders and focus reach 3:1 (${theme})`, () => {
    for (const [fg, bg] of [['border-input', 'bg'], ['border-input', 'bg-panel'], ['primary', 'bg'], ['primary', 'bg-panel']]) {
      const ratio = contrast(values[fg], values[bg]);
      assert.ok(ratio >= 3, `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1, needs 3:1`);
    }
  });
}

for (const scheme of ['light', 'dark']) {
  test(`less contrast is softer than the default (${scheme})`, () => {
    const ratio = ({ text, bg }) => contrast(text, bg);
    assert.ok(ratio(themes[`${scheme}, less contrast`]) < ratio(themes[scheme]));
  });
}
