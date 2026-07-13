import React, { useState, useMemo } from 'react';

const IMPACT_ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3, unknown: 4 };
const IMPACT_LEVELS = ['critical', 'serious', 'moderate', 'minor'];

function ResultsView({ results }) {
  const [impactFilter, setImpactFilter] = useState(new Set(IMPACT_LEVELS));
  const [sourceFilter, setSourceFilter] = useState('all');
  const [searchText, setSearchText] = useState('');

  if (results.length === 0) {
    return <div className="no-violations">No results yet. Run an audit to see findings.</div>;
  }

  const toggleImpact = (level) => {
    setImpactFilter(prev => {
      const next = new Set(prev);
      if (next.has(level)) next.delete(level);
      else next.add(level);
      return next;
    });
  };

  return (
    <div>
      <AuditSummary results={results} />

      <div className="filter-bar">
        <div className="filter-group">
          {IMPACT_LEVELS.map(level => (
            <button
              key={level}
              className={`filter-chip ${level} ${impactFilter.has(level) ? 'on' : 'off'}`}
              onClick={() => toggleImpact(level)}
              title={`Toggle ${level} findings`}
            >
              {level}
            </button>
          ))}
        </div>
        <div className="filter-group">
          <button
            className={`filter-chip neutral ${sourceFilter === 'all' ? 'on' : 'off'}`}
            onClick={() => setSourceFilter('all')}
          >
            All sources
          </button>
          <button
            className={`filter-chip neutral ${sourceFilter === 'axe' ? 'on' : 'off'}`}
            onClick={() => setSourceFilter('axe')}
          >
            axe-core
          </button>
          <button
            className={`filter-chip neutral ${sourceFilter === 'ai' ? 'on' : 'off'}`}
            onClick={() => setSourceFilter('ai')}
          >
            AI
          </button>
        </div>
        <input
          type="search"
          className="filter-search"
          placeholder="Search findings..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
      </div>

      {results.map((pageResult, idx) => (
        <PageResult
          key={idx}
          result={pageResult}
          index={idx}
          impactFilter={impactFilter}
          sourceFilter={sourceFilter}
          searchText={searchText.toLowerCase()}
        />
      ))}
    </div>
  );
}

