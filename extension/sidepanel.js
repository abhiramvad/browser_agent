/**
 * Popup Script - Handles UI interactions and communication
 */

// State
let currentTab = null;
let conversationHistory = [];
let settings = {
  apiKey: '',
  modelName: 'gpt-4-turbo-preview',
  enablePlanning: true,
};

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  await initializeCurrentTab();
  setupEventListeners();
  updatePageTitle();

  // Check if we need to restore inspect mode state
  await checkInspectModeState();

  // Listen for tab changes
  setupTabChangeListener();
});

/**
 * Load settings from storage
 */
async function loadSettings() {
  const stored = await chrome.storage.local.get(['settings']);
  if (stored.settings) {
    settings = { ...settings, ...stored.settings };
  }

  // Update settings UI
  if (document.getElementById('apiKey')) {
    document.getElementById('apiKey').value = settings.apiKey || '';
    document.getElementById('modelName').value = settings.modelName || 'gpt-4-turbo-preview';
    document.getElementById('enablePlanning').checked = settings.enablePlanning !== false;
  }
}

/**
 * Save settings to storage
 */
async function saveSettings() {
  settings.apiKey = document.getElementById('apiKey').value.trim();
  settings.modelName = document.getElementById('modelName').value;
  settings.enablePlanning = document.getElementById('enablePlanning').checked;

  await chrome.storage.local.set({ settings });

  showStatus('Settings saved successfully!', 'success');
}

/**
 * Show status message
 */
function showStatus(message, type = 'success') {
  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
  statusEl.style.display = 'block';

  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 3000);
}

/**
 * Get current active tab
 */
async function initializeCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentTab = tab;
}

/**
 * Update page title in header
 */
async function updatePageTitle() {
  if (!currentTab) return;

  const pageTitle = document.getElementById('pageTitle');
  pageTitle.textContent = currentTab.title || 'Unknown Page';
}

/**
 * Check if inspect mode was active and restore state
 */
async function checkInspectModeState() {
  const { inspectModeActive } = await chrome.storage.local.get(['inspectModeActive']);

  if (inspectModeActive) {
    // Switch to inspect tab
    switchMode('inspect');

    // Update button state
    const button = document.getElementById('inspectToggle');
    button.classList.add('active');
    button.textContent = 'Stop Inspecting (Click to cancel)';

    // Show instruction
    const resultsDiv = document.getElementById('inspectResults');
    resultsDiv.innerHTML = `
      <div style="background: #e8eaf6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
        <p style="font-size: 13px; color: #555; margin: 0;">
          ✅ <strong>Inspect mode is active!</strong><br><br>
          Hover over any element on the page - it will highlight in blue.<br>
          Click on an element to see its detailed analysis here.
        </p>
      </div>
    `;
  }
}

/**
 * Setup tab change listener
 */
function setupTabChangeListener() {
  // Listen for tab activation (user switches tabs)
  chrome.tabs.onActivated.addListener(async (activeInfo) => {
    await handleTabChange(activeInfo.tabId);
  });

  // Listen for tab updates (page navigation within same tab)
  chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    // Only handle when page is fully loaded
    if (changeInfo.status === 'complete') {
      // Check if this is the current active tab
      const [currentActiveTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (currentActiveTab && currentActiveTab.id === tabId) {
        await handleTabChange(tabId);
      }
    }
  });
}

/**
 * Handle tab change
 */
