const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

/**
 * Resolve the Chromium executable path across dev and packaged environments.
 * Playwright stores browsers in ms-playwright under the user's local app data.
 */
function findChromiumExecutable() {
  // Check standard Playwright browser locations
  const possibleRoots = [
    // Standard Playwright install path (Windows)
    path.join(process.env.LOCALAPPDATA || '', 'ms-playwright'),
    // Fallback: relative to node_modules
    path.join(__dirname, '..', '..', 'node_modules', 'playwright-core', '.local-browsers'),
    path.join(__dirname, '..', '..', 'node_modules', 'playwright', '.local-browsers'),
  ];

  // If packaged with electron-builder, check extraResources
  if (process.resourcesPath) {
    possibleRoots.unshift(path.join(process.resourcesPath, 'playwright-browsers'));
  }

  for (const root of possibleRoots) {
    if (!fs.existsSync(root)) continue;

    // Look for chromium-XXXX directories (full Chromium, not headless shell)
    const entries = fs.readdirSync(root).filter(d => d.startsWith('chromium-') && !d.includes('headless'));
    for (const dir of entries) {
      // Windows path pattern
      const winPath = path.join(root, dir, 'chrome-win', 'chrome.exe');
      if (fs.existsSync(winPath)) return winPath;

      // Alternative Windows path
      const winPath2 = path.join(root, dir, 'chrome-win64', 'chrome.exe');
      if (fs.existsSync(winPath2)) return winPath2;
    }
  }

  return null;
}

/**
 * Launch Chromium with proper path resolution for both dev and packaged builds.
 */
async function launchBrowser(options = {}) {
  const execPath = findChromiumExecutable();

  if (execPath) {
    return chromium.launch({
      headless: true,
      executablePath: execPath,
      ...options,
    });
  }

  // Fallback: let Playwright try its default resolution
  return chromium.launch({
    headless: true,
    ...options,
  });
}

module.exports = { launchBrowser, findChromiumExecutable };
