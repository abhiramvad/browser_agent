/**
 * Content Script - Injected into every page
 * Handles element inspection and page data extraction
 */

// State
let inspectMode = false;
let hoveredElement = null;
let selectedElement = null;

// Create overlay for highlighting
const overlay = document.createElement('div');
overlay.id = 'browser-agent-overlay';
overlay.style.cssText = `
  position: absolute;
  pointer-events: none;
  border: 2px solid #667eea;
  background: rgba(102, 126, 234, 0.1);
  z-index: 2147483647;
  display: none;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.3);
`;
document.documentElement.appendChild(overlay);

// Create label for showing element info
const label = document.createElement('div');
label.id = 'browser-agent-label';
label.style.cssText = `
  position: absolute;
  background: #667eea;
  color: white;
  padding: 4px 8px;
  border-radius: 4px;
  font-size: 12px;
  font-family: monospace;
  z-index: 2147483647;
  display: none;
  pointer-events: none;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(0,0,0,0.2);
`;
document.documentElement.appendChild(label);

/**
 * Extract complete HTML of the page
 */
function getPageHTML() {
  return document.documentElement.outerHTML;
}

/**
 * Get page metadata and structure
 */
function getPageAnalysis() {
  const analysis = {
    url: window.location.href,
    title: document.title,
    metadata: extractMetadata(),
    structure: extractStructure(),
    stats: extractStats(),
  };
  return analysis;
}

function extractMetadata() {
  const getMetaContent = (selector) => {
    const meta = document.querySelector(selector);
    return meta ? meta.getAttribute('content') || '' : '';
  };

  return {
    title: document.title,
    description: getMetaContent('meta[name="description"]'),
    keywords: getMetaContent('meta[name="keywords"]'),
    ogTitle: getMetaContent('meta[property="og:title"]'),
    ogDescription: getMetaContent('meta[property="og:description"]'),
    viewport: getMetaContent('meta[name="viewport"]'),
  };
}

function extractStructure() {
  return {
    headings: Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).map(h => ({
      level: parseInt(h.tagName[1]),
      text: h.textContent.trim().substring(0, 100),
      id: h.id || null,
    })),
    sections: Array.from(document.querySelectorAll('section, article, main, aside')).map(s => ({
      tag: s.tagName.toLowerCase(),
      id: s.id || null,
      classes: s.className || null,
    })),
    navigation: Array.from(document.querySelectorAll('nav, [role="navigation"]')).map(nav => ({
      id: nav.id || null,
      linkCount: nav.querySelectorAll('a').length,
    })),
  };
}

function extractStats() {
  return {
    totalElements: document.querySelectorAll('*').length,
    links: document.querySelectorAll('a[href]').length,
    buttons: document.querySelectorAll('button, [role="button"]').length,
    forms: document.querySelectorAll('form').length,
    images: document.querySelectorAll('img').length,
  };
}

/**
 * Generate a unique selector for an element
 */
function generateSelector(element) {
  // Try ID first
  if (element.id) {
    return `#${element.id}`;
  }

  // Try unique class combination
  if (element.className && typeof element.className === 'string') {
    const classes = element.className.trim().split(/\s+/).filter(c => c);
    if (classes.length > 0) {
      const selector = `.${classes.join('.')}`;
      if (document.querySelectorAll(selector).length === 1) {
        return selector;
      }
    }
  }

  // Generate path-based selector
  const path = [];
  let current = element;

  while (current && current !== document.documentElement) {
    let selector = current.tagName.toLowerCase();

    if (current.parentElement) {
      const siblings = Array.from(current.parentElement.children).filter(
        e => e.tagName === current.tagName
      );

      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }

    path.unshift(selector);
    current = current.parentElement;
  }

  return path.join(' > ');
}

/**
 * Get detailed information about an element
 */
