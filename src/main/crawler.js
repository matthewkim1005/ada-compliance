const { launchBrowser } = require('./browserHelper');
const { runAxeOnLivePage } = require('./axeAuditor');

async function crawlPages(config, sendProgress, signal) {
  const { url, crawlDepth, maxPages } = config;
  const baseUrl = new URL(url);
  const baseDomain = baseUrl.hostname;

  const browser = await launchBrowser();
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: 'ComplianceChecker/1.0',
  });

  const visited = new Set();
  const queue = [{ url: normalizeUrl(url), depth: 0 }];
  const pages = [];

  try {
    while (queue.length > 0 && visited.size < maxPages) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

      const { url: currentUrl, depth } = queue.shift();
      if (visited.has(currentUrl)) continue;
      visited.add(currentUrl);

      sendProgress(`Crawling (${visited.size}/${maxPages}): ${currentUrl}`);

      const page = await context.newPage();
      try {
        await page.goto(currentUrl, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(1000);

        const pageTitle = await page.title();
        const html = await page.content();
        const screenshot = await page.screenshot({ type: 'png', fullPage: false });

        // Run axe-core on the live page while styles/images are loaded —
        // re-rendering saved HTML later would break contrast and image checks.
        let axeResults = null;
        try {
          sendProgress(`Running axe-core checks on live page...`);
          axeResults = await runAxeOnLivePage(page);
          sendProgress(`axe-core: ${axeResults.violations.length} violation(s), ${axeResults.passes.length} pass(es)`);
        } catch (err) {
          sendProgress(`axe-core failed on ${currentUrl}: ${err.message}`);
        }

        pages.push({
          url: currentUrl,
          title: pageTitle,
          html,
          screenshot: screenshot.toString('base64'),
          axeResults,
        });

        if (depth < crawlDepth) {
          const links = await discoverLinks(page, baseDomain);
          for (const link of links) {
            const normalized = normalizeUrl(link);
            if (!visited.has(normalized) && !queue.some(q => q.url === normalized)) {
              queue.push({ url: normalized, depth: depth + 1 });
            }
          }
          sendProgress(`Found ${queue.length} pages in queue`);
        }
      } catch (err) {
        sendProgress(`Failed to load ${currentUrl}: ${err.message}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  return pages;
}

async function discoverLinks(page, baseDomain) {
  const links = await page.evaluate((domain) => {
    const anchors = Array.from(document.querySelectorAll('a[href]'));
    return anchors
      .map(a => {
        try {
          const url = new URL(a.href, window.location.origin);
          if (url.hostname === domain && (url.protocol === 'http:' || url.protocol === 'https:')) {
            url.hash = '';
            return url.href;
          }
        } catch {}
        return null;
      })
      .filter(Boolean);
  }, baseDomain);

  return [...new Set(links)];
}

function normalizeUrl(urlStr) {
  try {
    const url = new URL(urlStr);
    url.hash = '';
    let pathname = url.pathname;
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }
    url.pathname = pathname;
    return url.href;
  } catch {
    return urlStr;
  }
}

module.exports = { crawlPages };
