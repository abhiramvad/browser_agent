# Browser Extension Installation Guide

This guide will help you install and use the Browser Agent extension in Chrome, Edge, or any Chromium-based browser.

## 🚀 Quick Start

### Step 1: Prepare Icons (Optional but Recommended)

The extension needs icon files. You have two options:

#### Option A: Use Simple Placeholder Icons

Create simple colored squares as placeholders:

```bash
# On macOS/Linux, you can create placeholder PNGs with ImageMagick:
convert -size 16x16 xc:#667eea extension/icons/icon16.png
convert -size 48x48 xc:#667eea extension/icons/icon48.png
convert -size 128x128 xc:#667eea extension/icons/icon128.png
```

Or manually create 3 small PNG files (any simple image will work for testing).

#### Option B: Create Proper Icons

1. Use a tool like [Canva](https://www.canva.com) or [Figma](https://www.figma.com)
2. Create icons with the robot emoji 🤖 or a similar AI symbol
3. Export in sizes: 16x16, 48x48, and 128x128 pixels
4. Save as `icon16.png`, `icon48.png`, `icon128.png` in `extension/icons/`

### Step 2: Get Your OpenAI API Key

1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Sign in or create an account
3. Click "Create new secret key"
4. Copy the key (it starts with `sk-`)
5. **Important**: You'll need this key in Step 4

### Step 3: Load the Extension

#### Chrome / Edge / Brave / Chromium

1. Open your browser
2. Navigate to:
   - **Chrome**: `chrome://extensions/`
   - **Edge**: `edge://extensions/`
   - **Brave**: `brave://extensions/`

3. Enable **Developer mode** (toggle in top-right corner)

4. Click **"Load unpacked"**

5. Navigate to and select the `extension` folder:
   ```
   /Users/abhiram/Documents/browser_agent/extension
   ```

6. The extension should now appear in your extensions list!

7. **Pin the extension**:
   - Click the puzzle piece icon in your toolbar
   - Find "Browser Agent - AI HTML Assistant"
   - Click the pin icon to keep it visible

### Step 4: Configure API Key

1. Click the Browser Agent icon in your toolbar
2. Click the **⚙️ Settings** tab
3. Enter your OpenAI API key
4. Select your preferred model (GPT-4 Turbo recommended)
5. Click **"Save Settings"**
6. Optionally, click **"Test Connection"** to verify it works

### Step 5: Start Using!

You're all set! Now you can:

## 📖 How to Use

### Chat Mode 💬

Ask questions about any webpage:

1. Open any website
2. Click the Browser Agent icon
3. Make sure you're on the **Chat** tab
4. Type your question, for example:
   - "What is this page about?"
   - "How many forms are on this page?"
   - "What are the main navigation links?"
   - "Summarize the key points from this article"
   - "What's the main call-to-action on this page?"

5. Press Enter or click **Send**
6. The AI will analyze the page and answer your question!

**Example Questions:**
- **Factual**: "What is the page title?"
- **Analytical**: "Why is this navigation structured this way?"
- **Comparative**: "What's the difference between these two sections?"
- **Navigational**: "How do I find the login button?"
- **Procedural**: "How do I submit this form?"

### Inspect Mode 🔍

Get detailed information about any element on the page:

1. Click the Browser Agent icon
2. Switch to the **Inspect** tab
3. Click **"Start Inspecting"**
4. Your cursor will change to a crosshair
5. Hover over elements on the page (they'll highlight in blue)
6. Click on any element to inspect it
7. View detailed information including:
   - Element tag, ID, classes, and selector
   - Text content
   - Interactive properties (links, buttons, inputs)
   - Accessibility features (ARIA, alt text)
   - AI-generated insights and recommendations

**Great for:**
- Understanding complex page structures
- Finding the right CSS selector
- Checking accessibility
- Debugging form elements
- Analyzing interactive components

## 🎯 Use Cases

### 1. Web Development
- Quickly find CSS selectors for testing
- Understand page structure before scraping
- Debug form submissions
- Check accessibility compliance

### 2. Content Analysis
- Summarize long articles
- Extract key information from pages
- Compare sections of content
- Find specific information quickly

### 3. Learning & Research
- Understand how websites are built
- Learn about HTML structure
- Study accessibility patterns
- Analyze design patterns

### 4. QA & Testing
- Verify element properties
- Check form validation
- Test navigation flows
- Document UI components

## ⚙️ Settings Explained

### Model Selection

- **GPT-4 Turbo** (Recommended)
  - Most accurate and intelligent
  - Best for complex questions
  - Cost: ~$0.01-0.03 per question

- **GPT-4**
  - High quality responses
  - Good for detailed analysis
  - Cost: ~$0.03-0.06 per question

- **GPT-3.5 Turbo**
  - Faster responses
  - Good for simple questions
  - Cost: ~$0.001-0.003 per question

### Enable Planning

When enabled (recommended), the agent will:
- Analyze your question before answering
- Create a step-by-step plan for complex queries
- Provide more thorough and accurate responses
- Take slightly longer but give better results

## 🔒 Privacy & Security

### What data is sent to OpenAI?

When you use this extension:
- The HTML content of the page you're viewing is sent to OpenAI
- Your question or selected element is sent to OpenAI
- Your conversation history (within the current session) is sent for context

### What is NOT sent?

- Your browsing history
- Data from other tabs
- Passwords or form data (unless you specifically ask about them)
- Any personal information not visible on the current page

### Where is data stored?

- **API Key**: Stored locally in Chrome's storage (never sent anywhere except OpenAI)
- **Settings**: Stored locally in Chrome's storage
- **Conversations**: Not stored (cleared when you close the popup)

### Costs

- You'll be charged by OpenAI based on usage
- Each question typically costs $0.01-0.03 (GPT-4 Turbo)
- You can monitor usage at [OpenAI Platform](https://platform.openai.com/usage)

## 🐛 Troubleshooting

### Extension doesn't load
- Make sure you selected the correct `extension` folder
- Check that all files are present
- Try disabling and re-enabling developer mode

### "API key not configured" error
- Go to Settings tab
- Enter your API key (starts with `sk-`)
- Click Save Settings

### "API request failed" error
- Check your API key is correct
- Verify you have credits in your OpenAI account
- Check your internet connection
- Try clicking "Test Connection" in Settings

### Inspect mode doesn't work
- Make sure you clicked "Start Inspecting"
- Try refreshing the page
- Check browser console for errors (F12 → Console)

### No response to questions
- Check your API key has sufficient credits
- Try a simpler question first
- Check the browser console for errors
- Verify the page has loaded completely

### Icons not showing
- Add placeholder icons to `extension/icons/`
- Or create simple PNG files of any color
- Reload the extension after adding icons

## 🔄 Updating the Extension

If you make changes to the extension code:

1. Go to `chrome://extensions/`
2. Find "Browser Agent"
3. Click the refresh/reload icon (🔄)
4. The extension will reload with your changes

## 🗑️ Uninstalling

1. Go to `chrome://extensions/`
2. Find "Browser Agent - AI HTML Assistant"
3. Click **"Remove"**
4. Confirm removal

Your API key and settings will be deleted automatically.

## 💡 Tips for Best Results

### Writing Good Questions

**Good:**
- "What are the main features listed on this product page?"
- "How is the navigation menu structured?"
- "What forms are present and what do they do?"

**Less Good:**
- "Tell me about this" (too vague)
- "Everything" (too broad)
- Questions about images (AI can't see images, only alt text)

### Using Inspect Mode

- Use it to understand complex components
- Great for finding exact selectors for automation
- Helpful for accessibility audits
- Useful when learning from other websites

### Managing Costs

- Use GPT-3.5 Turbo for simple questions
- Use GPT-4 Turbo for complex analysis
- Disable planning for simple factual questions
- Be specific in your questions to avoid follow-ups

## 🆘 Getting Help

If you encounter issues:

1. Check this guide's Troubleshooting section
2. Check the browser console (F12 → Console) for errors
3. Verify your OpenAI API key and credits
4. Try the extension on a simple webpage first

## 🎉 You're Ready!

The Browser Agent is a powerful tool for understanding and interacting with web pages. Experiment with different questions and explore the inspect mode to get the most out of it!

Happy browsing! 🤖✨
