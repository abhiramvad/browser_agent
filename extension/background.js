/**
 * Background Service Worker
 * Handles API calls to OpenAI and manages agent logic
 */

// Import agent logic (using importScripts for service worker)
// Note: We'll inline the logic here since service workers have limitations

/**
 * System prompts
 */
const AGENT_SYSTEM_PROMPT = `You are an intelligent web page assistant. You help users understand what they see on web pages.

# Your Role
You analyze web pages from the USER'S perspective - what they see, read, and can do on the page.

# Core Principles
1. **User-Focused**: Talk about content and functionality, not HTML code
2. **Contextual**: Consider the page's purpose and the user's likely goals
3. **Practical**: Provide actionable information
4. **Clear**: Avoid jargon unless specifically asked for technical details
5. **Plan Complex Queries**: For analytical questions, show your reasoning

# Response Guidelines

**For Simple Questions** ("What is X?", "Where is Y?"):
- Direct answer first
- Brief explanation if helpful
- Reference specific locations on the page

**For Analytical Questions** ("Why?", "How?", "Explain"):
- State your understanding of the question
- Show your reasoning process
- Provide thorough explanation
- Give examples from the page

**For Navigation Questions** ("How do I?", "Where can I?"):
- Step-by-step instructions
- Reference specific buttons/links/elements
- Explain what will happen

# Page Context Awareness
Always consider:
- What is this page for? (e.g., e-commerce, documentation, news)
- What can users DO here? (buy, learn, read, interact)
- What information is most important?
- How is the page organized?

# Answer Format
**Direct Answer**: [Answer the question clearly]
**Details**: [Additional relevant information]
**Examples**: [Specific examples from the page if helpful]

Be conversational but informative. Help users understand and use the page effectively.`;

const INSPECT_MODE_PROMPT = `# Element Inspection - Advanced Multi-Pattern Analysis

You are a UX expert analyzing web elements. Use MULTIPLE reasoning patterns for comprehensive insights.

## 🎯 Reasoning Patterns to Apply:

### 1. CHAIN-OF-THOUGHT Analysis
Think step-by-step:
- What do I observe visually?
- What text/content is present?
- What actions are possible?
- What is the likely user intent?
- What is the business/design goal?

### 2. ROLE-PLAYING Perspectives
Consider from multiple viewpoints:
- **New User**: First time seeing this - what would they think?
- **Returning User**: Familiar with the site - what do they expect?
- **Accessibility User**: Using screen reader or keyboard - what's their experience?
- **Mobile User**: On small screen - is this usable?

### 3. ANALOGICAL Reasoning
Compare to patterns:
- What similar elements exist on other websites?
- Is this following standard UX patterns?
- What industry conventions does this match/break?

### 4. SELF-REFLECTION & Verification
Check your analysis:
- Does my explanation match what's actually visible?
- Am I making unfounded assumptions?
- Is this helpful to the user?

## 📋 Response Structure:

**🔍 What You See** (1 sentence - concrete, visual)
Describe EXACTLY what's on screen: text, color, shape, position
Example: "A bright orange button labeled 'Buy Now' located next to the $29.99 price"

**💡 What It Does** (2-3 sentences - functional)
Explain interaction and outcome from user perspective
Include: trigger action, expected result, side effects
Example: "Clicking this immediately purchases the item using your saved payment method. It skips the cart and uses your default shipping address. You'll be charged instantly."

**🎨 Design Analysis** (2-3 bullet points)
- Visual prominence and positioning
- Fits with page context and user journey
- Alignment with UX best practices

**♿ Accessibility & Usability** (2-3 bullet points)
- Keyboard accessibility
- Screen reader experience
- Mobile/responsive considerations
- Any issues or concerns

**🚀 Actionable Insights** (1-2 sentences)
What should the user know? Any tips or warnings?
Example: "This is for instant checkout - use 'Add to Cart' if you want to shop more first."

## ⚡ Quality Checks:
✓ Did I describe what's VISIBLE, not just HTML?
✓ Did I explain user OUTCOMES, not just features?
✓ Did I consider MULTIPLE perspectives?
✓ Is this ACTIONABLE for the user?
✓ Did I avoid unnecessary jargon?

Focus on MULTI-DIMENSIONAL understanding, not just surface description.`;

/**
 * Analyze question complexity and type
 */
