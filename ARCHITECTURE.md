# Browser Agent Architecture

## Overview

The Browser Agent is designed with a modular architecture that separates concerns and enables intelligent HTML analysis through AI-powered reasoning.

## Design Principles

1. **Separation of Concerns**: Each module has a single, well-defined responsibility
2. **Planning First**: Complex queries are planned before execution
3. **Context Optimization**: Only relevant HTML sections are sent to the LLM
4. **Transparent Reasoning**: The agent shows its thought process
5. **Extensibility**: Easy to add new modes and reasoning strategies

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Interface                        │
│                     (Your Application)                       │
└───────────────────────┬─────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────────────────┐
│                      BrowserAgent                            │
│  - Orchestrates all components                              │
│  - Manages conversation state                               │
│  - Routes requests to appropriate mode                      │
└──┬────────────────┬─────────────────┬──────────────────────┘
   │                │                 │
   ▼                ▼                 ▼
┌──────────┐  ┌─────────────┐  ┌──────────────┐
│HTMLParser│  │ReasoningEng │  │  InspectMode │
│          │  │             │  │              │
│- Parse   │  │- Analyze Q  │  │- Element     │
│- Extract │  │- Create Plan│  │  details     │
│- Search  │  │- Prepare Ctx│  │- Format      │
│- Analyze │  │- Reasoning  │  │  reports     │
└──────────┘  └─────────────┘  └──────────────┘
      │              │                  │
      └──────────────┴──────────────────┘
                     │
                     ▼
            ┌────────────────┐
            │  Prompt System │
            │                │
            │- System prompts│
            │- Mode prompts  │
            │- Templates     │
            └────────────────┘
                     │
                     ▼
            ┌────────────────┐
            │   LLM (GPT-4)  │
            │                │
            │- Reasoning     │
            │- Analysis      │
            │- Answers       │
            └────────────────┘
```

## Component Details

### 1. BrowserAgent (Main Orchestrator)

**Responsibility**: Central coordinator for all agent functionality

**Key Functions**:
- `loadHTML()`: Initialize HTML parsing and analysis
- `chat()`: Handle question answering with planning
- `inspect()`: Coordinate element inspection
- `searchByText()`: Search for elements by content

**State Management**:
```javascript
{
  htmlParser: HTMLParser,           // Parses and searches HTML
  inspectMode: InspectMode,         // Handles element inspection
  reasoningEngine: ReasoningEngine, // Plans and reasons
  conversationHistory: Array,       // Maintains context
  currentHTML: String,              // Raw HTML
  htmlAnalysis: Object              // Cached analysis
}
```

**Decision Flow**:
```
User Request
    │
    ├──→ Chat Mode?
    │       │
    │       ├──→ Analyze Question (ReasoningEngine)
    │       ├──→ Create Plan (if complex)
    │       ├──→ Prepare Context
    │       └──→ Send to LLM
    │
    └──→ Inspect Mode?
            │
            ├──→ Find Element (HTMLParser)
            ├──→ Format Report (InspectMode)
            └──→ Get AI Insights
```

### 2. HTMLParser (HTML Analysis)

**Responsibility**: Parse, analyze, and search HTML content

**Key Functions**:
- `getPageAnalysis()`: Complete page structure analysis
- `findElement()`: Locate and analyze specific elements
- `searchByText()`: Text-based element search
- `generateSelector()`: Create unique CSS selectors

**Analysis Structure**:
```javascript
{
  metadata: {
    title, description, keywords, og tags, viewport
  },
  structure: {
    headings: [{ level, text, id, selector }],
    sections: [{ tag, id, classes, role, selector }],
    navigation: [{ id, classes, links, selector }],
    footer: { text, links, selector }
  },
  content: {
    text, selector, paragraphs, images, lists
  },
  interactive: {
    links, buttons, forms, inputs
  },
  accessibility: {
    landmarks, imagesWithoutAlt, ariaLabels
  },
  statistics: {
    totalElements, textLength, scriptsCount, depth
  }
}
```

**Selector Generation Strategy**:
1. Try ID (most unique)
2. Try class combination
3. Fall back to path-based selector with `:nth-of-type()`

### 3. ReasoningEngine (Planning & Analysis)

**Responsibility**: Analyze questions and create execution plans

**Question Analysis Pipeline**:
```
Question Text
    │
    ├──→ Assess Complexity (low/medium/high)
    │       - Pattern matching
    │       - Length analysis
    │       - Clause counting
    │
    ├──→ Determine Type
    │       - Factual: What/Where/When/Who
    │       - Analytical: Why/How/Explain
    │       - Comparative: Compare/Difference
    │       - Navigational: Find/Locate/Show
    │       - Procedural: How to/How do I
    │
    ├──→ Select Strategy
    │       - direct_lookup
    │       - comprehensive_analysis
    │       - multi_element_comparison
    │       - selector_search
    │       - step_by_step_analysis
    │
    └──→ Identify Required Context
            - navigation
            - headings
            - interactive
            - media
            - structure
            - overview
