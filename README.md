# Compliance Checker

A desktop application for auditing websites against ADA/WCAG 2.1 AA accessibility standards. Built with Electron + React, it combines automated rule-based scanning, AI-powered visual analysis, and a human review checklist to provide comprehensive compliance reports.

## Features

### Automated Scanning (axe-core)
- Runs 50+ WCAG 2.1 AA automated checks on every page
- Detects violations for color contrast, missing alt text, form labels, heading hierarchy, ARIA attributes, skip navigation, and more
- Reports passed checks with a checkmark indicator so you can see what's already compliant
- Each finding includes the WCAG criterion, affected HTML elements, and a direct link to remediation guidance

### AI-Powered Visual Analysis
- Sends a screenshot and HTML of each page to an AI model for judgment-based accessibility evaluation
- Supports two providers:
  - **Anthropic** (Claude claude-sonnet-4-20250514)
  - **OpenAI** (GPT-5.5)
- Evaluates 10 categories that automated tools typically miss:
  - Color contrast over images and gradients
  - Logical reading order
  - Meaningful link text
  - Form label clarity
  - Focus indicator visibility
  - Touch/click target sizing
  - Content readability
  - Visual hierarchy and headings
  - Error identification and prevention
  - Consistent navigation
- Each AI finding includes the specific issue, affected element, WCAG criterion, and an actionable recommendation

### Human Review Checklist
- Generates 14 manual review items across 5 categories for things that require human judgment:
  - **Visual Design** - color as sole indicator, subtle font shades, text over images, 200% zoom behavior
  - **Content Quality** - alt text meaningfulness, link text context, heading descriptiveness, plain language
  - **Layout & Navigation** - visual vs. DOM reading order, keyboard traps
  - **Forms & Interaction** - error message clarity, form field instructions
  - **Motion & Time** - animation sensitivity, session timeouts
- Items are conditionally shown based on what elements exist on the page (e.g., form checks only appear when forms are detected)
- Each item includes a "How to check" tip with specific things to look for

### Web Crawler
- Automatically discovers and crawls same-domain pages using Playwright
- Configurable crawl depth (0 = single page, 1 = page + direct links, etc.)
- Configurable maximum page count (up to 100)
- BFS traversal with URL normalization and deduplication

### Real-Time Progress
- Live progress log showing each page being crawled, each check being run, and results as they come in
- Pulsing indicator when an audit is active
- Ability to stop a running audit at any time

### Results View
- Three tabbed sections per page:
  - **Violations** - automated and AI findings grouped by source, color-coded by severity (critical, serious, moderate, minor)
  - **Passed Checks** - grid of checks that passed with checkmark indicators
  - **Manual Review** - human judgment items grouped by category with expandable tips
- Every finding (both axe-core and AI) includes an inline description of what is being checked and how it is being checked
- Expandable details showing affected HTML elements and failure summaries

### Report Export
- **HTML** - styled, self-contained report with overview cards, impact badges, passed checks, and the full manual review checklist
- **JSON** - raw structured data for integration with other tools or tracking systems

## Tech Stack

| Component | Technology |
|---|---|
| Desktop Shell | Electron |
| UI | React |
| Crawling & Screenshots | Playwright |
| Automated Checks | axe-core |
| AI Analysis | Anthropic SDK / OpenAI SDK |
| Bundling | Webpack + Babel |
| Packaging | electron-builder (NSIS installer) |

## Getting Started

### Prerequisites
- Node.js 18+
- Windows 10/11 (for building the installer, Developer Mode must be enabled)

### Install
```bash
npm install
```
This installs all dependencies and downloads the Playwright Chromium browser automatically via the `postinstall` script.

### Run in Development
```bash
npm start
```

### Build Windows Installer
```bash
npm run dist
```
Produces `release/Compliance Checker-Setup-1.0.0.exe` (NSIS installer).

## Usage

1. Launch the application
2. Enter the target URL (e.g., `https://example.com`)
3. Optionally enter an Anthropic or OpenAI API key for AI-powered checks (saved to local storage)
4. Set crawl depth and max pages
5. Click **Start Audit**
6. Watch real-time progress as pages are crawled and analyzed
7. Review results in the **Violations**, **Passed Checks**, and **Manual Review** tabs
8. Export the report as HTML or JSON

## Project Structure

```
src/
  main/                        # Electron main process
    main.js                    # Window creation, IPC handlers
    preload.js                 # Context bridge for renderer
    browserHelper.js           # Playwright Chromium path resolution
    crawler.js                 # BFS web crawler
    axeAuditor.js              # axe-core rule checks
    aiAuditor.js               # Claude / GPT vision analysis
    auditor.js                 # Orchestrator (crawl -> axe -> AI -> review)
    humanReview.js             # Manual review checklist generation
    reportExporter.js          # HTML and JSON report generation
  renderer/                    # React UI
    App.js                     # Main app with tab navigation
    App.css                    # Dark theme styles
    components/
      ConfigPanel.js           # URL, API keys, crawl settings
      ProgressLog.js           # Real-time scrolling log
      ResultsView.js           # Violations, passes, and manual review
      ExportButton.js          # Export dropdown (HTML/JSON)
```
