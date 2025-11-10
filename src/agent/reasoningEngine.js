/**
 * Reasoning Engine
 * Implements chain-of-thought reasoning and planning for complex queries
 */
export class ReasoningEngine {
  constructor() {
    this.planningEnabled = true;
  }

  /**
   * Analyze a user question to determine complexity and required approach
   */
  analyzeQuestion(question, htmlAnalysis) {
    const analysis = {
      complexity: this.assessComplexity(question),
      type: this.determineQuestionType(question),
      requiresPlanning: false,
      searchStrategy: null,
      contextNeeded: [],
    };

    // Determine if planning is needed
    analysis.requiresPlanning = analysis.complexity === 'high' ||
                                analysis.type === 'analytical' ||
                                analysis.type === 'comparative';

    // Determine search strategy
    analysis.searchStrategy = this.determineSearchStrategy(question, analysis.type);

    // Identify what context is needed
    analysis.contextNeeded = this.identifyRequiredContext(question, htmlAnalysis);

    return analysis;
  }

  /**
   * Assess the complexity of a question
   */
  assessComplexity(question) {
    const lowComplexityPatterns = [
      /^what is/i,
      /^where is/i,
      /^find/i,
      /^show me/i,
    ];

    const highComplexityPatterns = [
      /why/i,
      /how does/i,
      /compare/i,
      /difference between/i,
      /analyze/i,
      /explain/i,
      /relationship/i,
    ];

    for (const pattern of highComplexityPatterns) {
      if (pattern.test(question)) {
        return 'high';
      }
    }

    for (const pattern of lowComplexityPatterns) {
      if (pattern.test(question)) {
        return 'low';
      }
    }

    // Check length and compound questions
    const hasMultipleClauses = question.split(/and|or/).length > 1;
    const isLong = question.split(' ').length > 15;

    if (hasMultipleClauses || isLong) {
      return 'medium';
    }

    return 'medium';
  }

  /**
   * Determine the type of question
   */
  determineQuestionType(question) {
    const types = {
      factual: [/what is/i, /where is/i, /when/i, /who/i],
      analytical: [/why/i, /how does/i, /explain/i, /analyze/i],
      comparative: [/compare/i, /difference/i, /versus/i, /vs/i, /better/i],
      navigational: [/find/i, /locate/i, /show me/i, /where can i/i],
      procedural: [/how to/i, /how do i/i, /how can i/i],
    };

    for (const [type, patterns] of Object.entries(types)) {
      for (const pattern of patterns) {
        if (pattern.test(question)) {
          return type;
        }
      }
    }

    return 'factual'; // default
  }

  /**
   * Determine the best search strategy
   */
  determineSearchStrategy(question, type) {
    const strategies = {
      factual: 'direct_lookup',
      analytical: 'comprehensive_analysis',
      comparative: 'multi_element_comparison',
      navigational: 'selector_search',
      procedural: 'step_by_step_analysis',
    };

    return strategies[type] || 'direct_lookup';
  }

  /**
   * Identify what context from the HTML is needed
   */
  identifyRequiredContext(question, htmlAnalysis) {
    const needed = [];
    const qLower = question.toLowerCase();

    // Check for specific element types
    if (qLower.includes('link') || qLower.includes('navigation')) {
      needed.push('navigation');
    }
    if (qLower.includes('heading') || qLower.includes('title')) {
      needed.push('headings');
    }
    if (qLower.includes('form') || qLower.includes('input') || qLower.includes('button')) {
      needed.push('interactive');
    }
    if (qLower.includes('image') || qLower.includes('img') || qLower.includes('picture')) {
      needed.push('media');
    }
    if (qLower.includes('footer') || qLower.includes('header')) {
      needed.push('structure');
    }

    // If no specific context identified, include general overview
    if (needed.length === 0) {
      needed.push('overview');
    }

    return needed;
  }

  /**
   * Create a step-by-step plan for answering a question
   */
  createPlan(question, questionAnalysis, htmlAnalysis) {
    const plan = {
      steps: [],
      strategy: questionAnalysis.searchStrategy,
      estimatedComplexity: questionAnalysis.complexity,
    };

    // Step 1: Understanding
    plan.steps.push({
      number: 1,
      action: 'understand',
      description: 'Parse and understand the user\'s question',
      details: {
        questionType: questionAnalysis.type,
        keyTerms: this.extractKeyTerms(question),
      },
    });

    // Step 2: Context gathering
    const contextSteps = this.createContextGatheringSteps(questionAnalysis.contextNeeded, htmlAnalysis);
    plan.steps.push(...contextSteps.map((step, idx) => ({
      number: 2 + idx,
      action: 'gather_context',
      description: step.description,
      details: step.details,
    })));

    // Step 3: Analysis
    const analysisStep = this.createAnalysisStep(questionAnalysis.type);
    plan.steps.push({
      number: plan.steps.length + 1,
      action: 'analyze',
      description: analysisStep.description,
      details: analysisStep.details,
    });

    // Step 4: Synthesis
    plan.steps.push({
      number: plan.steps.length + 1,
      action: 'synthesize',
      description: 'Combine findings into a coherent answer',
      details: {
        format: this.determineAnswerFormat(questionAnalysis.type),
      },
    });

    // Step 5: Validation
    plan.steps.push({
      number: plan.steps.length + 1,
      action: 'validate',
      description: 'Verify answer accuracy and completeness',
      details: {
        checkPoints: [
          'Answer directly addresses the question',
          'Evidence is from actual HTML content',
          'No assumptions made without disclosure',
        ],
      },
    });

    return plan;
  }

