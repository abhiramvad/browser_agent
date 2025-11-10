import { INSPECT_MODE_PROMPT } from '../prompts/system.js';

/**
 * Inspect Mode Handler
 * Provides detailed analysis of selected HTML elements
 */
export class InspectMode {
  constructor(htmlParser) {
    this.parser = htmlParser;
  }

  /**
   * Inspect an element by selector
   */
  inspectElement(selector) {
    const elementDetails = this.parser.findElement(selector);

    if (!elementDetails) {
      return {
        success: false,
        error: `Element not found with selector: ${selector}`,
      };
    }

    return {
      success: true,
      data: elementDetails,
      formattedReport: this.formatElementReport(elementDetails),
    };
  }

  /**
   * Format element details into a human-readable report
   */
  formatElementReport(details) {
    const lines = [];

    lines.push('# 🔍 ELEMENT INSPECTION REPORT');
    lines.push('');

    // 1. Element Identity
    lines.push('## 1. Element Identity');
    lines.push(`- **Tag:** \`<${details.identity.tag}>\``);
    if (details.identity.id) {
      lines.push(`- **ID:** \`${details.identity.id}\``);
    }
    if (details.identity.classes) {
      lines.push(`- **Classes:** \`${details.identity.classes}\``);
    }
    if (details.identity.role) {
      lines.push(`- **Semantic Role:** \`${details.identity.role}\``);
    }
    lines.push(`- **Selector:** \`${details.identity.selector}\``);
    lines.push('');

    // 2. Visual Properties
    lines.push('## 2. Visual Properties');
    if (details.visual.style) {
      lines.push(`- **Inline Style:** \`${details.visual.style}\``);
    }
    if (details.visual.classList.length > 0) {
      lines.push(`- **CSS Classes:** ${details.visual.classList.map(c => `\`${c}\``).join(', ')}`);
    } else {
      lines.push('- No CSS classes or inline styles');
    }
    lines.push('');

    // 3. Content & Purpose
    lines.push('## 3. Content & Purpose');
    if (details.content.ownText) {
      lines.push(`- **Direct Text:** "${details.content.ownText.substring(0, 200)}${details.content.ownText.length > 200 ? '...' : ''}"`);
    }
    if (details.content.fullText && details.content.fullText !== details.content.ownText) {
      lines.push(`- **Full Text (including children):** "${details.content.fullText.substring(0, 200)}${details.content.fullText.length > 200 ? '...' : ''}"`);
    }
    lines.push(`- **Children Count:** ${details.content.childrenCount}`);

    // Determine purpose
    const purpose = this.determinePurpose(details);
    if (purpose) {
      lines.push(`- **Likely Purpose:** ${purpose}`);
    }
    lines.push('');

    // 4. Relationships
    lines.push('## 4. Relationships');
    if (details.relationships.parent) {
      lines.push(`- **Parent:** \`<${details.relationships.parent.tag}>\` (${details.relationships.parent.selector})`);
    }
    lines.push(`- **Siblings:** ${details.relationships.siblings}`);

    if (details.relationships.children.length > 0) {
      lines.push(`- **Children (${details.relationships.children.length}):**`);
      const childrenSummary = details.relationships.children.slice(0, 5).map(child =>
        `  - \`<${child.tag}>\` ${child.text ? `- "${child.text}"` : ''}`
      );
      lines.push(childrenSummary.join('\n'));
      if (details.relationships.children.length > 5) {
        lines.push(`  - ... and ${details.relationships.children.length - 5} more`);
      }
    }
    lines.push('');

    // 5. Accessibility
    lines.push('## 5. Accessibility');
    const accessibilityFeatures = [];

    if (details.accessibility.alt) {
      accessibilityFeatures.push(`- **Alt Text:** "${details.accessibility.alt}"`);
    }
    if (details.accessibility.label) {
      accessibilityFeatures.push(`- **ARIA Label:** "${details.accessibility.label}"`);
    }
    if (details.accessibility.describedBy) {
      accessibilityFeatures.push(`- **Described By:** ${details.accessibility.describedBy}`);
    }
    if (details.accessibility.tabIndex) {
      accessibilityFeatures.push(`- **Tab Index:** ${details.accessibility.tabIndex}`);
    }

    if (Object.keys(details.ariaAttributes).length > 0) {
      accessibilityFeatures.push('- **ARIA Attributes:**');
      Object.entries(details.ariaAttributes).forEach(([key, value]) => {
        accessibilityFeatures.push(`  - ${key}: "${value}"`);
      });
    }

    if (accessibilityFeatures.length > 0) {
      lines.push(accessibilityFeatures.join('\n'));
    } else {
      lines.push('- No specific accessibility features detected');
    }
    lines.push('');

    // 6. Interactive Properties
    lines.push('## 6. Interactive Properties');
    const interactiveFeatures = [];

    if (details.interactive.isLink && details.attributes.href) {
      interactiveFeatures.push(`- **Link Target:** \`${details.attributes.href}\``);
    }
    if (details.interactive.isButton) {
      interactiveFeatures.push('- **Type:** Button element');
    }
    if (details.interactive.isInput) {
      interactiveFeatures.push(`- **Input Type:** ${details.attributes.type || 'text'}`);
      if (details.attributes.name) {
        interactiveFeatures.push(`- **Input Name:** ${details.attributes.name}`);
      }
      if (details.attributes.placeholder) {
        interactiveFeatures.push(`- **Placeholder:** "${details.attributes.placeholder}"`);
      }
    }
    if (details.interactive.hasOnClick) {
      interactiveFeatures.push('- **Has Click Handler:** Yes');
    }

    if (interactiveFeatures.length > 0) {
      lines.push(interactiveFeatures.join('\n'));
    } else {
      lines.push('- Not an interactive element');
    }
    lines.push('');

    // 7. Data Attributes
    if (Object.keys(details.dataAttributes).length > 0) {
      lines.push('## 7. Data Attributes');
      Object.entries(details.dataAttributes).forEach(([key, value]) => {
        lines.push(`- **${key}:** \`${value}\``);
      });
      lines.push('');
    }

    // 8. All Attributes (summary)
    lines.push('## 8. All Attributes');
    const attributesList = Object.entries(details.attributes)
      .filter(([key]) => !key.startsWith('data-') && !key.startsWith('aria-'))
      .map(([key, value]) => `- **${key}:** \`${value}\``);

    if (attributesList.length > 0) {
      lines.push(attributesList.join('\n'));
    } else {
      lines.push('- No additional attributes');
    }

    return lines.join('\n');
  }

  /**
   * Determine the likely purpose of an element
   */
  determinePurpose(details) {
    const { identity, interactive, attributes } = details;

    // Navigation
    if (interactive.isLink) {
      return 'Navigation link';
    }

    // Form elements
    if (interactive.isInput) {
      return `Form input (${attributes.type || 'text'})`;
    }

    if (interactive.isButton) {
      if (attributes.type === 'submit') {
        return 'Form submission button';
      }
      return 'Interactive button';
    }

    // Semantic elements
    if (identity.tag === 'nav') return 'Navigation container';
    if (identity.tag === 'header') return 'Page/section header';
    if (identity.tag === 'footer') return 'Page/section footer';
    if (identity.tag === 'main') return 'Main content area';
    if (identity.tag === 'aside') return 'Sidebar/supplementary content';
    if (identity.tag === 'article') return 'Article content';
    if (identity.tag === 'section') return 'Content section';

    // Headings
    if (identity.tag.match(/^h[1-6]$/)) {
      return `Heading level ${identity.tag[1]}`;
    }

    // Media
    if (identity.tag === 'img') return 'Image';
    if (identity.tag === 'video') return 'Video player';
    if (identity.tag === 'audio') return 'Audio player';

    // Lists
    if (identity.tag === 'ul') return 'Unordered list';
    if (identity.tag === 'ol') return 'Ordered list';
    if (identity.tag === 'li') return 'List item';

    // Tables
    if (identity.tag === 'table') return 'Data table';

    // Text content
    if (identity.tag === 'p') return 'Paragraph';
    if (identity.tag === 'span') return 'Inline text container';
    if (identity.tag === 'div') return 'Block container';

    return null;
  }

  /**
   * Get contextual information about an element
   * Useful for understanding the element in relation to the page
   */
  getElementContext(selector) {
    const details = this.parser.findElement(selector);

    if (!details) {
      return null;
    }

    // Find surrounding context
    const context = {
      element: details,
      nearbyHeadings: this.findNearbyHeadings(selector),
      sectionContext: this.findSectionContext(selector),
      position: this.estimatePosition(details),
    };

    return context;
  }

  /**
   * Find nearby headings to understand context
   */
  findNearbyHeadings(selector) {
    // This would require traversing up the DOM to find parent sections
    // and their headings - simplified version
    const headings = this.parser.getHeadings();
    return headings.slice(0, 3); // Return first few for context
  }

  /**
   * Find which section this element belongs to
   */
  findSectionContext(selector) {
    const sections = this.parser.getSections();
    // In a real implementation, would check if selector is within each section
    return sections.length > 0 ? sections[0] : null;
  }

  /**
   * Estimate the position of the element on the page
   */
  estimatePosition(details) {
    // This is a simplified estimation
    // In a real browser, would use coordinates
    return {
      hasParent: !!details.relationships.parent,
      nestingLevel: 'unknown', // Would need to calculate
      isInNav: details.identity.tag === 'nav' || details.relationships.parent?.tag === 'nav',
      isInMain: details.identity.tag === 'main' || details.relationships.parent?.tag === 'main',
      isInFooter: details.identity.tag === 'footer' || details.relationships.parent?.tag === 'footer',
    };
  }
}
