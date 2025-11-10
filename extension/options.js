/**
 * Options Page Script
 */

// Load settings on page load
document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();
  setupEventListeners();
});

/**
 * Load settings from storage
 */
async function loadSettings() {
  const stored = await chrome.storage.local.get(['settings']);

  if (stored.settings) {
    document.getElementById('apiKey').value = stored.settings.apiKey || '';
    document.getElementById('modelName').value = stored.settings.modelName || 'gpt-4-turbo-preview';
    document.getElementById('enablePlanning').checked = stored.settings.enablePlanning !== false;
  }
}

/**
 * Setup event listeners
 */
function setupEventListeners() {
  document.getElementById('saveSettings').addEventListener('click', saveSettings);
  document.getElementById('testConnection').addEventListener('click', testConnection);
}

/**
 * Save settings
 */
async function saveSettings() {
  const settings = {
    apiKey: document.getElementById('apiKey').value.trim(),
    modelName: document.getElementById('modelName').value,
    enablePlanning: document.getElementById('enablePlanning').checked,
  };

  if (!settings.apiKey) {
    showStatus('Please enter your API key', 'error');
    return;
  }

  if (!settings.apiKey.startsWith('sk-')) {
    showStatus('Invalid API key format. API keys should start with "sk-"', 'error');
    return;
  }

  await chrome.storage.local.set({ settings });
  showStatus('Settings saved successfully! ✓', 'success');
}

/**
 * Test API connection
 */
async function testConnection() {
  const apiKey = document.getElementById('apiKey').value.trim();
  const modelName = document.getElementById('modelName').value;

  if (!apiKey) {
    showStatus('Please enter your API key first', 'error');
    return;
  }

  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = 'Testing connection...';
  statusEl.className = 'status-message';
  statusEl.style.display = 'block';
  statusEl.style.background = '#fff3cd';
  statusEl.style.color = '#856404';

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'user', content: 'Say "test successful" if you can read this.' }
        ],
        max_tokens: 10,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      showStatus('✓ Connection successful! API key is valid.', 'success');
    } else {
      const error = await response.json();
      showStatus(`Connection failed: ${error.error?.message || 'Unknown error'}`, 'error');
    }
  } catch (error) {
    showStatus(`Connection failed: ${error.message}`, 'error');
  }
}

/**
 * Show status message
 */
function showStatus(message, type) {
  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = message;
  statusEl.className = `status-message ${type}`;
  statusEl.style.display = 'block';

  if (type === 'success') {
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 5000);
  }
}