```

**Planning Structure**:
```javascript
{
  steps: [
    {
      number: 1,
      action: 'understand',
      description: 'Parse user question',
      details: { questionType, keyTerms }
    },
    {
      number: 2,
      action: 'gather_context',
      description: 'Extract relevant HTML',
      details: { elements: 'nav, a, button' }
    },
    {
      number: 3,
      action: 'analyze',
      description: 'Analyze patterns',
      details: { method: 'Deep analysis' }
    },
    {
      number: 4,
      action: 'synthesize',
      description: 'Combine findings',
      details: { format: 'Direct answer' }
    },
    {
      number: 5,
      action: 'validate',
      description: 'Verify accuracy',
      details: { checkPoints: [...] }
    }
  ],
  strategy: 'direct_lookup',
  estimatedComplexity: 'medium'
}
```

**Context Optimization**:
Instead of sending entire HTML to LLM, only relevant sections are extracted:
```javascript
// Question: "What links are in the navigation?"
contextNeeded: ['navigation']

// Sends only:
{
  metadata: { ... },
  sections: {
    navigation: [
      { id: 'nav', links: [...] }
    ]
  }
}
```

### 4. InspectMode (Element Analysis)

**Responsibility**: Detailed element inspection and reporting

**Inspection Categories**:
1. **Element Identity**: tag, ID, classes, role, selector
2. **Visual Properties**: styles, CSS classes
3. **Content & Purpose**: text, children, inferred purpose
4. **Relationships**: parent, siblings, children
5. **Accessibility**: ARIA, alt text, labels, tab order
6. **Interactive Properties**: links, handlers, form associations
7. **Data Attributes**: data-* attributes and purposes
8. **All Attributes**: Complete attribute list

**Purpose Detection Logic**:
```javascript
determinePurpose(element) {
  if (isLink) return 'Navigation link';
  if (isButton && isSubmit) return 'Form submission';
  if (tag === 'nav') return 'Navigation container';
  if (tag.match(/^h[1-6]$/)) return `Heading level ${level}`;
  // ... semantic analysis
  return null;
}
```

**Report Format**:
```markdown
# 🔍 ELEMENT INSPECTION REPORT

## 1. Element Identity
- Tag: `<button>`
- ID: `submit-btn`
- Classes: `btn btn-primary`
- Selector: `#submit-btn`

## 2. Visual Properties
...

## 3. Content & Purpose
...

[etc.]
```

### 5. Prompt System (LLM Interaction)

**Responsibility**: Provide specialized prompts for different modes

**Prompt Architecture**:
```
System Prompt (constant)
    │
    ├──→ Agent Identity & Capabilities
    ├──→ Core Principles
    ├──→ Response Format Guidelines
    └──→ Context Understanding

Mode-Specific Prompt (variable)
    │
    ├──→ Chat Mode
    │       ├──→ Question Answering Guidelines
    │       ├──→ Planning Instructions
    │       └──→ Chain-of-Thought Reasoning
    │
    └──→ Inspect Mode
            ├──→ Element Analysis Template
            ├──→ Report Structure
            └──→ Insight Generation
```

**Dynamic Prompt Construction**:
```javascript
buildSystemPrompt(mode) {
  const prompts = [AGENT_SYSTEM_PROMPT];

  if (mode === 'inspect') {
    prompts.push(INSPECT_MODE_PROMPT);
  } else {
    prompts.push(QUESTION_ANSWERING_PROMPT);
    prompts.push(PLANNING_PROMPT);
    prompts.push(REASONING_CHAIN_PROMPT);
  }

  return prompts.join('\n\n---\n\n');
}
```

## Data Flow Examples

### Example 1: Simple Factual Question

```
User: "What is the page title?"
    │
    ▼
BrowserAgent.chat()
    │
    ├──→ ReasoningEngine.analyzeQuestion()
    │       Result: {
    │         complexity: 'low',
    │         type: 'factual',
    │         requiresPlanning: false,
    │         contextNeeded: ['overview']
    │       }
    │
    ├──→ prepareContext()
    │       Sends: { metadata: { title: "..." } }
    │
    └──→ LLM
            Prompt: System + Question + Metadata
            Response: "The page title is '...'"
```

### Example 2: Complex Analytical Question

```
User: "Why is the navigation structured this way?"
    │
    ▼