async function handleTabChange(tabId) {
  // Get the new tab info
  const tab = await chrome.tabs.get(tabId);
  currentTab = tab;

  // Update page title
  updatePageTitle();

  // Clear conversation history for new page
  conversationHistory = [];

  // Add a system message indicating tab change
  const messagesContainer = document.getElementById('chatMessages');
  if (messagesContainer && messagesContainer.children.length > 1) {
    // Only show if there were previous messages
    addMessage('system', `📍 Switched to: ${tab.title || tab.url}`);
  }

  // Turn off inspect mode if it was active
  const { inspectModeActive } = await chrome.storage.local.get(['inspectModeActive']);
  if (inspectModeActive) {
    const button = document.getElementById('inspectToggle');
    if (button && button.classList.contains('active')) {
      button.classList.remove('active');
      button.textContent = 'Start Inspecting';
      await chrome.storage.local.set({ inspectModeActive: false });

      const resultsDiv = document.getElementById('inspectResults');
      if (resultsDiv) {
        resultsDiv.innerHTML = `
          <div style="background: #fff3cd; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
            <p style="font-size: 13px; color: #856404; margin: 0;">
              ℹ️ You switched tabs. Inspect mode has been turned off.<br>
              Click "Start Inspecting" to inspect elements on this new page.
            </p>
          </div>
        `;
      }
    }
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  // Mode tabs
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => switchMode(tab.dataset.mode));
  });

  // Chat input
  const chatInput = document.getElementById('chatInput');
  const sendBtn = document.getElementById('sendBtn');

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  });

  chatInput.addEventListener('input', () => {
    // Auto-resize textarea
    chatInput.style.height = 'auto';
    chatInput.style.height = chatInput.scrollHeight + 'px';
  });

  sendBtn.addEventListener('click', sendMessage);

  // Inspect mode
  const inspectToggle = document.getElementById('inspectToggle');
  inspectToggle.addEventListener('click', toggleInspectMode);

  // Settings
  const saveSettingsBtn = document.getElementById('saveSettings');
  if (saveSettingsBtn) {
    saveSettingsBtn.addEventListener('click', saveSettings);
  }

  // Listen for element selection from content script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'elementSelected') {
      handleElementSelected(request.data);
    }
  });
}

/**
 * Switch between modes
 */
function switchMode(mode) {
  // Update tabs
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });

  // Update content
  document.querySelectorAll('.mode-content').forEach(content => {
    content.classList.toggle('active', content.id === `${mode}-mode`);
  });
}

/**
 * Send chat message
 */
async function sendMessage() {
  const input = document.getElementById('chatInput');
  const message = input.value.trim();

  if (!message) return;

  // Check API key
  if (!settings.apiKey) {
    addMessage('system', 'Please configure your API key in Settings first.');
    switchMode('settings');
    return;
  }

  // Clear input
  input.value = '';
  input.style.height = 'auto';

  // Add user message
  addMessage('user', message);

  // Show thinking indicator
  const thinkingId = addThinkingIndicator();

  try {
    // Get page HTML
    const pageData = await getPageData();

    // Send to background for AI processing
    const response = await chrome.runtime.sendMessage({
      action: 'chat',
      message: message,
      pageData: pageData,
      conversationHistory: conversationHistory,
      settings: settings,
    });

    // Remove thinking indicator
    removeThinkingIndicator(thinkingId);

    if (response.success) {
      addMessage('assistant', response.answer, response.metadata);

      // Update conversation history
      conversationHistory.push(
        { role: 'user', content: message },
        { role: 'assistant', content: response.answer }
      );
    } else {
      addMessage('system', `Error: ${response.error}`);
    }
  } catch (error) {
    removeThinkingIndicator(thinkingId);
    addMessage('system', `Error: ${error.message}`);
  }
}

/**
 * Check if content script is loaded
 */
async function ensureContentScriptLoaded(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { action: 'ping' });
    return true;
  } catch (error) {
    // Content script not loaded, inject it
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tabId },
        files: ['content.js']
      });

      // Wait a bit for script to initialize
      await new Promise(resolve => setTimeout(resolve, 100));
      return true;
    } catch (injectionError) {
      console.error('Failed to inject content script:', injectionError);
      return false;
    }
  }
}

/**
 * Get page data from content script
 */
async function getPageData() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Check if we can access this tab
  if (!tab || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
    throw new Error('Cannot access this page. Try a regular website instead.');
  }

  // Ensure content script is loaded
  const isLoaded = await ensureContentScriptLoaded(tab.id);
  if (!isLoaded) {
    throw new Error('Failed to load page analyzer. Please refresh the page and try again.');
  }

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'getPageAnalysis',
    });

    const htmlResponse = await chrome.tabs.sendMessage(tab.id, {
      action: 'getPageHTML',
    });

    return {
      analysis: response.analysis,
      html: htmlResponse.html,
    };
  } catch (error) {
    console.error('Error getting page data:', error);
    throw new Error('Could not read page data. Please refresh the page and try again.');
  }
}

