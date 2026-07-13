/**
 * Items that require human judgment — automated tools can flag these areas
 * but a person needs to make the final call.
 */
const HUMAN_REVIEW_ITEMS = [
  {
    id: 'hr-color-meaning',
    category: 'Visual Design',
    title: 'Color as Sole Indicator',
    description: 'Check whether color alone is used to convey meaning (e.g., red for errors, green for success). Information should also be communicated through text, icons, or patterns.',
    wcag: '1.4.1 Use of Color',
    tip: 'Look at form validation, status badges, charts/graphs, and alerts. Try viewing the page in grayscale — can you still understand everything?',
  },
  {
    id: 'hr-font-contrast-subtle',
    category: 'Visual Design',
    title: 'Subtle Font Color & Shade Differences',
    description: 'Verify that light-gray text on white backgrounds, or dark-gray text on dark backgrounds, is actually readable. Automated contrast checkers measure exact ratios, but real-world readability also depends on font weight, size, and antialiasing.',
    wcag: '1.4.3 Contrast (Minimum)',
    tip: 'Pay special attention to placeholder text, disabled states, footnotes, captions, and timestamps — these are often styled with low-contrast colors that technically pass ratios but are hard to read in practice.',
  },
  {
    id: 'hr-text-over-images',
    category: 'Visual Design',
    title: 'Text Legibility Over Images & Gradients',
    description: 'Check any text overlaid on photographs, gradients, or patterned backgrounds. Contrast can vary across the image, making some words unreadable.',
    wcag: '1.4.3 Contrast (Minimum)',
    tip: 'Hero banners and card overlays are common offenders. Does the text remain readable if the image fails to load? Is there a semi-transparent overlay to guarantee contrast?',
  },
  {
    id: 'hr-alt-text-quality',
    category: 'Content Quality',
    title: 'Alt Text Meaningfulness',
    description: 'Automated tools check that alt text exists, but only a human can judge whether it actually describes the image content. Alt text like "image1.jpg" or "photo" is present but useless.',
    wcag: '1.1.1 Non-text Content',
    tip: 'For each image, ask: "If I couldn\'t see this image, would the alt text give me the same information?" Decorative images should have empty alt="" attributes.',
  },
  {
    id: 'hr-link-context',
    category: 'Content Quality',
    title: 'Link Text in Context',
    description: 'Check whether link text makes sense when read out of context (screen readers can list all links on a page). "Click here" or "Read more" repeated multiple times is confusing.',
    wcag: '2.4.4 Link Purpose (In Context)',
    tip: 'Imagine hearing a list of every link on this page read aloud — would you know where each one goes? "Read more about pricing" is better than "Read more".',
  },
  {
    id: 'hr-heading-meaning',
    category: 'Content Quality',
    title: 'Heading Descriptiveness',
    description: 'Automated tools check heading hierarchy (h1→h2→h3), but only a human can tell if headings accurately describe the content that follows them.',
    wcag: '2.4.6 Headings and Labels',
    tip: 'Read only the headings in order — do they form a meaningful outline of the page? Vague headings like "Overview" or "Details" repeated across sections are unhelpful.',
  },
  {
    id: 'hr-reading-order',
    category: 'Layout & Navigation',
    title: 'Visual vs. DOM Reading Order',
    description: 'CSS can rearrange content visually while the underlying HTML order stays different. Screen readers follow the DOM order, so the experience may not match what sighted users see.',
    wcag: '1.3.2 Meaningful Sequence',
    tip: 'Tab through the page — does focus move in a logical order? Try disabling CSS in the browser and reading the page — does it still make sense?',
  },
  {
    id: 'hr-keyboard-traps',
    category: 'Layout & Navigation',
    title: 'Keyboard Navigation & Focus Traps',
    description: 'Tab through the entire page to verify that all interactive elements are reachable, focus is visible at every step, and you can always move forward without getting stuck.',
    wcag: '2.1.1 Keyboard / 2.1.2 No Keyboard Trap',
    tip: 'Pay close attention to modals, dropdown menus, date pickers, and embedded content (iframes, video players). Can you open AND close them with keyboard alone? Does focus return to a sensible place after closing?',
  },
  {
    id: 'hr-error-messages',
    category: 'Forms & Interaction',
    title: 'Error Message Clarity',
    description: 'Submit forms with intentional mistakes. Are error messages specific ("Password must be at least 8 characters") or vague ("Invalid input")? Are they announced to screen readers?',
    wcag: '3.3.1 Error Identification / 3.3.3 Error Suggestion',
    tip: 'Try submitting an empty required field, an invalid email, and a too-short password. Is each error clearly associated with the correct field? Does the page scroll to or focus the first error?',
  },
  {
    id: 'hr-form-instructions',
    category: 'Forms & Interaction',
    title: 'Form Field Instructions & Expectations',
    description: 'Check whether required fields are clearly marked, expected formats are explained (e.g., date format, phone number format), and character limits are communicated before the user hits them.',
    wcag: '3.3.2 Labels or Instructions',
    tip: 'Look for fields with specific format requirements. Is the expected format stated upfront, or do you only learn about it from an error message after submitting?',
  },
  {
    id: 'hr-motion-animation',
    category: 'Motion & Time',
    title: 'Animation & Motion Sensitivity',
    description: 'Check for auto-playing animations, parallax scrolling, or rapid visual transitions that could trigger motion sickness or seizures. Users should be able to pause or reduce motion.',
    wcag: '2.3.1 Three Flashes / 2.2.2 Pause, Stop, Hide',
    tip: 'Does the site respect the "prefers-reduced-motion" OS setting? Can carousels and auto-scrolling content be paused? Are there any flashing elements (more than 3 flashes per second is dangerous)?',
  },
  {
    id: 'hr-timeout-warnings',
    category: 'Motion & Time',
    title: 'Session Timeouts & Time Limits',
    description: 'If the page has session timeouts or timed interactions, check that users are warned before time expires and can extend or disable the time limit.',
    wcag: '2.2.1 Timing Adjustable',
    tip: 'This applies to shopping carts, forms, tests, and any session-based workflow. Users with disabilities often take longer — are they given adequate time and warning?',
  },
  {
    id: 'hr-language-readability',
    category: 'Content Quality',
    title: 'Plain Language & Readability',
    description: 'Evaluate whether the content uses plain language appropriate for the intended audience. Jargon, complex sentence structures, and ambiguous wording create barriers for users with cognitive disabilities.',
    wcag: '3.1.5 Reading Level (AAA, but good practice)',
    tip: 'Could a non-expert understand this content? Are abbreviations and acronyms explained on first use? Are sentences concise? This is especially important for public-facing government or healthcare sites.',
  },
  {
    id: 'hr-responsive-zoom',
    category: 'Visual Design',
    title: 'Content at 200% Zoom',
    description: 'Zoom the browser to 200% and verify that all content is still accessible — no text is cut off, no controls are hidden, no horizontal scrolling is required to read text content.',
    wcag: '1.4.4 Resize Text',
    tip: 'Check that navigation menus, forms, modals, and tooltips all still work at 200% zoom. Text should reflow rather than overflow or overlap.',
  },
];

