const { crawlPages } = require('./crawler');
const { runAIChecks } = require('./aiAuditor');
const { generateHumanReview } = require('./humanReview');

async function runAudit(config, sendProgress, sendResult, signal) {
  sendProgress('Phase 1: Crawling pages...');
  const pages = await crawlPages(config, sendProgress, signal);
  sendProgress(`Crawling complete. Found ${pages.length} page(s).`);

  if (pages.length === 0) {
    sendProgress('No pages found to audit.');
    return;
  }

  for (let i = 0; i < pages.length; i++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

    const pageData = pages[i];
    sendProgress(`\nPhase 2: Auditing page ${i + 1}/${pages.length}: ${pageData.url}`);

    // axe-core already ran on the live page during the crawl
    const axeResults = pageData.axeResults || { violations: [], passes: [], incomplete: [] };

    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');

    let aiFindings = [];
    if (config.apiKey) {
      const providerLabel = config.aiProvider === 'openai' ? 'OpenAI' : 'Anthropic';
      sendProgress(`Running AI-powered analysis (${providerLabel})...`);
      aiFindings = await runAIChecks(pageData, config.apiKey, config.aiProvider, sendProgress);
      sendProgress(`AI analysis: ${aiFindings.length} finding(s)`);
    } else {
      sendProgress('Skipping AI analysis (no API key provided)');
    }

    sendProgress('Generating manual review checklist...');
    const humanReview = generateHumanReview(pageData, axeResults);
    sendProgress(`Manual review: ${humanReview.length} item(s) to check`);

    const result = {
      url: pageData.url,
      title: pageData.title,
      timestamp: new Date().toISOString(),
      axe: axeResults,
      ai: aiFindings,
      humanReview,
      summary: {
        totalViolations: axeResults.violations.length + aiFindings.length,
        totalPasses: axeResults.passes.length,
        totalReviewItems: humanReview.length,
        critical: axeResults.violations.filter(v => v.impact === 'critical').length +
                  aiFindings.filter(f => f.impact === 'critical').length,
        serious: axeResults.violations.filter(v => v.impact === 'serious').length +
                 aiFindings.filter(f => f.impact === 'serious').length,
        moderate: axeResults.violations.filter(v => v.impact === 'moderate').length +
                  aiFindings.filter(f => f.impact === 'moderate').length,
        minor: axeResults.violations.filter(v => v.impact === 'minor').length +
               aiFindings.filter(f => f.impact === 'minor').length,
      },
    };

    sendResult(result);
  }

  sendProgress(`\nAudit complete. Audited ${pages.length} page(s).`);
}

module.exports = { runAudit };
