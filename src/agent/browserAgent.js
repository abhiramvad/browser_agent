import OpenAI from 'openai';
import { buildSystemPrompt } from '../prompts/system.js';
import { HTMLParser } from '../utils/htmlParser.js';
import { InspectMode } from '../modes/inspectMode.js';
import { ReasoningEngine } from './reasoningEngine.js';

/**
 * Main Browser Agent
 * Orchestrates the interaction between user, HTML parsing, and AI reasoning
 */
export class BrowserAgent {
  constructor(config = {}) {
    this.config = {
      apiKey: config.apiKey || process.env.OPENAI_API_KEY,
      model: config.model || 'gpt-4-turbo-preview',
      provider: config.provider || 'openai', // 'openai' or 'anthropic'
      enablePlanning: config.enablePlanning !== false,
      maxTokens: config.maxTokens || 4000,
      temperature: config.temperature || 0.7,
    };

    // Initialize OpenAI client
    if (this.config.provider === 'openai') {
      this.client = new OpenAI({ apiKey: this.config.apiKey });
    }
    // For Anthropic, would initialize differently

    this.htmlParser = null;
    this.inspectMode = null;
    this.reasoningEngine = new ReasoningEngine();
    this.conversationHistory = [];
    this.currentHTML = null;
    this.htmlAnalysis = null;
  }

  /**
   * Load HTML content for analysis
   */
  async loadHTML(html) {
    this.currentHTML = html;
    this.htmlParser = new HTMLParser(html);
    this.inspectMode = new InspectMode(this.htmlParser);

    // Perform initial analysis
    this.htmlAnalysis = this.htmlParser.getPageAnalysis();

    return {
      success: true,
      analysis: this.htmlAnalysis,
      message: `HTML loaded successfully. Page: "${this.htmlAnalysis.metadata.title}"`,
    };
  }

  /**
   * Chat with the agent about the loaded HTML
   */
  async chat(userMessage) {
    if (!this.htmlParser) {
      throw new Error('No HTML loaded. Please load HTML first using loadHTML()');
    }

    // Analyze the question
    const questionAnalysis = this.reasoningEngine.analyzeQuestion(
      userMessage,
      this.htmlAnalysis
    );

    // Create a plan if needed
    let plan = null;
    if (this.config.enablePlanning && questionAnalysis.requiresPlanning) {
      plan = this.reasoningEngine.createPlan(
        userMessage,
        questionAnalysis,
        this.htmlAnalysis
      );
    }

    // Prepare context
    const context = this.reasoningEngine.prepareContext(
      questionAnalysis.contextNeeded,
      this.htmlAnalysis
    );

    // Build the prompt
    const systemPrompt = buildSystemPrompt('chat');
    const userPrompt = this.buildUserPrompt(userMessage, questionAnalysis, plan, context);

    // Add to conversation history
    this.conversationHistory.push({
      role: 'user',
      content: userPrompt,
    });

    // Get AI response
    const response = await this.getAIResponse(systemPrompt, this.conversationHistory);

    // Add AI response to history
    this.conversationHistory.push({
      role: 'assistant',
      content: response,
    });

    return {
      answer: response,
      metadata: {
        questionType: questionAnalysis.type,
        complexity: questionAnalysis.complexity,
        usedPlanning: !!plan,
        contextUsed: questionAnalysis.contextNeeded,
      },
    };
  }

  /**
   * Inspect a specific element
   */
  async inspect(selector) {
    if (!this.inspectMode) {
      throw new Error('No HTML loaded. Please load HTML first using loadHTML()');
    }

    const inspectionResult = this.inspectMode.inspectElement(selector);

    if (!inspectionResult.success) {
      return inspectionResult;
    }

    // Get AI to provide additional insights
    const systemPrompt = buildSystemPrompt('inspect');
    const userPrompt = this.buildInspectPrompt(selector, inspectionResult.data);

    const aiInsights = await this.getAIResponse(systemPrompt, [
      { role: 'user', content: userPrompt },
    ]);

    return {
      success: true,
      selector: selector,
      elementData: inspectionResult.data,
      formattedReport: inspectionResult.formattedReport,
      aiInsights: aiInsights,
    };
  }

