const axeSource = require('axe-core').source;

const AXE_CHECK_DESCRIPTIONS = {
  'color-contrast': {
    what: 'Color Contrast',
    how: 'axe-core checks that foreground text has sufficient contrast ratio against its background (WCAG 2.1 AA requires 4.5:1 for normal text, 3:1 for large text)',
  },
  'image-alt': {
    what: 'Image Alt Text',
    how: 'axe-core scans all <img> elements for a non-empty alt attribute to ensure images are accessible to screen readers',
  },
  'label': {
    what: 'Form Input Labels',
    how: 'axe-core verifies that every form input has an associated <label> element or aria-label attribute',
  },
  'link-name': {
    what: 'Link Accessible Name',
    how: 'axe-core checks that all <a> elements have discernible text content or an aria-label for screen readers',
  },
  'heading-order': {
    what: 'Heading Hierarchy',
    how: 'axe-core validates that heading levels (h1-h6) increase sequentially without skipping levels',
  },
  'html-has-lang': {
    what: 'Page Language',
    how: 'axe-core checks that the <html> element has a valid lang attribute to aid screen readers and translation tools',
  },
  'document-title': {
    what: 'Page Title',
    how: 'axe-core verifies the page has a non-empty <title> element for identification in tabs and bookmarks',
  },
  'bypass': {
    what: 'Skip Navigation',
    how: 'axe-core checks for a mechanism to bypass repeated blocks of content (e.g., skip-to-content links or landmark regions)',
  },
  'aria-roles': {
    what: 'ARIA Role Validity',
    how: 'axe-core validates that all role attributes use valid WAI-ARIA role values',
  },
  'aria-required-attr': {
    what: 'Required ARIA Attributes',
    how: 'axe-core ensures elements with ARIA roles include all required ARIA attributes',
  },
  'button-name': {
    what: 'Button Accessible Name',
    how: 'axe-core checks that all <button> elements have discernible text content or aria-label',
  },
  'meta-viewport': {
    what: 'Viewport Zoom',
    how: 'axe-core checks that the viewport meta tag does not disable user scaling (maximum-scale, user-scalable=no)',
  },
  'tabindex': {
    what: 'Tab Index',
    how: 'axe-core ensures no element has a tabindex value greater than 0, which disrupts natural tab order',
  },
  'list': {
    what: 'List Structure',
    how: 'axe-core verifies that <ul> and <ol> elements only contain <li>, <script>, or <template> as direct children',
  },
  'td-headers-attr': {
    what: 'Table Header Association',
    how: 'axe-core checks that all td elements with headers attributes reference valid th element IDs in the same table',
  },
};

// Names for the WCAG success criteria axe-core tags map to,
// so findings can display "1.4.3 Contrast (Minimum)" instead of a bare tag.
const WCAG_CRITERION_NAMES = {
  '1.1.1': 'Non-text Content',
  '1.2.1': 'Audio-only and Video-only',
  '1.2.2': 'Captions (Prerecorded)',
  '1.3.1': 'Info and Relationships',
  '1.3.2': 'Meaningful Sequence',
  '1.3.4': 'Orientation',
  '1.3.5': 'Identify Input Purpose',
  '1.4.1': 'Use of Color',
  '1.4.2': 'Audio Control',
  '1.4.3': 'Contrast (Minimum)',
  '1.4.4': 'Resize Text',
  '1.4.5': 'Images of Text',
  '1.4.10': 'Reflow',
  '1.4.11': 'Non-text Contrast',
  '1.4.12': 'Text Spacing',
  '1.4.13': 'Content on Hover or Focus',
  '2.1.1': 'Keyboard',
  '2.1.2': 'No Keyboard Trap',
  '2.1.4': 'Character Key Shortcuts',
  '2.2.1': 'Timing Adjustable',
  '2.2.2': 'Pause, Stop, Hide',
  '2.3.1': 'Three Flashes or Below',
  '2.4.1': 'Bypass Blocks',
  '2.4.2': 'Page Titled',
  '2.4.3': 'Focus Order',
  '2.4.4': 'Link Purpose (In Context)',
  '2.4.5': 'Multiple Ways',
  '2.4.6': 'Headings and Labels',
  '2.4.7': 'Focus Visible',
  '2.5.1': 'Pointer Gestures',
  '2.5.2': 'Pointer Cancellation',
  '2.5.3': 'Label in Name',
  '2.5.4': 'Motion Actuation',
  '2.5.8': 'Target Size (Minimum)',
  '3.1.1': 'Language of Page',
  '3.1.2': 'Language of Parts',
  '3.2.1': 'On Focus',
  '3.2.2': 'On Input',
  '3.2.3': 'Consistent Navigation',
  '3.2.4': 'Consistent Identification',
  '3.3.1': 'Error Identification',
  '3.3.2': 'Labels or Instructions',
  '3.3.3': 'Error Suggestion',
  '3.3.4': 'Error Prevention',
  '4.1.1': 'Parsing',
  '4.1.2': 'Name, Role, Value',
  '4.1.3': 'Status Messages',
};