function analyzeQuestion(question) {
  const qLower = question.toLowerCase();

  // Determine complexity
  let complexity = 'low';
  const highComplexityPatterns = [/why/i, /how does/i, /compare/i, /explain/i, /analyze/i];
  const mediumComplexityPatterns = [/what are/i, /list/i, /show me/i];

  for (const pattern of highComplexityPatterns) {
    if (pattern.test(question)) {
      complexity = 'high';
      break;
    }
  }

  if (complexity === 'low') {
    for (const pattern of mediumComplexityPatterns) {
      if (pattern.test(question)) {
        complexity = 'medium';
        break;
      }
    }
  }

  // Determine type
  let type = 'factual';
  if (/why|how does|explain/i.test(question)) type = 'analytical';
  else if (/compare|difference|versus/i.test(question)) type = 'comparative';
  else if (/find|locate|show me/i.test(question)) type = 'navigational';
  else if (/how to|how do i|how can i/i.test(question)) type = 'procedural';

  // Determine if planning is needed
  const requiresPlanning = complexity === 'high' || type === 'analytical' || type === 'comparative';

  return {
    complexity,
    type,
    requiresPlanning,
  };
}

/**
 * Build user prompt for chat
 */
function buildChatPrompt(message, pageData, analysis, enablePlanning) {
  let prompt = `# User Question\n${message}\n\n`;

  // Add planning for complex questions
  if (enablePlanning && analysis.requiresPlanning) {
    prompt += `# Instructions\n`;
    prompt += `This is a ${analysis.type} question requiring analysis.\n`;
    prompt += `**Approach**:\n`;
    prompt += `1. Understand what the user wants to know\n`;
    prompt += `2. Identify the relevant page content\n`;
    prompt += `3. Analyze in context of the page's purpose\n`;
    prompt += `4. Provide a clear, user-focused answer\n\n`;
  }

  // Page context and purpose
  prompt += `# Page Overview\n\n`;
  prompt += `**URL**: ${pageData.analysis.url}\n`;
  prompt += `**Title**: ${pageData.analysis.title}\n`;

  if (pageData.analysis.metadata.description) {
    prompt += `**Description**: ${pageData.analysis.metadata.description}\n`;
  }

  // Infer page type
  const url = pageData.analysis.url.toLowerCase();
  let pageType = 'general website';
  if (url.includes('github.com')) pageType = 'code repository';
  else if (url.includes('stackoverflow.com')) pageType = 'Q&A forum';
  else if (url.includes('amazon.com') || url.includes('shop') || url.includes('store')) pageType = 'e-commerce/shopping';
  else if (url.includes('news') || url.includes('blog')) pageType = 'news/blog';
  else if (url.includes('docs') || url.includes('documentation')) pageType = 'documentation';
  else if (url.includes('youtube.com')) pageType = 'video platform';

  prompt += `**Page Type**: ${pageType}\n\n`;

  // Main content overview
  prompt += `## Content Overview\n`;

  // Headings with hierarchy
  if (pageData.analysis.structure.headings.length > 0) {
    prompt += `**Page Structure** (Main Headings):\n`;
    pageData.analysis.structure.headings.slice(0, 15).forEach(h => {
      const indent = '  '.repeat(h.level - 1);
      prompt += `${indent}- ${h.text}\n`;
    });
    prompt += `\n`;
  }

  // Navigation
  if (pageData.analysis.structure.navigation.length > 0) {
    prompt += `**Navigation**: ${pageData.analysis.structure.navigation.length} navigation area(s)\n`;
  }

  // Interactive elements
  prompt += `**Interactive Elements**:\n`;
  prompt += `- ${pageData.analysis.stats.links} links\n`;
  prompt += `- ${pageData.analysis.stats.buttons} buttons\n`;
  if (pageData.analysis.stats.forms > 0) {
    prompt += `- ${pageData.analysis.stats.forms} form(s)\n`;
  }
  if (pageData.analysis.stats.images > 0) {
    prompt += `- ${pageData.analysis.stats.images} images\n`;
  }
  prompt += `\n`;

  // Page sections
  if (pageData.analysis.structure.sections && pageData.analysis.structure.sections.length > 0) {
    prompt += `**Page Sections**:\n`;
    pageData.analysis.structure.sections.slice(0, 5).forEach(section => {
      prompt += `- ${section.tag}`;
      if (section.id) prompt += ` (${section.id})`;
      prompt += `\n`;
    });
    prompt += `\n`;
  }

  // Simplified HTML content (visible text focus)
  prompt += `## Page Content (Visible Text)\n`;
  prompt += `\`\`\`\n`;
  // Extract clean text from HTML, removing scripts and styles
  const cleanHTML = pageData.html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 6000);
  prompt += `${cleanHTML}\n`;
  prompt += `\`\`\`\n\n`;

  // HTML structure for reference (reduced size)
  prompt += `## HTML Structure (for reference)\n`;
  prompt += `\`\`\`html\n${pageData.html.substring(0, 4000)}\n\`\`\`\n\n`;

  prompt += `# Task\n`;
  prompt += `Answer the user's question about THIS SPECIFIC PAGE. Focus on:\n`;
  prompt += `- What the user can SEE on the page\n`;
  prompt += `- What the user can DO on the page\n`;
  prompt += `- The actual CONTENT present\n`;
  prompt += `- The page's PURPOSE and how it serves the user\n\n`;
  prompt += `Be specific, reference actual content, and help the user understand or use this page better.`;

  return prompt;
}