/** Aggregate dashboard: totals and the most frequent issues across all pages. */
function AuditSummary({ results }) {
  const stats = useMemo(() => {
    const totals = { critical: 0, serious: 0, moderate: 0, minor: 0, passed: 0 };
    const issueCounts = {};

    for (const r of results) {
      totals.critical += r.summary.critical;
      totals.serious += r.summary.serious;
      totals.moderate += r.summary.moderate;
      totals.minor += r.summary.minor;
      totals.passed += r.summary.totalPasses || 0;

      for (const v of r.axe.violations) {
        const key = v.checkDescription?.what || v.id;
        if (!issueCounts[key]) issueCounts[key] = { count: 0, impact: v.impact };
        issueCounts[key].count += v.nodes.length || 1;
      }
      for (const f of r.ai) {
        const key = f.checkDescription?.what || f.id;
        if (!issueCounts[key]) issueCounts[key] = { count: 0, impact: f.impact };
        issueCounts[key].count += 1;
      }
    }

    const topIssues = Object.entries(issueCounts)
      .sort((a, b) => {
        const impactDiff = (IMPACT_ORDER[a[1].impact] ?? 4) - (IMPACT_ORDER[b[1].impact] ?? 4);
        return impactDiff !== 0 ? impactDiff : b[1].count - a[1].count;
      })
      .slice(0, 5);

    return { totals, topIssues };
  }, [results]);

  return (
    <div className="audit-summary">
      <div className="summary-cards">
        <div className="summary-card">
          <div className="summary-number">{results.length}</div>
          <div className="summary-label">Pages</div>
        </div>
        <div className="summary-card critical">
          <div className="summary-number">{stats.totals.critical}</div>
          <div className="summary-label">Critical</div>
        </div>
        <div className="summary-card serious">
          <div className="summary-number">{stats.totals.serious}</div>
          <div className="summary-label">Serious</div>
        </div>
        <div className="summary-card moderate">
          <div className="summary-number">{stats.totals.moderate}</div>
          <div className="summary-label">Moderate</div>
        </div>
        <div className="summary-card minor">
          <div className="summary-number">{stats.totals.minor}</div>
          <div className="summary-label">Minor</div>
        </div>
        <div className="summary-card passed">
          <div className="summary-number">{stats.totals.passed}</div>
          <div className="summary-label">Passed</div>
        </div>
      </div>

      {stats.topIssues.length > 0 && (
        <div className="top-issues">
          <div className="top-issues-title">Most affected areas (fix these first)</div>
          {stats.topIssues.map(([name, info], i) => (
            <div key={i} className="top-issue-row">
              <span className={`impact-tag ${info.impact || 'moderate'}`}>{info.impact || '?'}</span>
              <span className="top-issue-name">{name}</span>
              <span className="top-issue-count">{info.count} occurrence(s)</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PageResult({ result, index, impactFilter, sourceFilter, searchText }) {
  const [expanded, setExpanded] = useState(true);
  const [activeSection, setActiveSection] = useState('violations');

  // Merge axe + AI findings into one severity-sorted list for faster triage.
  const filteredFindings = useMemo(() => {
    const axeFindings = (sourceFilter === 'ai') ? [] :
      result.axe.violations.map(v => ({ ...v, source: 'axe' }));
    const aiFindings = (sourceFilter === 'axe') ? [] :
      result.ai.map(f => ({ ...f, source: 'ai' }));

    return [...axeFindings, ...aiFindings]
      .filter(f => impactFilter.has(f.impact) || !IMPACT_LEVELS.includes(f.impact))
      .filter(f => {
        if (!searchText) return true;
        const haystack = [
          f.id, f.description, f.help,
          f.checkDescription?.what, f.checkDescription?.how,
          ...(f.wcagCriteria || []),
        ].join(' ').toLowerCase();
        return haystack.includes(searchText);
      })
      .sort((a, b) => (IMPACT_ORDER[a.impact] ?? 4) - (IMPACT_ORDER[b.impact] ?? 4));
  }, [result, impactFilter, sourceFilter, searchText]);

  return (
    <div className="page-result">
      <div className="page-result-header" onClick={() => setExpanded(!expanded)}>
        <div>
          <div className="page-title">
            {expanded ? '▼' : '▶'} Page {index + 1}: {result.title || 'Untitled'}
          </div>
          <div className="page-url-label">{result.url}</div>
        </div>
        <div className="impact-counts">
          {result.summary.critical > 0 && (
            <span className="impact-pill critical">{result.summary.critical} critical</span>
          )}
          {result.summary.serious > 0 && (
            <span className="impact-pill serious">{result.summary.serious} serious</span>
          )}
          {result.summary.moderate > 0 && (
            <span className="impact-pill moderate">{result.summary.moderate} moderate</span>
          )}
          {result.summary.minor > 0 && (
            <span className="impact-pill minor">{result.summary.minor} minor</span>
          )}
          {result.summary.totalPasses > 0 && (
            <span className="impact-pill passed">{result.summary.totalPasses} passed</span>
          )}
          {result.summary.totalViolations === 0 && (
            <span className="impact-pill passed">No issues</span>
          )}
        </div>
      </div>

      {expanded && (
        <div className="page-result-body">
          <div className="result-section-tabs">
            <button
              className={`section-tab ${activeSection === 'violations' ? 'active' : ''}`}
              onClick={() => setActiveSection('violations')}
            >
              Violations ({filteredFindings.length})
            </button>
            <button
              className={`section-tab ${activeSection === 'passed' ? 'active' : ''}`}
              onClick={() => setActiveSection('passed')}
            >
              Passed Checks ({result.summary.totalPasses})
            </button>
            <button
              className={`section-tab ${activeSection === 'review' ? 'active' : ''}`}
              onClick={() => setActiveSection('review')}
            >
              Manual Review ({result.summary.totalReviewItems})
            </button>
          </div>

          {activeSection === 'violations' && (
            <div className="section-content">
              {filteredFindings.length > 0 ? (
                filteredFindings.map((f, i) => (
                  <ViolationCard key={`${f.source}-${i}`} violation={f} type={f.source} />
                ))
              ) : (
                <div className="no-violations">
                  {result.summary.totalViolations === 0
                    ? 'No violations found on this page.'
                    : 'No findings match the current filters.'}
                </div>
              )}
            </div>
          )}

          {activeSection === 'passed' && (
            <div className="section-content">
              {result.axe.passes && result.axe.passes.length > 0 ? (
                <div className="passed-checks-grid">
                  {result.axe.passes.map((p, i) => (
                    <PassedCheckCard key={i} check={p} />
                  ))}
                </div>
              ) : (
                <div className="no-violations">No automated checks reported as passed.</div>
              )}
            </div>
          )}

          {activeSection === 'review' && (
            <div className="section-content">
              <div className="review-intro">
                These items require human judgment — automated tools can detect the <em>presence</em> of
                elements but cannot evaluate their <em>quality</em> or real-world usability. Walk through
                each item and verify manually.
              </div>
              {result.humanReview && result.humanReview.length > 0 ? (
                <HumanReviewList items={result.humanReview} />
              ) : (
                <div className="no-violations">No manual review items generated.</div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function PassedCheckCard({ check }) {
  return (
    <div className="passed-card">
      <div className="passed-card-header">
        <span className="pass-icon">{'✅'}</span>
        <span className="passed-name">{check.checkDescription?.what || check.id}</span>
      </div>
      <div className="passed-desc">{check.description || check.help}</div>
      {check.checkDescription && (
        <div className="check-desc compact">
          <strong>How: </strong>{check.checkDescription.how}
        </div>
      )}
      <div className="passed-meta">{check.nodes} element(s) checked</div>
    </div>
  );
}

function HumanReviewList({ items }) {
  const categories = {};
  items.forEach(item => {
    if (!categories[item.category]) categories[item.category] = [];
    categories[item.category].push(item);
  });

  return (
    <div className="review-list">
      {Object.entries(categories).map(([category, categoryItems]) => (
        <div key={category} className="review-category">
          <div className="review-category-title">{category}</div>
          {categoryItems.map((item, i) => (
            <HumanReviewCard key={i} item={item} />
          ))}
        </div>
      ))}
    </div>
  );
}

function HumanReviewCard({ item }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="review-card">
      <div className="review-card-header" onClick={() => setExpanded(!expanded)}>
        <span className="review-icon">{'👁'}</span>
        <div className="review-card-title">
          <span className="review-name">{item.title}</span>
          <span className="review-wcag">{item.wcag}</span>
        </div>
        <span className="review-expand">{expanded ? '▼' : '▶'}</span>
      </div>
      <div className="review-card-desc">{item.description}</div>
      {item.context && (
        <div className="review-context">{item.context}</div>
      )}
      {expanded && (
        <div className="review-card-detail">
          <div className="review-tip">
            <strong>How to check:</strong> {item.tip}
          </div>
        </div>
      )}
    </div>
  );
}

function ViolationCard({ violation, type }) {
  const impact = violation.impact || 'moderate';

  // AI findings store criteria as a string; axe stores an array of tags.
  const wcagBadges = Array.isArray(violation.wcagCriteria)
    ? violation.wcagCriteria
    : (violation.wcagCriteria && violation.wcagCriteria !== 'N/A' ? [violation.wcagCriteria] : []);

  return (
    <div className={`violation-card ${impact}`}>
      <div className="violation-top">
        <span className={`impact-tag ${impact}`}>{impact}</span>
        <span className={`source-tag ${type}`}>{type === 'axe' ? 'axe-core' : 'AI'}</span>
        <span className="violation-name">
          {violation.checkDescription?.what || violation.id}
        </span>
      </div>

      {wcagBadges.length > 0 && (
        <div className="wcag-badges">
          {wcagBadges.map((c, i) => (
            <span key={i} className="wcag-badge">WCAG {c}</span>
          ))}
        </div>
      )}

      {violation.checkDescription && (
        <div className="check-desc">
          <strong>What: </strong>{violation.checkDescription.what}<br />
          <strong>How: </strong>{violation.checkDescription.how}
        </div>
      )}

      <div className="violation-desc">
        {violation.description}
      </div>

      {type === 'axe' && (
        <>
          <div className="violation-meta">
            {violation.help} &mdash;{' '}
            <a href={violation.helpUrl} target="_blank" rel="noreferrer">
              Learn more
            </a>
          </div>
          {violation.nodes && violation.nodes.length > 0 && (
            <details className="violation-nodes">
              <summary>{violation.nodes.length} element(s) affected</summary>
              {violation.nodes.map((node, i) => (
                <div key={i} className="node-item">
                  <div className="node-html">{node.html}</div>
                  {node.failureSummary && (
                    <div className="node-failure">{node.failureSummary}</div>
                  )}
                </div>
              ))}
            </details>
          )}
        </>
      )}

      {type === 'ai' && (
        <>
          {violation.element && violation.element !== 'N/A' && (
            <div className="violation-meta">Element: <code>{violation.element}</code></div>
          )}
          {violation.recommendation && (
            <div className="violation-recommendation">
              <strong>Fix: </strong>{violation.recommendation}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default ResultsView;