function getElementDetails(element) {
  const rect = element.getBoundingClientRect();
  const computedStyle = window.getComputedStyle(element);

  // Get all attributes
  const attributes = {};
  for (let attr of element.attributes) {
    attributes[attr.name] = attr.value;
  }

  // Get data attributes
  const dataAttributes = {};
  Object.keys(attributes).forEach(key => {
    if (key.startsWith('data-')) {
      dataAttributes[key] = attributes[key];
    }
  });

  // Get ARIA attributes
  const ariaAttributes = {};
  Object.keys(attributes).forEach(key => {
    if (key.startsWith('aria-')) {
      ariaAttributes[key] = attributes[key];
    }
  });

  // Get parent info
  const parent = element.parentElement ? {
    tag: element.parentElement.tagName.toLowerCase(),
    id: element.parentElement.id || null,
    classes: element.parentElement.className || null,
  } : null;

  // Get children info
  const children = Array.from(element.children).map(child => ({
    tag: child.tagName.toLowerCase(),
    id: child.id || null,
    text: child.textContent.trim().substring(0, 50),
  }));

  return {
    identity: {
      tag: element.tagName.toLowerCase(),
      id: element.id || null,
      classes: element.className || null,
      role: element.getAttribute('role') || null,
      selector: generateSelector(element),
    },
    content: {
      ownText: element.childNodes.length > 0
        ? Array.from(element.childNodes)
            .filter(n => n.nodeType === Node.TEXT_NODE)
            .map(n => n.textContent.trim())
            .join(' ')
        : '',
      fullText: element.textContent.trim().substring(0, 500),
      childrenCount: element.children.length,
    },
    attributes: attributes,
    dataAttributes: dataAttributes,
    ariaAttributes: ariaAttributes,
    visual: {
      position: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
      display: computedStyle.display,
      visibility: computedStyle.visibility,
      backgroundColor: computedStyle.backgroundColor,
      color: computedStyle.color,
      fontSize: computedStyle.fontSize,
    },
    relationships: {
      parent: parent,
      siblings: element.parentElement ? element.parentElement.children.length - 1 : 0,
      children: children,
    },
    interactive: {
      isLink: element.tagName.toLowerCase() === 'a',
      isButton: element.tagName.toLowerCase() === 'button' || element.getAttribute('role') === 'button',
      isInput: ['input', 'textarea', 'select'].includes(element.tagName.toLowerCase()),
      href: element.getAttribute('href') || null,
      type: element.getAttribute('type') || null,
    },
    accessibility: {
      alt: element.getAttribute('alt') || null,
      label: element.getAttribute('aria-label') || null,
      describedBy: element.getAttribute('aria-describedby') || null,
      tabIndex: element.getAttribute('tabindex') || null,
    },
  };
}

/**
 * Highlight element on hover
 */
function highlightElement(element) {
  if (!element || element === document.documentElement || element === document.body) {
    overlay.style.display = 'none';
    label.style.display = 'none';
    return;
  }

  const rect = element.getBoundingClientRect();
  const scrollX = window.scrollX || window.pageXOffset;
  const scrollY = window.scrollY || window.pageYOffset;

  overlay.style.display = 'block';
  overlay.style.top = (rect.top + scrollY) + 'px';
  overlay.style.left = (rect.left + scrollX) + 'px';
  overlay.style.width = rect.width + 'px';
  overlay.style.height = rect.height + 'px';

  // Show label
  const tagName = element.tagName.toLowerCase();
  const id = element.id ? `#${element.id}` : '';
  const classes = element.className && typeof element.className === 'string'
    ? `.${element.className.split(' ').filter(c => c).slice(0, 2).join('.')}`
    : '';

  label.textContent = `${tagName}${id}${classes}`;
  label.style.display = 'block';
  label.style.top = (rect.top + scrollY - 24) + 'px';
  label.style.left = (rect.left + scrollX) + 'px';

  hoveredElement = element;
}

/**
 * Handle mouse move in inspect mode
 */
function handleMouseMove(e) {
  if (!inspectMode) return;

  e.preventDefault();
  e.stopPropagation();

  highlightElement(e.target);
}

/**
 * Handle click in inspect mode
 */
function handleClick(e) {
  if (!inspectMode) return;

  e.preventDefault();
  e.stopPropagation();

  selectedElement = hoveredElement;

  if (selectedElement) {
    const details = getElementDetails(selectedElement);

    // Send to popup (or background if popup is closed)
    chrome.runtime.sendMessage({
      action: 'elementSelected',
      data: details,
    }).catch(err => {
      // If popup is closed, store the data and it will be retrieved when reopened
      console.log('Popup closed, storing element data');
    });

    // Exit inspect mode visually but keep state for popup
    overlay.style.display = 'none';
    label.style.display = 'none';
    document.body.style.cursor = '';
    document.removeEventListener('mousemove', handleMouseMove, true);
    document.removeEventListener('click', handleClick, true);
    inspectMode = false;
  }
}

/**
 * Enable/disable inspect mode
 */
function setInspectMode(enabled) {
  inspectMode = enabled;

  if (enabled) {
    document.addEventListener('mousemove', handleMouseMove, true);
    document.addEventListener('click', handleClick, true);
    document.body.style.cursor = 'crosshair';
  } else {
    document.removeEventListener('mousemove', handleMouseMove, true);
    document.removeEventListener('click', handleClick, true);
    document.body.style.cursor = '';
    overlay.style.display = 'none';
    label.style.display = 'none';
  }
}

/**
 * Listen for messages from popup
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'ping':
      // Simple ping to check if content script is loaded
      sendResponse({ status: 'ready' });
      break;

    case 'getPageHTML':
      sendResponse({ html: getPageHTML() });
      break;

    case 'getPageAnalysis':
      sendResponse({ analysis: getPageAnalysis() });
      break;

    case 'toggleInspectMode':
      setInspectMode(request.enabled);
      sendResponse({ success: true });
      break;

    case 'getElementBySelector':
      try {
        const element = document.querySelector(request.selector);
        if (element) {
          const details = getElementDetails(element);
          sendResponse({ success: true, data: details });
        } else {
          sendResponse({ success: false, error: 'Element not found' });
        }
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
      break;

    default:
      sendResponse({ error: 'Unknown action' });
  }

  return true; // Keep channel open for async response
});

// Clean up on unload
window.addEventListener('beforeunload', () => {
  setInspectMode(false);
});
