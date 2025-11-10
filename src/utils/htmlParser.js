import * as cheerio from 'cheerio';

/**
 * Parse and analyze HTML content
 */
export class HTMLParser {
  constructor(html) {
    this.$ = cheerio.load(html);
    this.rawHTML = html;
  }

  /**
   * Get a structured representation of the entire page
   */
  getPageAnalysis() {
    const $ = this.$;

    return {
      metadata: this.getMetadata(),
      structure: this.getStructure(),
      content: this.getContent(),
      interactive: this.getInteractiveElements(),
      accessibility: this.getAccessibilityInfo(),
      statistics: this.getStatistics(),
    };
  }

  /**
   * Extract page metadata
   */
  getMetadata() {
    const $ = this.$;

    return {
      title: $('title').text().trim(),
      description: $('meta[name="description"]').attr('content') || '',
      keywords: $('meta[name="keywords"]').attr('content') || '',
      ogTitle: $('meta[property="og:title"]').attr('content') || '',
      ogDescription: $('meta[property="og:description"]').attr('content') || '',
      viewport: $('meta[name="viewport"]').attr('content') || '',
      charset: $('meta[charset]').attr('charset') || $('meta[http-equiv="Content-Type"]').attr('content') || '',
    };
  }

  /**
   * Get structural overview of the page
   */
  getStructure() {
    const $ = this.$;

    return {
      headings: this.getHeadings(),
      sections: this.getSections(),
      navigation: this.getNavigation(),
      footer: this.getFooter(),
    };
  }

  /**
   * Extract all headings with hierarchy
   */
  getHeadings() {
    const $ = this.$;
    const headings = [];

    $('h1, h2, h3, h4, h5, h6').each((i, elem) => {
      const $elem = $(elem);
      headings.push({
        level: parseInt(elem.tagName[1]),
        text: $elem.text().trim(),
        id: $elem.attr('id') || null,
        selector: this.generateSelector(elem),
      });
    });

    return headings;
  }

  /**
   * Identify major sections
   */
  getSections() {
    const $ = this.$;
    const sections = [];

    $('section, article, main, aside').each((i, elem) => {
      const $elem = $(elem);
      sections.push({
        tag: elem.tagName,
        id: $elem.attr('id') || null,
        classes: $elem.attr('class') || null,
        role: $elem.attr('role') || null,
        headingText: $elem.find('h1, h2, h3').first().text().trim() || null,
        selector: this.generateSelector(elem),
      });
    });

    return sections;
  }

  /**
   * Extract navigation elements
   */
  getNavigation() {
    const $ = this.$;
    const navElements = [];

    $('nav, [role="navigation"]').each((i, elem) => {
      const $elem = $(elem);
      const links = [];

      $elem.find('a').each((j, link) => {
        const $link = $(link);
        links.push({
          text: $link.text().trim(),
          href: $link.attr('href') || null,
        });
      });

      navElements.push({
        id: $elem.attr('id') || null,
        classes: $elem.attr('class') || null,
        links,
        selector: this.generateSelector(elem),
      });
    });

    return navElements;
  }

  /**
   * Extract footer information
   */
  getFooter() {
    const $ = this.$;
    const $footer = $('footer, [role="contentinfo"]').first();

    if (!$footer.length) return null;

    return {
      text: $footer.text().trim().substring(0, 500), // First 500 chars
      links: $footer.find('a').map((i, elem) => ({
        text: $(elem).text().trim(),
        href: $(elem).attr('href') || null,
      })).get(),
      selector: this.generateSelector($footer[0]),
    };
  }

  /**
   * Extract main content
   */
  getContent() {
    const $ = this.$;
    const $main = $('main, [role="main"], article').first();

    if (!$main.length) {
      // Fallback to body
      return {
        text: $('body').text().trim().substring(0, 5000), // First 5000 chars
        selector: 'body',
      };
    }

    return {
      text: $main.text().trim().substring(0, 5000),
      selector: this.generateSelector($main[0]),
      paragraphs: $main.find('p').length,
      images: $main.find('img').length,
      lists: $main.find('ul, ol').length,
    };
  }

  /**
   * Get interactive elements
   */
  getInteractiveElements() {
    const $ = this.$;

    return {
      links: $('a[href]').length,
      buttons: $('button, [role="button"], input[type="button"], input[type="submit"]').length,
      forms: $('form').length,
      inputs: $('input, textarea, select').length,
    };
  }

  /**
   * Extract accessibility information
   */
  getAccessibilityInfo() {
    const $ = this.$;

    return {
      landmarks: $('[role]').map((i, elem) => ({
        role: $(elem).attr('role'),
        selector: this.generateSelector(elem),
      })).get(),
      imagesWithoutAlt: $('img:not([alt])').length,
      imagesTotal: $('img').length,
      ariaLabels: $('[aria-label]').length,
      ariaDescriptions: $('[aria-describedby]').length,
    };
  }

  /**
   * Get page statistics
   */
  getStatistics() {
    const $ = this.$;

    return {
      totalElements: $('*').length,
      textLength: $('body').text().trim().length,
      scriptsCount: $('script').length,
      stylesheetsCount: $('link[rel="stylesheet"]').length,
      depth: this.getMaxDepth(),
    };
  }