  /**
   * Build user prompt for chat mode
   */
  buildUserPrompt(question, analysis, plan, context) {
    const parts = [];

    parts.push('# User Question');
    parts.push(question);
    parts.push('');

    if (plan) {
      parts.push('# Execution Plan');
      parts.push('You should follow this plan to answer the question:');
      parts.push('');
      parts.push(this.reasoningEngine.formatPlanForPrompt(plan));
      parts.push('');
    }

    parts.push('# HTML Page Context');
    parts.push('');
    parts.push('## Page Metadata');
    parts.push('```json');
    parts.push(JSON.stringify(context.metadata, null, 2));
    parts.push('```');
    parts.push('');

    if (context.sections && Object.keys(context.sections).length > 0) {
      parts.push('## Relevant Page Sections');
      parts.push('```json');
      parts.push(JSON.stringify(context.sections, null, 2));
      parts.push('```');
      parts.push('');
    }

    parts.push('# Instructions');
    parts.push('');
    if (plan) {
      parts.push('1. Follow the execution plan step by step');
      parts.push('2. Use the provided context to gather information');
      parts.push('3. Show your reasoning process');
      parts.push('4. Provide a clear, concise answer');
    } else {
      parts.push('1. Analyze the user\'s question');
      parts.push('2. Use the provided context to find the answer');
      parts.push('3. Provide a clear, concise answer with evidence from the HTML');
    }
    parts.push('');
    parts.push('Be specific and cite element selectors when referencing parts of the page.');

    return parts.join('\n');
  }

  /**
   * Build prompt for inspect mode
   */
  buildInspectPrompt(selector, elementData) {
    const parts = [];

    parts.push(`# Element Inspection Request`);
    parts.push(`User has selected element: \`${selector}\``);
    parts.push('');

    parts.push('# Element Data');
    parts.push('```json');
    parts.push(JSON.stringify(elementData, null, 2));
    parts.push('```');
    parts.push('');

    parts.push('# Instructions');
    parts.push('');
    parts.push('Analyze this element and provide:');
    parts.push('1. A clear explanation of what this element is and its purpose');
    parts.push('2. Its role in the page structure');
    parts.push('3. Any notable attributes or properties');
    parts.push('4. Accessibility considerations');
    parts.push('5. Any potential issues or improvements');
    parts.push('');
    parts.push('Be thorough but concise. Focus on actionable insights.');

    return parts.join('\n');
  }

  /**
   * Get AI response from the LLM
   */
  async getAIResponse(systemPrompt, messages) {
    if (this.config.provider === 'openai') {
      const completion = await this.client.chat.completions.create({
        model: this.config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        max_tokens: this.config.maxTokens,
        temperature: this.config.temperature,
      });

      return completion.choices[0].message.content;
    } else if (this.config.provider === 'anthropic') {
      // Would implement Anthropic API call here
      throw new Error('Anthropic provider not yet implemented');
    } else {
      throw new Error(`Unknown provider: ${this.config.provider}`);
    }
  }

  /**
   * Search for elements by text
   */
  searchByText(searchText) {
    if (!this.htmlParser) {
      throw new Error('No HTML loaded');
    }

    return this.htmlParser.searchByText(searchText);
  }

  /**
   * Get page summary
   */
  getPageSummary() {
    if (!this.htmlAnalysis) {
      throw new Error('No HTML loaded');
    }

    return {
      title: this.htmlAnalysis.metadata.title,
      headingCount: this.htmlAnalysis.structure.headings.length,
      sectionCount: this.htmlAnalysis.structure.sections.length,
      linkCount: this.htmlAnalysis.interactive.links,
      buttonCount: this.htmlAnalysis.interactive.buttons,
      formCount: this.htmlAnalysis.interactive.forms,
      statistics: this.htmlAnalysis.statistics,
    };
  }

  /**
   * Get simplified text content
   */
  getSimplifiedContent() {
    if (!this.htmlParser) {
      throw new Error('No HTML loaded');
    }

    return this.htmlParser.getSimplifiedContent();
  }

  /**
   * Reset conversation history
   */
  resetConversation() {
    this.conversationHistory = [];
  }

  /**
   * Export conversation history
   */
  exportConversation() {
    return {
      page: this.htmlAnalysis?.metadata?.title || 'Unknown',
      timestamp: new Date().toISOString(),
      messages: this.conversationHistory,
    };
  }
}
