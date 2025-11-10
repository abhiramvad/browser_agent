# Browser Agent - AI HTML Assistant

An intelligent AI agent that works as a **browser extension** to help you understand and interact with any webpage. Chat with pages, ask questions about their content, and inspect elements with detailed AI-powered analysis.

![Browser Extension](https://img.shields.io/badge/Browser-Extension-blue)
![AI Powered](https://img.shields.io/badge/AI-Powered-purple)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-green)
![Side Panel](https://img.shields.io/badge/Side_Panel-Enabled-success)

> **✨ NEW**: Now uses Chrome's **Side Panel** - stays open while you browse and inspect elements! No more popup closing issues!

## Features

### 🤖 **Intelligent Chat Mode**
- Ask questions about page content and structure
- Advanced planning for complex queries
- Chain-of-thought reasoning for analytical questions
- Contextual answers with specific element references

### 🔍 **Inspect Mode**
- Select any element on the page
- Get comprehensive details including:
  - Element identity (tag, ID, classes, role)
  - Visual properties (styles, CSS classes)
  - Content and purpose analysis
  - Relationships (parent, siblings, children)
  - Accessibility features (ARIA, alt text, labels)
  - Interactive properties (links, handlers, forms)
  - Data attributes

### 🎯 **Planning & Reasoning**
- Automatic question complexity assessment
- Step-by-step execution plans for complex queries
- Multiple reasoning strategies based on question type
- Transparent reasoning process

## 🚀 Quick Start (Browser Extension)

### 1. Install the Extension

```bash
# Clone or download this repository
cd browser_agent

# Create placeholder icons (or add your own to extension/icons/)
./create-icons.sh

# Load in Chrome:
# 1. Open chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the "extension" folder
```

### 2. Configure API Key

1. Get your OpenAI API key from [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Click the Browser Agent icon in your toolbar
3. Go to Settings tab
4. Enter your API key
5. Click "Save Settings"

### 3. Start Using!

**Chat Mode:**
- Open any website
- Click the extension icon
- Ask questions about the page

**Inspect Mode:**
- Click the extension icon
- Switch to Inspect tab
- Click "Start Inspecting"
- Click any element on the page

📖 **[Complete Extension Guide](EXTENSION_GUIDE.md)** - Detailed setup and usage

## 💡 Example Questions

### Factual
- "What is the page title?"
- "How many links are in the navigation?"

### Analytical
- "What is the main purpose of this page?"
- "Why is the navigation structured this way?"

### Comparative
- "What's the difference between these two sections?"

### Navigational
- "How do I find the login button?"

### Procedural
- "How do I submit this form?"

## 📦 Alternative: Use as Node.js Library

You can also use the core agent logic as a standalone library:

```bash
npm install
cp .env.example .env
# Add your OPENAI_API_KEY to .env
```

```javascript
import { BrowserAgent } from './src/index.js';

const agent = new BrowserAgent({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4-turbo-preview',
  enablePlanning: true,
});

await agent.loadHTML(htmlString);
const response = await agent.chat('What is the main heading?');
console.log(response.answer);
```

Run examples:
```bash
node examples/basic-usage.js
node examples/inspect-mode-demo.js
```

## Architecture

### Core Components

#### 1. **BrowserAgent** (`src/agent/browserAgent.js`)
Main orchestrator that coordinates all functionality:
- HTML loading and parsing
- Chat mode management
- Inspect mode coordination
- Conversation history tracking

#### 2. **HTMLParser** (`src/utils/htmlParser.js`)
Analyzes HTML structure and content:
- Extracts metadata, headings, sections
- Identifies interactive elements
- Generates element selectors
- Provides search capabilities
- Analyzes accessibility features

#### 3. **ReasoningEngine** (`src/agent/reasoningEngine.js`)
Implements intelligent planning and reasoning:
- Question complexity assessment
- Question type classification (factual, analytical, comparative, etc.)
- Step-by-step plan generation
- Context preparation
- Reasoning prompt construction

#### 4. **InspectMode** (`src/modes/inspectMode.js`)
Detailed element analysis:
- Comprehensive element inspection
- Formatted report generation
- Purpose determination
- Contextual analysis

#### 5. **Prompt System** (`src/prompts/system.js`)
Specialized prompts for different modes:
- Agent system prompt
- Planning prompt
- Inspect mode prompt
- Question answering prompt
- Reasoning chain prompt

## How It Works

### Chat Mode Flow

```
User Question
    ↓
Question Analysis (ReasoningEngine)
- Assess complexity
- Determine type
- Identify required context
    ↓
Planning (if needed)
- Create step-by-step plan
- Define search strategy
- Specify execution steps
    ↓
Context Preparation
- Extract relevant HTML sections
- Prepare metadata
- Format for LLM
    ↓
LLM Processing
- System prompt (mode-specific)
- User prompt with plan & context
- Chain-of-thought reasoning
    ↓
Answer Generation
- Direct response
- Evidence from HTML
- Element references
```

### Inspect Mode Flow

```
Element Selector
    ↓
HTMLParser
- Find element
- Extract all details
- Analyze relationships
    ↓
InspectMode
- Format comprehensive report
- Determine purpose
- Assess accessibility
    ↓
LLM Analysis
- Additional insights
- Issue identification
- Improvement suggestions
    ↓
Detailed Report
```

## Question Types & Strategies

The agent automatically detects question types and applies appropriate strategies:

| Type | Examples | Strategy |
|------|----------|----------|
| **Factual** | "What is the page title?" | Direct lookup |
| **Analytical** | "Why is this element here?" | Comprehensive analysis |
| **Comparative** | "Difference between these sections?" | Multi-element comparison |
| **Navigational** | "How to find the login button?" | Selector search |
| **Procedural** | "How do I submit the form?" | Step-by-step analysis |

## Planning System

For complex questions, the agent creates a detailed plan:

```
1. Understanding Phase
   - Parse question
   - Extract key terms
   - Identify assumptions

2. Context Gathering
   - Locate relevant elements
   - Extract necessary data
   - Consider relationships

3. Analysis Phase
   - Apply strategy
   - Process information
   - Identify patterns

4. Synthesis
   - Combine findings
   - Format answer
   - Add evidence

5. Validation
   - Verify accuracy
   - Check completeness
   - Ensure evidence-based
```

## API Reference

### BrowserAgent

#### Constructor
```javascript
new BrowserAgent(config)
```
- `config.apiKey`: OpenAI API key
- `config.model`: Model name (default: 'gpt-4-turbo-preview')
- `config.enablePlanning`: Enable planning for complex queries (default: true)
- `config.maxTokens`: Max response tokens (default: 4000)
- `config.temperature`: Model temperature (default: 0.7)

#### Methods

##### `loadHTML(html)`
Load HTML content for analysis.
```javascript
const result = await agent.loadHTML(htmlString);
// Returns: { success, analysis, message }
```

##### `chat(message)`
Ask questions about the loaded HTML.
```javascript
const response = await agent.chat('What links are in the navigation?');
// Returns: { answer, metadata }
```

##### `inspect(selector)`
Inspect a specific element.
```javascript
const inspection = await agent.inspect('#button-id');
// Returns: { success, selector, elementData, formattedReport, aiInsights }
```

##### `searchByText(searchText)`
Search for elements containing specific text.
```javascript
const results = agent.searchByText('Submit');
// Returns: Array of matching elements
```

##### `getPageSummary()`
Get high-level page statistics.
```javascript
const summary = agent.getPageSummary();
```

##### `resetConversation()`
Clear conversation history.
```javascript
agent.resetConversation();
```

##### `exportConversation()`
Export conversation history.
```javascript
const history = agent.exportConversation();
```

## Examples

See the `examples/` directory for complete working examples:

- **`basic-usage.js`**: Comprehensive demo of all features
- **`inspect-mode-demo.js`**: Detailed element inspection examples

Run examples:
```bash
node examples/basic-usage.js
node examples/inspect-mode-demo.js
```

## Use Cases

### 1. **Web Scraping & Analysis**
- Understand page structure before scraping
- Identify correct selectors for data extraction
- Analyze form submission requirements

### 2. **Accessibility Auditing**
- Inspect elements for ARIA attributes
- Check alt text and labels
- Verify semantic structure

### 3. **Testing & QA**
- Verify element properties
- Understand interaction flows
- Generate test selectors

### 4. **Documentation Generation**
- Extract page structure
- Document element purposes
- Create element reference guides

### 5. **SEO Analysis**
- Analyze heading hierarchy
- Check metadata completeness
- Review content structure

## Advanced Usage

### Custom Context Filtering

```javascript
// The ReasoningEngine automatically identifies needed context
// You can also prepare specific context manually

import { ReasoningEngine } from './src/index.js';

const reasoningEngine = new ReasoningEngine();
const analysis = reasoningEngine.analyzeQuestion(
  'What forms are on this page?',
  htmlAnalysis
);

console.log(analysis.contextNeeded); // ['interactive']
```

### Custom Prompts

```javascript
import { buildSystemPrompt } from './src/index.js';

// Build custom system prompt
const customPrompt = buildSystemPrompt('chat');
console.log(customPrompt);
```

### Direct HTML Parser Usage

```javascript
import { HTMLParser } from './src/index.js';

const parser = new HTMLParser(htmlString);
const headings = parser.getHeadings();
const sections = parser.getSections();
const elementDetails = parser.findElement('#my-element');
```

## Reasoning & Planning Philosophy

The agent follows these principles:

1. **Plan Before Acting**: Complex questions get explicit plans
2. **Transparency**: Show reasoning process to users
3. **Evidence-Based**: All answers cite actual HTML content
4. **Context-Aware**: Consider full page context, not just isolated elements
5. **Adaptive**: Different strategies for different question types

## Prompts Explained

### System Prompt
Defines the agent's role, capabilities, and response format. Tells the agent it's an HTML analysis expert.

### Planning Prompt
Guides the agent through creating step-by-step plans for complex queries. Asks: What info is needed? How to find it? How to present it?

### Inspect Mode Prompt
Provides a structured template for element inspection reports. Ensures comprehensive coverage of all element aspects.

### Question Answering Prompt
Guides the agent through the process of analyzing questions and formulating accurate answers.

### Reasoning Chain Prompt
Implements chain-of-thought reasoning: Question Analysis → Information Gathering → Synthesis → Answer Formulation

## Performance Considerations

- **Token Usage**: The agent optimizes context by only including relevant HTML sections
- **Planning Overhead**: Planning adds ~1-2s but significantly improves answer quality for complex questions
- **Caching**: Parsed HTML analysis is cached for multiple queries

## 📚 Documentation

- **[Extension Guide](EXTENSION_GUIDE.md)** - Complete browser extension setup and usage
- **[Architecture](ARCHITECTURE.md)** - System design and technical details
- **[API Reference](#api-reference)** - Node.js library API (see above)

## 🎯 Use Cases

### Web Development
✅ Find CSS selectors for testing/automation
✅ Understand page structure before scraping
✅ Debug form submissions
✅ Analyze accessibility

### Content Analysis
✅ Summarize articles
✅ Extract key information
✅ Compare content sections

### Learning & Research
✅ Understand website structure
✅ Study accessibility patterns
✅ Analyze UI/UX design

### QA & Testing
✅ Verify element properties
✅ Test navigation flows
✅ Generate test selectors

## 🔒 Privacy & Security

- **Local Storage**: API key stored locally in your browser
- **No Tracking**: We don't collect any data
- **Direct API**: Calls go directly to OpenAI from your browser
- **Open Source**: All code is visible and auditable

## 💰 Costs

Uses your OpenAI API key:
- **GPT-4 Turbo**: ~$0.01-0.03 per question (recommended)
- **GPT-3.5 Turbo**: ~$0.001-0.003 per question

Monitor at [platform.openai.com/usage](https://platform.openai.com/usage)

## 🐛 Troubleshooting

### Extension won't load
- Check icons exist in `extension/icons/`
- Run `./create-icons.sh` to create placeholders

### API errors
- Verify API key (starts with `sk-`)
- Check credits at OpenAI
- Try "Test Connection" in Settings

See [EXTENSION_GUIDE.md](EXTENSION_GUIDE.md) for more help.

## 🤝 Contributing

Contributions welcome! Areas for improvement:

- [ ] Support for Anthropic Claude API
- [ ] Screenshot analysis integration
- [ ] Multi-page conversation context
- [ ] Export conversation history
- [ ] Firefox support (Manifest V2)
- [ ] Custom prompt templates
- [ ] Keyboard shortcuts
- [ ] Dark mode

## 📝 License

MIT License

## 🙏 Credits

Built with:
- [OpenAI API](https://openai.com/) - AI language model
- [Chrome Extensions API](https://developer.chrome.com/docs/extensions/) - Browser integration
- [Cheerio](https://cheerio.js.org/) - HTML parsing (Node.js library)

---

**Made with ❤️ for understanding the web better**

Questions? Open an issue on GitHub!