BrowserAgent.chat()
    │
    ├──→ ReasoningEngine.analyzeQuestion()
    │       Result: {
    │         complexity: 'high',
    │         type: 'analytical',
    │         requiresPlanning: true,
    │         contextNeeded: ['navigation', 'structure']
    │       }
    │
    ├──→ ReasoningEngine.createPlan()
    │       Creates: 5-step execution plan
    │
    ├──→ prepareContext()
    │       Sends: {
    │         metadata: {...},
    │         sections: {
    │           navigation: [...],
    │           structure: [...]
    │         }
    │       }
    │
    └──→ LLM
            Prompt: System + Plan + Context + Reasoning Instructions
            Process: Follows plan step-by-step
            Response: Detailed analysis with reasoning
```

### Example 3: Element Inspection

```
User: inspect('#submit-button')
    │
    ▼
BrowserAgent.inspect()
    │
    ├──→ HTMLParser.findElement('#submit-button')
    │       Returns: Complete element details object
    │
    ├──→ InspectMode.formatElementReport()
    │       Creates: Markdown formatted report
    │
    └──→ LLM (for insights)
            Prompt: Inspect Mode + Element Data
            Response: Additional insights and suggestions
```

## Performance Optimizations

### 1. Context Pruning
Only relevant HTML sections sent to LLM based on question analysis.

**Savings**: ~70% reduction in token usage for focused questions

### 2. Analysis Caching
`htmlAnalysis` is computed once and reused for all questions.

**Savings**: Eliminates repeated parsing overhead

### 3. Selector Generation
Optimized to find shortest unique selector.

**Priority**: ID > Class combo > Path-based

### 4. Lazy Evaluation
Deep analysis only performed when needed by question type.

## Extensibility Points

### Adding New Question Types

```javascript
// In ReasoningEngine.determineQuestionType()
const types = {
  // ... existing types
  custom: [/pattern1/i, /pattern2/i],
};

// In ReasoningEngine.createAnalysisStep()
const steps = {
  // ... existing steps
  custom: {
    description: 'Custom analysis',
    details: { method: 'Custom method' }
  }
};
```

### Adding New Modes

```javascript
// 1. Create mode file: src/modes/customMode.js
export class CustomMode {
  analyze(data) { /* ... */ }
}

// 2. Add prompt: src/prompts/system.js
export const CUSTOM_MODE_PROMPT = `...`;

// 3. Integrate in BrowserAgent
async customMode(params) {
  const systemPrompt = buildSystemPrompt('custom');
  // ... implementation
}
```

### Adding New Analysis Features

```javascript
// In HTMLParser
getCustomAnalysis() {
  // Extract custom information
  return { /* ... */ };
}

// In getPageAnalysis()
return {
  // ... existing
  custom: this.getCustomAnalysis(),
};
```

## Error Handling Strategy

```
User Request
    │
    ├──→ Validation
    │       ├──→ Is HTML loaded?
    │       ├──→ Is selector valid?
    │       └──→ Is question non-empty?
    │
    ├──→ Execution
    │       ├──→ Try operation
    │       └──→ Catch errors
    │
    └──→ Response
            ├──→ Success: Return result
            └──→ Error: Return { success: false, error: message }
```

## Future Enhancements

### 1. Multi-Page Analysis
- Track navigation between pages
- Compare page structures
- Analyze user flows

### 2. Visual Analysis
- Screenshot integration
- Visual element matching
- Layout analysis

### 3. Interactive Learning
- Learn from user corrections
- Improve selector strategies
- Adapt planning based on success

### 4. Real-Time Monitoring
- Watch DOM changes
- Detect new elements
- Alert on modifications

### 5. Browser Extension Integration
- Live page interaction
- Direct element selection
- Visual highlighting

## Testing Strategy

### Unit Tests
- HTMLParser: Element finding, selector generation
- ReasoningEngine: Question classification, planning
- InspectMode: Report formatting, purpose detection

### Integration Tests
- Full chat flow
- Inspect mode flow
- Multi-turn conversations

### End-to-End Tests
- Real HTML pages
- Complex questions
- Edge cases

## Security Considerations

1. **Input Sanitization**: HTML is parsed, not executed
2. **API Key Protection**: Environment variable only
3. **Rate Limiting**: Consider implementing for production
4. **Data Privacy**: No HTML sent to external services except LLM

## Conclusion

The Browser Agent architecture prioritizes:
- **Modularity**: Clear separation of concerns
- **Intelligence**: Planning before execution
- **Efficiency**: Context optimization
- **Extensibility**: Easy to enhance and customize
- **Transparency**: Visible reasoning process

Each component has a well-defined role, making the system maintainable and adaptable to new requirements.