/**
 * Convert axe-core rule tags (e.g. "wcag143", "wcag1412") into readable
 * WCAG success criteria (e.g. "1.4.3 Contrast (Minimum)").
 */
function wcagCriteriaFromTags(tags) {
  const criteria = [];
  for (const tag of tags || []) {
    const match = /^wcag(\d)(\d)(\d+)$/.exec(tag);
    if (!match) continue;
    const num = `${match[1]}.${match[2]}.${match[3]}`;
    const name = WCAG_CRITERION_NAMES[num];
    criteria.push(name ? `${num} ${name}` : num);
  }
  return criteria;
}

function getCheckDescription(ruleId) {
  if (AXE_CHECK_DESCRIPTIONS[ruleId]) {
    return AXE_CHECK_DESCRIPTIONS[ruleId];
  }
  return {
    what: ruleId.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    how: `axe-core automated rule "${ruleId}" — see dequeuniversity.com/rules/axe/${ruleId} for details`,
  };
}

/**
 * Run axe-core against a live, fully-loaded Playwright page.
 * Running on the live page (rather than re-rendering saved HTML) means
 * external stylesheets, images, and fonts are loaded — which is required
 * for color-contrast and visual checks to be accurate.
 */
async function runAxeOnLivePage(page) {
  await page.evaluate(axeSource);

  const axeResults = await page.evaluate(() => {
    return window.axe.run(document, {
      runOnly: {
        type: 'tag',
        values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
      },
    });
  });

  const violations = axeResults.violations.map(v => ({
    id: v.id,
    impact: v.impact,
    description: v.description,
    help: v.help,
    helpUrl: v.helpUrl,
    tags: v.tags,
    wcagCriteria: wcagCriteriaFromTags(v.tags),
    checkDescription: getCheckDescription(v.id),
    nodes: v.nodes.map(n => ({
      html: n.html,
      target: n.target,
      failureSummary: n.failureSummary,
    })),
  }));

  const passes = axeResults.passes.map(p => ({
    id: p.id,
    description: p.description,
    help: p.help,
    wcagCriteria: wcagCriteriaFromTags(p.tags),
    checkDescription: getCheckDescription(p.id),
    nodes: p.nodes.length,
  }));

  const incomplete = axeResults.incomplete.map(inc => ({
    id: inc.id,
    impact: inc.impact,
    description: inc.description,
    help: inc.help,
    helpUrl: inc.helpUrl,
    wcagCriteria: wcagCriteriaFromTags(inc.tags),
    checkDescription: getCheckDescription(inc.id),
    nodes: inc.nodes.map(n => ({
      html: n.html,
      target: n.target,
    })),
  }));

  return { violations, passes, incomplete };
}

module.exports = { runAxeOnLivePage, getCheckDescription, wcagCriteriaFromTags };