  /**
   * Calculate max DOM depth
   */
  getMaxDepth() {
    let maxDepth = 0;

    const traverse = (elem, depth) => {
      maxDepth = Math.max(maxDepth, depth);
      this.$(elem).children().each((i, child) => {
        traverse(child, depth + 1);
      });
    };

    traverse('body', 0);
    return maxDepth;
  }

  /**
   * Find element by selector
   */
  findElement(selector) {
    const $ = this.$;
    const $elem = $(selector).first();

    if (!$elem.length) {
      return null;
    }

    return this.getElementDetails($elem[0]);
  }

  /**
   * Get detailed information about a specific element
   */
  getElementDetails(elem) {
    const $ = this.$;
    const $elem = $(elem);

    // Get parent
    const $parent = $elem.parent();
    const parent = $parent.length ? {
      tag: $parent[0].tagName,
      id: $parent.attr('id') || null,
      classes: $parent.attr('class') || null,
      selector: this.generateSelector($parent[0]),
    } : null;

    // Get children summary
    const children = $elem.children().map((i, child) => ({
      tag: child.tagName,
      id: $(child).attr('id') || null,
      text: $(child).text().trim().substring(0, 50),
    })).get();

    // Get siblings
    const siblings = $elem.siblings().length;

    // Get all attributes
    const attributes = {};
    if (elem.attribs) {
      Object.keys(elem.attribs).forEach(key => {
        attributes[key] = elem.attribs[key];
      });
    }

    // Get text content
    const textContent = $elem.clone().children().remove().end().text().trim();
    const fullText = $elem.text().trim();

    // Check for interactive properties
    const interactive = {
      hasOnClick: !!attributes.onclick,
      hasHref: !!attributes.href,
      isButton: elem.tagName === 'button' || attributes.type === 'button' || attributes.role === 'button',
      isLink: elem.tagName === 'a',
      isInput: elem.tagName === 'input' || elem.tagName === 'textarea' || elem.tagName === 'select',
    };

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

    return {
      identity: {
        tag: elem.tagName,
        id: attributes.id || null,
        classes: attributes.class || null,
        role: attributes.role || null,
        selector: this.generateSelector(elem),
      },
      content: {
        ownText: textContent,
        fullText: fullText.substring(0, 500),
        childrenCount: children.length,
      },
      attributes: attributes,
      dataAttributes: dataAttributes,
      ariaAttributes: ariaAttributes,
      visual: {
        style: attributes.style || null,
        classList: attributes.class ? attributes.class.split(' ') : [],
      },
      relationships: {
        parent: parent,
        siblings: siblings,
        children: children,
      },
      interactive: interactive,
      accessibility: {
        alt: attributes.alt || null,
        label: attributes['aria-label'] || null,
        describedBy: attributes['aria-describedby'] || null,
        tabIndex: attributes.tabindex || null,
      },
    };
  }

  /**
   * Generate a unique selector for an element
   */
  generateSelector(elem) {
    const $ = this.$;
    const $elem = $(elem);

    // Try ID first
    const id = $elem.attr('id');
    if (id) {
      return `#${id}`;
    }

    // Try unique class combination
    const classes = $elem.attr('class');
    if (classes) {
      const selector = `.${classes.split(' ').join('.')}`;
      if ($(selector).length === 1) {
        return selector;
      }
    }

    // Generate path-based selector
    const path = [];
    let current = elem;

    while (current && current.tagName !== 'html') {
      const tag = current.tagName;
      const $current = $(current);
      const siblings = $current.siblings(tag);

      if (siblings.length > 0) {
        const index = $current.prevAll(tag).length + 1;
        path.unshift(`${tag}:nth-of-type(${index})`);
      } else {
        path.unshift(tag);
      }

      current = current.parent;
      if (current.length) {
        current = current[0];
      } else {
        break;
      }
    }

    return path.join(' > ');
  }

  /**
   * Search for elements by text content
   */
  searchByText(searchText) {
    const $ = this.$;
    const results = [];
    const searchLower = searchText.toLowerCase();

    $('*').each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.clone().children().remove().end().text().trim();

      if (text.toLowerCase().includes(searchLower)) {
        results.push({
          selector: this.generateSelector(elem),
          tag: elem.tagName,
          text: text.substring(0, 100),
          id: $elem.attr('id') || null,
          classes: $elem.attr('class') || null,
        });
      }
    });

    return results;
  }

  /**
   * Get a simplified text representation of the page
   */
  getSimplifiedContent() {
    const $ = this.$;
    const lines = [];

    // Title
    const title = $('title').text().trim();
    if (title) {
      lines.push(`PAGE: ${title}`);
      lines.push('='.repeat(50));
    }

    // Headings and content
    $('h1, h2, h3, h4, h5, h6, p, li, a, button').each((i, elem) => {
      const $elem = $(elem);
      const text = $elem.clone().children().remove().end().text().trim();

      if (text && text.length > 0) {
        const tag = elem.tagName;
        const prefix = tag.startsWith('h') ? '\n' + '#'.repeat(parseInt(tag[1])) + ' ' : '';
        lines.push(prefix + text);
      }
    });

    return lines.join('\n');
  }
}
