// Theme management with accessibility support
(function() {
  'use strict';

  // Holds a theme only after the visitor uses the toggle. Without it, the page
  // follows the system setting.
  const STORAGE_KEY = 'theme-choice';
  // Earlier versions saved the theme on every visit, chosen or not.
  const OLD_STORAGE_KEY = 'theme-preference';
  const THEME_LIGHT = 'light';
  const THEME_DARK = 'dark';

  function getSystemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? THEME_DARK
      : THEME_LIGHT;
  }

  // Keep an old saved theme only if it differs from the system setting, because
  // then the visitor may have chosen it.
  function migrateOldPreference() {
    const old = localStorage.getItem(OLD_STORAGE_KEY);
    if (!old) return;
    if (old !== getSystemTheme() && !localStorage.getItem(STORAGE_KEY)) {
      localStorage.setItem(STORAGE_KEY, old);
    }
    localStorage.removeItem(OLD_STORAGE_KEY);
  }

  // The visitor's own choice comes first, then the system setting
  function getThemePreference() {
    return localStorage.getItem(STORAGE_KEY) || getSystemTheme();
  }

  // Apply theme to document
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);

    // Update button aria-label for screen readers
    const button = document.getElementById('theme-toggle');
    if (button) {
      const newTheme = theme === THEME_LIGHT ? 'dark' : 'light';
      button.setAttribute('aria-label', `Switch to ${newTheme} mode`);
    }
  }

  // Toggle between themes
  function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === THEME_LIGHT ? THEME_DARK : THEME_LIGHT;
    localStorage.setItem(STORAGE_KEY, newTheme);
    applyTheme(newTheme);
  }

  // Initialize theme on page load
  migrateOldPreference();
  const initialTheme = getThemePreference();
  applyTheme(initialTheme);

  // Set up toggle button when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeToggle);
  } else {
    initializeToggle();
  }

  function initializeToggle() {
    const button = document.getElementById('theme-toggle');
    if (button) {
      button.addEventListener('click', toggleTheme);
    }
  }

  // Watch for system theme changes and update if user hasn't set a preference
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (!localStorage.getItem(STORAGE_KEY)) {
        applyTheme(e.matches ? THEME_DARK : THEME_LIGHT);
      }
    });
  }
})();