  /**
   * Extract key terms from the question
   */
  extractKeyTerms(question) {
    // Remove common question words
    const stopWords = ['what', 'where', 'when', 'why', 'how', 'is', 'are', 'the', 'a', 'an', 'in', 'on', 'at'];
    const words = question.toLowerCase().split(/\s+/);

    return words
      .filter(word => !stopWords.includes(word) && word.length > 2)
      .filter((word, idx, arr) => arr.indexOf(word) === idx); // unique
  }

  /**
   * Create context gathering steps
   */
  createContextGatheringSteps(contextNeeded, htmlAnalysis) {
    const steps = [];

    for (const context of contextNeeded) {
      switch (context) {
        case 'navigation':
          steps.push({
            description: 'Extract navigation structure and links',
            details: { elements: 'nav, [role="navigation"], header a' },
          });
          break;

        case 'headings':
          steps.push({
            description: 'Analyze page heading hierarchy',
            details: { elements: 'h1, h2, h3, h4, h5, h6' },
          });
          break;

        case 'interactive':
          steps.push({
            description: 'Identify interactive elements (forms, buttons, inputs)',
            details: { elements: 'form, button, input, select, textarea' },
          });
          break;

        case 'media':
          steps.push({
            description: 'Locate and analyze media elements',
            details: { elements: 'img, video, audio, picture' },
          });
          break;

        case 'structure':
          steps.push({
            description: 'Examine page structure and layout',
            details: { elements: 'header, main, footer, section, article, aside' },
          });
          break;

        case 'overview':
          steps.push({
            description: 'Review overall page structure and content',
            details: { scope: 'full page analysis' },
          });
          break;
      }
    }

    return steps;
  }

  /**
   * Create analysis step based on question type
   */
  createAnalysisStep(questionType) {
    const steps = {
      factual: {
        description: 'Locate specific information in the HTML',
        details: { method: 'Direct lookup and verification' },
      },
      analytical: {
        description: 'Analyze patterns and relationships in the HTML structure',
        details: { method: 'Deep structural and semantic analysis' },
      },
      comparative: {
        description: 'Compare multiple elements or sections',
        details: { method: 'Side-by-side comparison of attributes and content' },
      },
      navigational: {
        description: 'Trace navigation paths and element locations',
        details: { method: 'DOM traversal and selector generation' },
      },
      procedural: {
        description: 'Map out step-by-step interactions',
        details: { method: 'Sequential flow analysis' },
      },
    };

    return steps[questionType] || steps.factual;
  }

  /**
   * Determine the best format for the answer
   */
  determineAnswerFormat(questionType) {
    const formats = {
      factual: 'Direct answer with supporting evidence',
      analytical: 'Detailed explanation with examples',
      comparative: 'Comparison table or side-by-side analysis',
      navigational: 'List of selectors or paths',
      procedural: 'Step-by-step instructions',
    };

    return formats[questionType] || 'Direct answer';
  }

  /**
   * Format a plan for display to the LLM
   */
  formatPlanForPrompt(plan) {
    const lines = ['# Query Analysis and Execution Plan', ''];

    lines.push(`**Strategy:** ${plan.strategy}`);
    lines.push(`**Complexity:** ${plan.estimatedComplexity}`);
    lines.push('');

    lines.push('## Steps to Execute:');
    lines.push('');

    for (const step of plan.steps) {
      lines.push(`### Step ${step.number}: ${step.description}`);
      lines.push(`**Action:** ${step.action}`);

      if (step.details) {
        lines.push('**Details:**');
        for (const [key, value] of Object.entries(step.details)) {
          if (Array.isArray(value)) {
            lines.push(`- ${key}:`);
            value.forEach(item => lines.push(`  - ${item}`));
          } else if (typeof value === 'object') {
            lines.push(`- ${key}:`);
            for (const [k, v] of Object.entries(value)) {
              lines.push(`  - ${k}: ${v}`);
            }
          } else {
            lines.push(`- ${key}: ${value}`);
          }
        }
      }

      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Prepare context for the LLM based on what's needed
   */
  prepareContext(contextNeeded, htmlAnalysis) {
    const context = {
      metadata: htmlAnalysis.metadata,
      sections: {},
    };

    for (const needed of contextNeeded) {
      switch (needed) {
        case 'navigation':
          context.sections.navigation = htmlAnalysis.structure.navigation;
          break;
        case 'headings':
          context.sections.headings = htmlAnalysis.structure.headings;
          break;
        case 'interactive':
          context.sections.interactive = htmlAnalysis.interactive;
          break;
        case 'structure':
          context.sections.structure = {
            sections: htmlAnalysis.structure.sections,
            footer: htmlAnalysis.structure.footer,
          };
          break;
        case 'overview':
          context.sections.overview = {
            content: htmlAnalysis.content,
            statistics: htmlAnalysis.statistics,
          };
          break;
      }
    }

    return context;
  }

  /**
   * Generate reasoning prompt for the LLM
   */
  generateReasoningPrompt(question, plan, context) {
    const lines = [];

    lines.push('# Reasoning Task');
    lines.push('');
    lines.push(`**User Question:** ${question}`);
    lines.push('');

    lines.push(this.formatPlanForPrompt(plan));
    lines.push('');

    lines.push('# Available Context');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(context, null, 2));
    lines.push('```');
    lines.push('');

    lines.push('# Instructions');
    lines.push('');
    lines.push('Follow the plan above step-by-step. For each step:');
    lines.push('1. State what you are doing');
    lines.push('2. Execute the step using the provided context');
    lines.push('3. Record your findings');
    lines.push('');
    lines.push('After completing all steps, provide your final answer to the user\'s question.');
    lines.push('');
    lines.push('Be precise and cite specific elements using their selectors when possible.');

    return lines.join('\n');
  }
}
