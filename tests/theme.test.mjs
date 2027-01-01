/**
 * The page must follow the system's light or dark setting until the visitor uses
 * the theme toggle. Saving the system setting as if it were a choice would stop
 * later changes from taking effect.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../assets/js/theme.js', import.meta.url), 'utf8');

// Load theme.js as a page visit would, keeping `saved` between visits.
function visit(system, saved) {
  let click;
  let systemChange;
  const attributes = {};
  const button = {
    setAttribute() {},
    addEventListener: (_type, handler) => { click = handler; },
  };
  vm.runInNewContext(source, {
    window: {
      matchMedia: () => ({
        matches: system === 'dark',
        addEventListener: (_type, handler) => { systemChange = handler; },
      }),
    },
    document: {
      readyState: 'complete',
      documentElement: {
        setAttribute: (name, value) => { attributes[name] = value; },
        getAttribute: (name) => attributes[name],
      },
      getElementById: () => button,
    },
    localStorage: {
      getItem: (key) => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: (key) => saved.delete(key),
    },
  });
  return {
    theme: () => attributes['data-theme'],
    toggle: () => click(),
    changeSystem: (value) => systemChange({ matches: value === 'dark' }),
  };
}

test('follows the system setting on each visit, and while the page is open', () => {
  const saved = new Map();
  const first = visit('light', saved);
  assert.equal(first.theme(), 'light');
  first.changeSystem('dark');
  assert.equal(first.theme(), 'dark');
  assert.equal(visit('dark', saved).theme(), 'dark');
  assert.equal(visit('light', saved).theme(), 'light');
});

test('keeps the theme chosen with the toggle', () => {
  const saved = new Map();
  const page = visit('light', saved);
  page.toggle();
  assert.equal(page.theme(), 'dark');
  page.changeSystem('light');
  assert.equal(page.theme(), 'dark');
  assert.equal(visit('light', saved).theme(), 'dark');
});

test('drops an old saved theme that matches the system, and keeps one that differs', () => {
  const matching = new Map([['theme-preference', 'light']]);
  assert.equal(visit('light', matching).theme(), 'light');
  assert.equal(visit('dark', matching).theme(), 'dark');

  const differing = new Map([['theme-preference', 'dark']]);
  assert.equal(visit('light', differing).theme(), 'dark');
  assert.equal(visit('light', differing).theme(), 'dark');
});