/**
 * Add message to chat
 */
function addMessage(role, content, metadata = null) {
  const messagesContainer = document.getElementById('chatMessages');

  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${role}`;

  const contentDiv = document.createElement('div');
  contentDiv.className = 'message-content';

  // Convert markdown-like formatting
  let formattedContent = content
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');

  contentDiv.innerHTML = formattedContent;
  messageDiv.appendChild(contentDiv);

  if (metadata && role === 'assistant') {
    const metaDiv = document.createElement('div');
    metaDiv.className = 'message-meta';
    metaDiv.textContent = `${metadata.questionType || 'query'} • ${metadata.complexity || 'simple'}${metadata.usedPlanning ? ' • planned' : ''}`;
    messageDiv.appendChild(metaDiv);
  }

  messagesContainer.appendChild(messageDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/**
 * Add thinking indicator
 */
function addThinkingIndicator() {
  const messagesContainer = document.getElementById('chatMessages');

  const thinkingDiv = document.createElement('div');
  thinkingDiv.className = 'message assistant';
  thinkingDiv.id = 'thinking-' + Date.now();

  thinkingDiv.innerHTML = `
    <div class="thinking">
      <span>Thinking</span>
      <div class="thinking-dots">
        <div class="thinking-dot"></div>
        <div class="thinking-dot"></div>
        <div class="thinking-dot"></div>
      </div>
    </div>
  `;

  messagesContainer.appendChild(thinkingDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;

  return thinkingDiv.id;
}

/**
 * Remove thinking indicator
 */
function removeThinkingIndicator(id) {
  const indicator = document.getElementById(id);
  if (indicator) {
    indicator.remove();
  }
}

/**
 * Toggle inspect mode
 */
async function toggleInspectMode() {
  const button = document.getElementById('inspectToggle');
  const isActive = button.classList.contains('active');

  if (!isActive) {
    // Get current tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Check if we can access this page
    if (!tab || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) {
      const resultsDiv = document.getElementById('inspectResults');
      resultsDiv.innerHTML = `
        <div class="status-message error">
          Cannot inspect this page. Please navigate to a regular website and try again.
        </div>
      `;
      return;
    }

    // Ensure content script is loaded
    const isLoaded = await ensureContentScriptLoaded(tab.id);
    if (!isLoaded) {
      const resultsDiv = document.getElementById('inspectResults');
      resultsDiv.innerHTML = `
        <div class="status-message error">
          Failed to initialize inspector. Please refresh the page and try again.
        </div>
      `;
      return;
    }

    // Enable inspect mode
    button.classList.add('active');
    button.textContent = 'Stop Inspecting (Click to cancel)';

    // Mark that we're in inspect mode
    await chrome.storage.local.set({ inspectModeActive: true });

    try {
      await chrome.tabs.sendMessage(tab.id, {
        action: 'toggleInspectMode',
        enabled: true,
      });

      // Add instruction message
      const resultsDiv = document.getElementById('inspectResults');
      resultsDiv.innerHTML = `
        <div style="background: #e8eaf6; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
          <p style="font-size: 13px; color: #555; margin: 0;">
            ✅ <strong>Inspect mode is active!</strong><br><br>
            Hover over any element on the page - it will highlight in blue.<br>
            Click on an element to see its detailed analysis here.
          </p>
        </div>
      `;
    } catch (error) {
      console.error('Error enabling inspect mode:', error);
      button.classList.remove('active');
      button.textContent = 'Start Inspecting';

      const resultsDiv = document.getElementById('inspectResults');
      resultsDiv.innerHTML = `
        <div class="status-message error">
          Failed to start inspect mode. Please refresh the page and try again.
        </div>
      `;
    }
  } else {
    // Disable inspect mode
    button.classList.remove('active');
    button.textContent = 'Start Inspecting';

    await chrome.storage.local.set({ inspectModeActive: false });

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.tabs.sendMessage(tab.id, {
      action: 'toggleInspectMode',
      enabled: false,
    });

    // Clear results
    const resultsDiv = document.getElementById('inspectResults');
    resultsDiv.innerHTML = '';
  }
}

/**
 * Handle element selection from content script
 */
async function handleElementSelected(elementData) {
  // Clear inspect mode state
  await chrome.storage.local.set({ inspectModeActive: false });

  const button = document.getElementById('inspectToggle');
  button.classList.remove('active');
  button.textContent = 'Start Inspecting';

  // Make sure we're on the inspect tab
  switchMode('inspect');

  // Show loading
  const resultsDiv = document.getElementById('inspectResults');
  resultsDiv.innerHTML = '<div class="loading"><div class="spinner"></div><p>Analyzing element...</p></div>';

  try {
    // Check API key
    if (!settings.apiKey) {
      resultsDiv.innerHTML = `
        <div class="status-message error">
          Please configure your API key in Settings first.
        </div>
      `;
      return;
    }

    // Get AI insights
    const response = await chrome.runtime.sendMessage({
      action: 'inspect',
      elementData: elementData,
      settings: settings,
    });

    if (response.success) {
      displayElementDetails(elementData, response.insights);
    } else {
      resultsDiv.innerHTML = `<div class="status-message error">${response.error}</div>`;
    }
  } catch (error) {
    resultsDiv.innerHTML = `<div class="status-message error">Error: ${error.message}</div>`;
  }
}

/**
 * Display element details
 */
function displayElementDetails(data, insights) {
  const resultsDiv = document.getElementById('inspectResults');

  let html = '<div class="element-details">';

  // Element Identity
  html += '<h4>🎯 Element Identity</h4>';
  html += `<p><strong>Tag:</strong> <code>&lt;${data.identity.tag}&gt;</code></p>`;
  if (data.identity.id) html += `<p><strong>ID:</strong> <code>${data.identity.id}</code></p>`;
  if (data.identity.classes) html += `<p><strong>Classes:</strong> <code>${data.identity.classes}</code></p>`;
  if (data.identity.role) html += `<p><strong>Role:</strong> <code>${data.identity.role}</code></p>`;
  html += `<p><strong>Selector:</strong> <code>${data.identity.selector}</code></p>`;

  // Content
  html += '<h4>📝 Content</h4>';
  if (data.content.ownText) {
    html += `<p><strong>Text:</strong> "${data.content.ownText.substring(0, 100)}${data.content.ownText.length > 100 ? '...' : ''}"</p>`;
  }
  html += `<p><strong>Children:</strong> ${data.content.childrenCount}</p>`;

  // Interactive
  if (data.interactive.isLink || data.interactive.isButton || data.interactive.isInput) {
    html += '<h4>⚡ Interactive</h4>';
    if (data.interactive.isLink && data.interactive.href) {
      html += `<p><strong>Link to:</strong> <code>${data.interactive.href}</code></p>`;
    }
    if (data.interactive.isButton) {
      html += `<p><strong>Type:</strong> Button</p>`;
    }
    if (data.interactive.isInput) {
      html += `<p><strong>Input Type:</strong> ${data.interactive.type || 'text'}</p>`;
    }
  }

  // Accessibility
  const hasAccessibility = data.accessibility.alt || data.accessibility.label ||
                          Object.keys(data.ariaAttributes).length > 0;
  if (hasAccessibility) {
    html += '<h4>♿ Accessibility</h4>';
    if (data.accessibility.alt) html += `<p><strong>Alt:</strong> "${data.accessibility.alt}"</p>`;
    if (data.accessibility.label) html += `<p><strong>Label:</strong> "${data.accessibility.label}"</p>`;
    if (Object.keys(data.ariaAttributes).length > 0) {
      html += '<p><strong>ARIA:</strong></p><ul>';
      for (const [key, value] of Object.entries(data.ariaAttributes)) {
        html += `<li><code>${key}</code>: "${value}"</li>`;
      }
      html += '</ul>';
    }
  }

  // AI Insights
  if (insights) {
    html += '<h4>🤖 AI Analysis</h4>';
    html += `<p>${insights.replace(/\n/g, '<br>')}</p>`;
  }

  html += '</div>';

  resultsDiv.innerHTML = html;
}
