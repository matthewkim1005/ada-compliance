const Anthropic = require('@anthropic-ai/sdk');
const OpenAI = require('openai');

const AI_CHECK_DEFINITIONS = [
  {
    id: 'ai-color-contrast',
    what: 'Color Contrast (AI Visual Analysis)',
    how: 'AI analyzes the page screenshot to identify text or UI elements where color contrast appears insufficient, catching issues that automated tools may miss (e.g., text over images, gradients, or subtle color pairings)',
  },
  {
    id: 'ai-reading-order',
    what: 'Logical Reading Order',
    how: 'AI evaluates the visual layout of the page to determine if content is presented in a logical, meaningful reading order that would make sense when linearized by a screen reader',
  },
  {
    id: 'ai-link-purpose',
    what: 'Meaningful Link Text',
    how: 'AI reviews link text in context to identify vague or ambiguous links (e.g., "click here", "read more") that would be unclear when read out of context by assistive technology',
  },
  {
    id: 'ai-form-labels',
    what: 'Form Label Clarity',
    how: 'AI examines form fields and their labels to determine if the purpose of each input is clear and if instructions are adequate for all users',
  },
  {
    id: 'ai-focus-visibility',
    what: 'Focus Indicator Visibility',
    how: 'AI inspects the page for interactive elements and evaluates whether focus indicators are likely to be visible and distinguishable',
  },
  {
    id: 'ai-touch-targets',
    what: 'Touch/Click Target Size',
    how: 'AI analyzes interactive elements in the screenshot to identify buttons, links, or controls that appear too small to easily tap or click (WCAG 2.5.8 recommends minimum 24x24 CSS pixels)',
  },
  {
    id: 'ai-content-readability',
    what: 'Content Readability',
    how: 'AI evaluates text content for readability, checking for overly complex language, jargon without explanation, or text that may be difficult for users with cognitive disabilities',
  },
  {
    id: 'ai-visual-hierarchy',
    what: 'Visual Hierarchy & Headings',
    how: 'AI assesses whether the visual design communicates content structure clearly, including heading usage, spacing, and grouping of related elements',
  },
  {
    id: 'ai-error-identification',
    what: 'Error Identification & Prevention',
    how: 'AI examines forms and interactive components for clear error messaging, input validation feedback, and error prevention mechanisms',
  },
  {
    id: 'ai-consistent-navigation',
    what: 'Consistent Navigation',
    how: 'AI reviews navigation elements to assess whether they are consistently positioned, labeled, and behave predictably across the page',
  },
];

const SYSTEM_PROMPT = `You are an expert ADA/WCAG 2.1 AA compliance auditor. You will be given a screenshot and HTML of a web page. Analyze the page for accessibility issues that automated tools like axe-core typically miss.

Focus on these judgment-based checks:
${AI_CHECK_DEFINITIONS.map(c => `- ${c.what}: ${c.how}`).join('\n')}

For each issue found, respond with a JSON array of objects. Each object must have:
- "id": one of: ${AI_CHECK_DEFINITIONS.map(c => `"${c.id}"`).join(', ')}
- "impact": "critical", "serious", "moderate", or "minor"
- "description": a clear explanation of the specific issue found
- "element": the approximate element or area of the page affected (CSS selector or description)
- "recommendation": actionable fix suggestion
- "wcagCriteria": the relevant WCAG success criterion (e.g., "1.4.3 Contrast")

If no issues are found for a given check category, omit it from the array.
Respond ONLY with the JSON array, no markdown fences or other text. If no issues at all, respond with [].`;

async function runAIChecks(pageData, apiKey, aiProvider, sendProgress) {
  const truncatedHtml = pageData.html.length > 50000
    ? pageData.html.substring(0, 50000) + '\n<!-- HTML truncated -->'
    : pageData.html;

  const userPrompt = `Analyze this page for accessibility issues.\n\nPage URL: ${pageData.url}\nPage Title: ${pageData.title}\n\nHTML (may be truncated):\n${truncatedHtml}`;

  try {
    let responseText;

    if (aiProvider === 'openai') {
      sendProgress('AI analysis: sending page to OpenAI GPT-5.5...');
      responseText = await callOpenAI(apiKey, pageData.screenshot, userPrompt);
    } else {
      sendProgress('AI analysis: sending page to Claude...');
      responseText = await callAnthropic(apiKey, pageData.screenshot, userPrompt);
    }

    const findings = JSON.parse(responseText);

    return findings.map(finding => {
      const checkDef = AI_CHECK_DEFINITIONS.find(c => c.id === finding.id) || {
        what: finding.id,
        how: 'AI-based judgment analysis',
      };
      return {
        ...finding,
        source: 'ai',
        provider: aiProvider,
        checkDescription: {
          what: checkDef.what,
          how: checkDef.how,
        },
      };
    });
  } catch (err) {
    sendProgress(`AI analysis error: ${err.message}`);
    return [{
      id: 'ai-error',
      impact: 'unknown',
      description: `AI analysis failed: ${err.message}`,
      element: 'N/A',
      recommendation: 'Re-run the audit or check your API key',
      wcagCriteria: 'N/A',
      source: 'ai',
      provider: aiProvider,
      checkDescription: {
        what: 'AI Analysis Error',
        how: 'The AI analysis could not be completed',
      },
    }];
  }
}

async function callAnthropic(apiKey, screenshotBase64, userPrompt) {
  const client = new Anthropic({ apiKey });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: 'image/png',
              data: screenshotBase64,
            },
          },
          { type: 'text', text: userPrompt },
        ],
      },
    ],
  });

  return response.content
    .filter(block => block.type === 'text')
    .map(block => block.text)
    .join('');
}

async function callOpenAI(apiKey, screenshotBase64, userPrompt) {
  const client = new OpenAI({ apiKey });

  const response = await client.chat.completions.create({
    model: 'gpt-5.5',
    max_completion_tokens: 4096,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: {
              url: `data:image/png;base64,${screenshotBase64}`,
            },
          },
          { type: 'text', text: userPrompt },
        ],
      },
    ],
  });

  return response.choices[0].message.content;
}

module.exports = { runAIChecks, AI_CHECK_DEFINITIONS };