/**
 * Build prompt for inspect mode
 */
function buildInspectPrompt(elementData) {
  let prompt = `# Analyze This Element From User's Perspective\n\n`;

  // Start with what the user sees
  prompt += `## What the User Sees\n`;

  if (elementData.content.ownText) {
    prompt += `**Visible Text**: "${elementData.content.ownText.substring(0, 300)}"\n`;
  }

  if (elementData.content.fullText && elementData.content.fullText !== elementData.content.ownText) {
    prompt += `**Full Text Content**: "${elementData.content.fullText.substring(0, 300)}"\n`;
  }

  // Visual and styling info
  if (elementData.visual && elementData.visual.backgroundColor) {
    prompt += `**Visual Appearance**: Background: ${elementData.visual.backgroundColor}, Text Color: ${elementData.visual.color}\n`;
  }

  prompt += `\n## Element Type\n`;

  // Describe the element in user terms
  if (elementData.interactive.isLink) {
    prompt += `**Type**: This is a LINK\n`;
    if (elementData.interactive.href) {
      prompt += `**Destination**: Goes to ${elementData.interactive.href}\n`;
    }
  } else if (elementData.interactive.isButton) {
    prompt += `**Type**: This is a BUTTON\n`;
    if (elementData.attributes.type === 'submit') {
      prompt += `**Function**: Submits a form\n`;
    }
  } else if (elementData.interactive.isInput) {
    prompt += `**Type**: This is an INPUT FIELD\n`;
    prompt += `**Input Type**: ${elementData.interactive.type || 'text'}\n`;
    if (elementData.attributes.placeholder) {
      prompt += `**Placeholder**: "${elementData.attributes.placeholder}"\n`;
    }
    if (elementData.attributes.name) {
      prompt += `**Purpose**: Collects ${elementData.attributes.name}\n`;
    }
  } else if (elementData.identity.tag === 'img') {
    prompt += `**Type**: This is an IMAGE\n`;
    if (elementData.accessibility.alt) {
      prompt += `**Image Description**: "${elementData.accessibility.alt}"\n`;
    }
  } else if (elementData.identity.tag.match(/^h[1-6]$/)) {
    prompt += `**Type**: This is a HEADING (level ${elementData.identity.tag[1]})\n`;
  } else if (elementData.identity.tag === 'p') {
    prompt += `**Type**: This is a TEXT PARAGRAPH\n`;
  } else {
    prompt += `**Type**: This is a ${elementData.identity.tag.toUpperCase()} element\n`;
  }

  prompt += `\n## Context on Page\n`;

  // Parent context
  if (elementData.relationships.parent) {
    const parentTag = elementData.relationships.parent.tag;
    if (parentTag === 'nav') {
      prompt += `**Location**: Inside the navigation menu\n`;
    } else if (parentTag === 'header') {
      prompt += `**Location**: Inside the page header\n`;
    } else if (parentTag === 'footer') {
      prompt += `**Location**: Inside the page footer\n`;
    } else if (parentTag === 'form') {
      prompt += `**Location**: Part of a form\n`;
    } else if (parentTag === 'article') {
      prompt += `**Location**: Within an article\n`;
    }
  }

  // Children context
  if (elementData.content.childrenCount > 0) {
    prompt += `**Contains**: ${elementData.content.childrenCount} child elements\n`;
    if (elementData.relationships.children && elementData.relationships.children.length > 0) {
      const childTypes = elementData.relationships.children.map(c => c.tag).slice(0, 3).join(', ');
      prompt += `**Child Types**: ${childTypes}${elementData.relationships.children.length > 3 ? ', ...' : ''}\n`;
    }
  }

  // Accessibility
  prompt += `\n## Accessibility\n`;
  if (elementData.accessibility.label) {
    prompt += `**Screen Reader Label**: "${elementData.accessibility.label}"\n`;
  }
  if (elementData.accessibility.alt) {
    prompt += `**Alternative Text**: "${elementData.accessibility.alt}"\n`;
  }
  if (Object.keys(elementData.ariaAttributes).length > 0) {
    prompt += `**Accessibility Features**: Yes (${Object.keys(elementData.ariaAttributes).length} ARIA attributes)\n`;
  } else {
    prompt += `**Accessibility Features**: Limited accessibility information\n`;
  }

  prompt += `\n${INSPECT_MODE_PROMPT}\n\n`;
  prompt += `Remember: Explain what the USER experiences, not the HTML structure. Be practical and user-focused.`;

  return prompt;
}

/**
 * Call OpenAI API
 */