/**
 * Generate human review items for a page, conditionally including items
 * based on what elements are present on the page.
 */
function generateHumanReview(pageData, axeResults) {
  const html = (pageData.html || '').toLowerCase();

  const items = HUMAN_REVIEW_ITEMS.map(item => {
    let relevant = true;
    let context = null;

    switch (item.id) {
      case 'hr-error-messages':
      case 'hr-form-instructions':
        relevant = /<form[\s>]|<input[\s>]|<select[\s>]|<textarea[\s>]/i.test(html);
        if (relevant) context = 'Forms detected on this page';
        break;

      case 'hr-text-over-images':
        relevant = /<img[\s>]/i.test(html) || /background-image/i.test(html);
        if (relevant) context = 'Images detected on this page';
        break;

      case 'hr-alt-text-quality':
        relevant = /<img[\s>]/i.test(html);
        if (relevant) {
          const imgCount = (html.match(/<img[\s>]/gi) || []).length;
          context = `${imgCount} image(s) found — verify alt text quality`;
        }
        break;

      case 'hr-motion-animation':
        relevant = /<video[\s>]|<canvas[\s>]|animation|transition|@keyframes|carousel|slider/i.test(html);
        if (relevant) context = 'Animated or media elements detected';
        break;

      case 'hr-timeout-warnings':
        relevant = /timeout|session|expires|countdown|timer/i.test(html);
        if (!relevant) context = 'No obvious timeout indicators found, but verify if the site uses session timeouts';
        relevant = true; // always show, but note context
        break;

      default:
        break;
    }

    return {
      ...item,
      relevant,
      context,
    };
  }).filter(item => item.relevant);

  return items;
}

module.exports = { generateHumanReview, HUMAN_REVIEW_ITEMS };
