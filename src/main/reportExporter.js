function exportReport(results, format) {
  if (format === 'json') {
    return JSON.stringify(results, null, 2);
  }
  return generateHtmlReport(results);
}

function generateHtmlReport(results) {
  const totalViolations = results.reduce((sum, r) => sum + r.summary.totalViolations, 0);
  const totalPasses = results.reduce((sum, r) => sum + (r.summary.totalPasses || 0), 0);
  const totalCritical = results.reduce((sum, r) => sum + r.summary.critical, 0);
  const totalSerious = results.reduce((sum, r) => sum + r.summary.serious, 0);
  const totalReviewItems = results.reduce((sum, r) => sum + (r.summary.totalReviewItems || 0), 0);

  const pagesHtml = results.map((pageResult, idx) => `
    <div class="page-section">
      <h2>Page ${idx + 1}: ${escapeHtml(pageResult.title || pageResult.url)}</h2>
      <p class="page-url"><a href="${escapeHtml(pageResult.url)}">${escapeHtml(pageResult.url)}</a></p>
      <p class="page-meta">Scanned: ${pageResult.timestamp}</p>

      <div class="summary-bar">
        <span class="badge critical">${pageResult.summary.critical} Critical</span>
        <span class="badge serious">${pageResult.summary.serious} Serious</span>
        <span class="badge moderate">${pageResult.summary.moderate} Moderate</span>
        <span class="badge minor">${pageResult.summary.minor} Minor</span>
        <span class="badge passed">${pageResult.summary.totalPasses || 0} Passed</span>
        <span class="badge review">${pageResult.summary.totalReviewItems || 0} Manual Review</span>
      </div>

      ${pageResult.axe.violations.length > 0 ? `
        <h3>Automated Violations (axe-core)</h3>
        <div class="violations-list">
          ${pageResult.axe.violations.map(v => `
            <div class="violation ${v.impact}">
              <div class="violation-header">
                <span class="impact-badge ${v.impact}">${v.impact}</span>
                <strong>${escapeHtml(v.checkDescription.what)}</strong>
              </div>
              <div class="check-description">
                <span class="check-label">What:</span> ${escapeHtml(v.checkDescription.what)}<br/>
                <span class="check-label">How:</span> ${escapeHtml(v.checkDescription.how)}
              </div>
              ${(v.wcagCriteria && v.wcagCriteria.length > 0) ? `
                <p><strong>WCAG:</strong> ${v.wcagCriteria.map(c => escapeHtml(c)).join(' | ')}</p>
              ` : ''}
              <p>${escapeHtml(v.description)}</p>
              <p class="help-text">${escapeHtml(v.help)} &mdash; <a href="${escapeHtml(v.helpUrl)}">Learn more</a></p>
              <details>
                <summary>${v.nodes.length} element(s) affected</summary>
                <ul>
                  ${v.nodes.map(n => `
                    <li>
                      <code>${escapeHtml(n.html)}</code>
                      <p class="failure-summary">${escapeHtml(n.failureSummary || '')}</p>
                    </li>
                  `).join('')}
                </ul>
              </details>
            </div>
          `).join('')}
        </div>
      ` : '<p class="no-issues">No automated violations found.</p>'}

      ${pageResult.ai.length > 0 ? `
        <h3>AI-Powered Analysis</h3>
        <div class="violations-list">
          ${pageResult.ai.map(f => `
            <div class="violation ${f.impact || 'moderate'}">
              <div class="violation-header">
                <span class="impact-badge ${f.impact || 'moderate'}">${f.impact || 'unknown'}</span>
                <strong>${escapeHtml(f.checkDescription.what)}</strong>
              </div>
              <div class="check-description">
                <span class="check-label">What:</span> ${escapeHtml(f.checkDescription.what)}<br/>
                <span class="check-label">How:</span> ${escapeHtml(f.checkDescription.how)}
              </div>
              <p>${escapeHtml(f.description)}</p>
              <p><strong>Element:</strong> <code>${escapeHtml(f.element || 'N/A')}</code></p>
              <p><strong>WCAG:</strong> ${escapeHtml(f.wcagCriteria || 'N/A')}</p>
              <p class="recommendation"><strong>Recommendation:</strong> ${escapeHtml(f.recommendation || '')}</p>
            </div>
          `).join('')}
        </div>
      ` : '<p class="no-issues">No AI findings.</p>'}

      ${pageResult.axe.passes && pageResult.axe.passes.length > 0 ? `
        <h3>Passed Checks</h3>
        <div class="passed-grid">
          ${pageResult.axe.passes.map(p => `
            <div class="passed-item">
              <span class="pass-check">&#10003;</span>
              <div>
                <strong>${escapeHtml(p.checkDescription?.what || p.id)}</strong>
                <div class="passed-detail">${escapeHtml(p.description || p.help)}</div>
                ${p.checkDescription ? `
                  <div class="check-description compact">
                    <span class="check-label">How:</span> ${escapeHtml(p.checkDescription.how)}
                  </div>
                ` : ''}
                <div class="passed-count">${p.nodes} element(s) checked</div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${pageResult.humanReview && pageResult.humanReview.length > 0 ? `
        <h3>Manual Review Required</h3>
        <div class="review-intro-box">
          These items require human judgment. Automated tools can detect the <em>presence</em> of elements
          but cannot evaluate their <em>quality</em> or real-world usability.
        </div>
        ${generateReviewCategoriesHtml(pageResult.humanReview)}
      ` : ''}
    </div>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>ADA/WCAG Compliance Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #1e293b; line-height: 1.6; padding: 2rem; }
    .report-header { background: linear-gradient(135deg, #1e293b 0%, #334155 100%); color: white; padding: 2rem; border-radius: 12px; margin-bottom: 2rem; }
    .report-header h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
    .report-header p { opacity: 0.8; }
    .overview { display: flex; gap: 1rem; margin-bottom: 2rem; flex-wrap: wrap; }
    .overview-card { background: white; border-radius: 8px; padding: 1.25rem; flex: 1; min-width: 120px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); text-align: center; }
    .overview-card .number { font-size: 2rem; font-weight: 700; }
    .overview-card .label { font-size: 0.875rem; color: #64748b; }
    .page-section { background: white; border-radius: 8px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .page-section h2 { font-size: 1.25rem; margin-bottom: 0.25rem; }
    .page-url { color: #3b82f6; margin-bottom: 0.25rem; }
    .page-url a { color: inherit; }
    .page-meta { font-size: 0.8rem; color: #94a3b8; margin-bottom: 1rem; }
    .summary-bar { display: flex; gap: 0.5rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .badge { padding: 0.25rem 0.75rem; border-radius: 999px; font-size: 0.8rem; font-weight: 600; }
    .badge.critical { background: #fef2f2; color: #dc2626; }
    .badge.serious { background: #fff7ed; color: #ea580c; }
    .badge.moderate { background: #fefce8; color: #ca8a04; }
    .badge.minor { background: #f0f9ff; color: #0284c7; }
    .badge.passed { background: #f0fdf4; color: #16a34a; }
    .badge.review { background: #fffbeb; color: #d97706; }
    h3 { font-size: 1.1rem; margin: 1.5rem 0 1rem; color: #334155; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.5rem; }
    .violations-list { display: flex; flex-direction: column; gap: 1rem; }
    .violation { border: 1px solid #e2e8f0; border-radius: 8px; padding: 1rem; border-left: 4px solid #94a3b8; }
    .violation.critical { border-left-color: #dc2626; }
    .violation.serious { border-left-color: #ea580c; }
    .violation.moderate { border-left-color: #ca8a04; }
    .violation.minor { border-left-color: #0284c7; }
    .violation-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem; }
    .impact-badge { padding: 0.125rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600; text-transform: uppercase; }
    .impact-badge.critical { background: #fef2f2; color: #dc2626; }
    .impact-badge.serious { background: #fff7ed; color: #ea580c; }
    .impact-badge.moderate { background: #fefce8; color: #ca8a04; }
    .impact-badge.minor { background: #f0f9ff; color: #0284c7; }
    .check-description { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.75rem; margin-bottom: 0.75rem; font-size: 0.85rem; }
    .check-description.compact { padding: 0.5rem; font-size: 0.8rem; margin-top: 0.375rem; margin-bottom: 0; }
    .check-label { font-weight: 600; color: #475569; }
    .help-text { font-size: 0.85rem; color: #64748b; margin-top: 0.5rem; }
    .help-text a { color: #3b82f6; }
    .recommendation { background: #f0fdf4; padding: 0.5rem; border-radius: 4px; margin-top: 0.5rem; font-size: 0.9rem; }
    code { background: #f1f5f9; padding: 0.125rem 0.375rem; border-radius: 3px; font-size: 0.8rem; word-break: break-all; }
    details { margin-top: 0.5rem; }
    summary { cursor: pointer; color: #3b82f6; font-size: 0.9rem; }
    details ul { margin: 0.5rem 0 0 1.5rem; }
    details li { margin-bottom: 0.5rem; }
    .failure-summary { font-size: 0.8rem; color: #64748b; margin-top: 0.25rem; }
    .no-issues { color: #16a34a; font-style: italic; }

    /* Passed checks */
    .passed-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 0.75rem; }
    .passed-item { display: flex; gap: 0.75rem; padding: 0.75rem; border: 1px solid #dcfce7; border-left: 3px solid #16a34a; border-radius: 6px; background: #f0fdf4; }
    .pass-check { color: #16a34a; font-size: 1.25rem; font-weight: bold; flex-shrink: 0; line-height: 1.2; }
    .passed-detail { font-size: 0.8rem; color: #64748b; margin-top: 0.125rem; }
    .passed-count { font-size: 0.75rem; color: #94a3b8; margin-top: 0.25rem; }

    /* Manual review */
    .review-intro-box { background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 0.75rem 1rem; margin-bottom: 1rem; font-size: 0.9rem; color: #92400e; }
    .review-intro-box em { font-weight: 600; font-style: normal; }
    .review-category-header { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin: 1rem 0 0.5rem; padding-bottom: 0.25rem; border-bottom: 1px solid #e2e8f0; }
    .review-item { border: 1px solid #fde68a; border-left: 3px solid #f59e0b; border-radius: 6px; padding: 0.875rem; margin-bottom: 0.625rem; }
    .review-item-header { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.375rem; }
    .review-item-header strong { font-size: 0.95rem; }
    .review-wcag-tag { font-size: 0.7rem; color: #92400e; background: #fef3c7; padding: 0.1rem 0.4rem; border-radius: 3px; font-family: monospace; }
    .review-item-desc { font-size: 0.85rem; color: #475569; margin-bottom: 0.5rem; }
    .review-context-tag { font-size: 0.8rem; color: #3b82f6; font-style: italic; margin-bottom: 0.375rem; }
    .review-how-to { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; padding: 0.625rem; font-size: 0.85rem; color: #1e40af; }
    .review-how-to strong { color: #1e3a5f; }
  </style>
</head>
<body>
  <div class="report-header">
    <h1>ADA/WCAG Compliance Report</h1>
    <p>Generated: ${new Date().toLocaleString()} | Pages Audited: ${results.length}</p>
  </div>

  <div class="overview">
    <div class="overview-card">
      <div class="number">${results.length}</div>
      <div class="label">Pages Audited</div>
    </div>
    <div class="overview-card">
      <div class="number" style="color:#dc2626">${totalViolations}</div>
      <div class="label">Violations</div>
    </div>
    <div class="overview-card">
      <div class="number" style="color:#dc2626">${totalCritical}</div>
      <div class="label">Critical</div>
    </div>
    <div class="overview-card">
      <div class="number" style="color:#ea580c">${totalSerious}</div>
      <div class="label">Serious</div>
    </div>
    <div class="overview-card">
      <div class="number" style="color:#16a34a">${totalPasses}</div>
      <div class="label">Passed</div>
    </div>
    <div class="overview-card">
      <div class="number" style="color:#d97706">${totalReviewItems}</div>
      <div class="label">Manual Review</div>
    </div>
  </div>

  ${pagesHtml}
</body>
</html>`;
}

function generateReviewCategoriesHtml(items) {
  const categories = {};
  items.forEach(item => {
    if (!categories[item.category]) categories[item.category] = [];
    categories[item.category].push(item);
  });

  return Object.entries(categories).map(([category, categoryItems]) => `
    <div class="review-category-header">${escapeHtml(category)}</div>
    ${categoryItems.map(item => `
      <div class="review-item">
        <div class="review-item-header">
          <span>&#128065;</span>
          <strong>${escapeHtml(item.title)}</strong>
          <span class="review-wcag-tag">${escapeHtml(item.wcag)}</span>
        </div>
        <div class="review-item-desc">${escapeHtml(item.description)}</div>
        ${item.context ? `<div class="review-context-tag">${escapeHtml(item.context)}</div>` : ''}
        <div class="review-how-to">
          <strong>How to check:</strong> ${escapeHtml(item.tip)}
        </div>
      </div>
    `).join('')}
  `).join('');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

module.exports = { exportReport };