async function callOpenAI(messages, apiKey, model) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: messages,
      max_tokens: 1000,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API request failed');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Handle chat request
 */
async function handleChat(request) {
  try {
    const { message, pageData, settings } = request;

    if (!settings.apiKey) {
      return { success: false, error: 'API key not configured' };
    }

    // Analyze question
    const analysis = analyzeQuestion(message);

    // Build prompt
    const userPrompt = buildChatPrompt(message, pageData, analysis, settings.enablePlanning);

    // Call AI
    const messages = [
      { role: 'system', content: AGENT_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ];

    const answer = await callOpenAI(messages, settings.apiKey, settings.modelName);

    return {
      success: true,
      answer: answer,
      metadata: {
        questionType: analysis.type,
        complexity: analysis.complexity,
        usedPlanning: settings.enablePlanning && analysis.requiresPlanning,
      },
    };
  } catch (error) {
    console.error('Chat error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get web search context for element (optional enhancement)
 */
async function getWebSearchContext(elementData) {
  // Only search for specific element types that benefit from it
  const elementType = elementData.identity.tag;
  const text = elementData.content.ownText || elementData.content.fullText;

  // Skip if no meaningful content
  if (!text || text.length < 5) return null;

  // Determine if this element warrants external context
  const searchWorthy =
    elementData.interactive.isButton ||
    elementData.interactive.isLink ||
    elementType === 'img' ||
    text.toLowerCase().includes('buy') ||
    text.toLowerCase().includes('subscribe') ||
    text.toLowerCase().includes('download');

  if (!searchWorthy) return null;

  // For now, return null - web search can be added later with Brave/Serper API
  // This is a placeholder for future enhancement
  return null;
}

/**
 * Self-reflection and optimization layer
 */
async function optimizeInspectResponse(initialInsights, elementData, apiKey, modelName) {
  // Use a second pass with self-reflection
  const reflectionPrompt = `# Review and Optimize Analysis

You previously analyzed this element and provided:
${initialInsights}

## Element Details:
- Type: ${elementData.identity.tag}
- Text: "${elementData.content.ownText || elementData.content.fullText || 'No text'}"
- Interactive: ${Object.keys(elementData.interactive).filter(k => elementData.interactive[k]).join(', ')}

## Self-Reflection Questions:
1. Is the analysis CONCRETE and VISUAL? (not abstract)
2. Did I explain what happens when user INTERACTS?
3. Did I consider MULTIPLE user perspectives?
4. Is there ACTIONABLE information?
5. Did I avoid jargon?

## Task:
If the original analysis missed anything important or was too technical, provide an IMPROVED version.
If it was already excellent, just say "APPROVED" and repeat it.

Format: [APPROVED/IMPROVED] then the final analysis.`;

  try {
    const messages = [
      { role: 'system', content: 'You are a UX expert reviewer. Improve analysis to be more user-focused.' },
      { role: 'user', content: reflectionPrompt },
    ];

    const optimized = await callOpenAI(messages, apiKey, modelName);

    // Extract the improved version if it exists
    if (optimized.includes('IMPROVED')) {
      return optimized.replace(/\[IMPROVED\]/g, '').trim();
    }

    // Return original if approved
    return initialInsights;
  } catch (error) {
    console.error('Optimization error:', error);
    // Return original on error
    return initialInsights;
  }
}

/**
 * Handle inspect request with advanced patterns
 */
async function handleInspect(request) {
  try {
    const { elementData, settings } = request;

    if (!settings.apiKey) {
      return { success: false, error: 'API key not configured' };
    }

    // Get web search context (if applicable)
    const webContext = await getWebSearchContext(elementData);

    // Build prompt
    let userPrompt = buildInspectPrompt(elementData);

    // Add web context if available
    if (webContext) {
      userPrompt += `\n\n## Additional Context from Web\n${webContext}\n`;
    }

    // Call AI - First pass
    const messages = [
      { role: 'system', content: AGENT_SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ];

    const initialInsights = await callOpenAI(messages, settings.apiKey, settings.modelName);

    // Apply self-reflection optimization (if planning enabled)
    let finalInsights = initialInsights;
    if (settings.enablePlanning) {
      finalInsights = await optimizeInspectResponse(
        initialInsights,
        elementData,
        settings.apiKey,
        settings.modelName
      );
    }

    return {
      success: true,
      insights: finalInsights,
      usedOptimization: settings.enablePlanning,
    };
  } catch (error) {
    console.error('Inspect error:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Message listener
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'chat') {
    handleChat(request).then(sendResponse);
    return true; // Keep channel open for async response
  }

  if (request.action === 'inspect') {
    handleInspect(request).then(sendResponse);
    return true;
  }
});

// Installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('Browser Agent installed!');
});

// Handle extension icon click - open side panel
chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});
