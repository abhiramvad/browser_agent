import { BrowserAgent } from '../src/index.js';

/**
 * Inspect Mode Demo
 * Shows how to use the inspect mode to analyze specific elements
 */
async function main() {
  const agent = new BrowserAgent({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4-turbo-preview',
  });

  // Sample HTML with various element types
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <title>Inspect Mode Demo</title>
    </head>
    <body>
      <header>
        <nav aria-label="Main navigation">
          <button
            id="menu-toggle"
            class="btn btn-icon"
            aria-expanded="false"
            aria-controls="main-menu"
            data-action="toggle-menu"
          >
            Menu
          </button>
          <ul id="main-menu" role="menu">
            <li><a href="/" aria-current="page">Home</a></li>
            <li><a href="/about">About</a></li>
          </ul>
        </nav>
      </header>

      <main>
        <form id="contact-form" aria-labelledby="form-heading">
          <h2 id="form-heading">Contact Us</h2>

          <div class="form-group">
            <label for="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              required
              aria-required="true"
              aria-describedby="email-help"
              placeholder="your@email.com"
            />
            <span id="email-help" class="help-text">We'll never share your email</span>
          </div>

          <div class="form-group">
            <label for="message">Message</label>
            <textarea
              id="message"
              name="message"
              rows="5"
              required
              aria-required="true"
              maxlength="500"
            ></textarea>
          </div>

          <button
            type="submit"
            class="btn btn-primary"
            data-analytics="contact-submit"
          >
            Send Message
          </button>
        </form>

        <div class="image-gallery">
          <figure>
            <img
              src="/images/product1.jpg"
              alt="Product showcase featuring our latest design"
              class="gallery-image"
              loading="lazy"
              data-image-id="prod-001"
            />
            <figcaption>Our Latest Design</figcaption>
          </figure>
        </div>
      </main>

      <footer role="contentinfo">
        <p>&copy; 2024 Company Name</p>
      </footer>
    </body>
    </html>
  `;

  console.log('=== Inspect Mode Demo ===\n');

  await agent.loadHTML(html);

  // Example 1: Inspect a button with ARIA attributes
  console.log('Example 1: Inspecting Navigation Button\n');
  console.log('Selector: #menu-toggle\n');

  const result1 = await agent.inspect('#menu-toggle');
  if (result1.success) {
    console.log(result1.formattedReport);
    console.log('\n--- AI Analysis ---');
    console.log(result1.aiInsights);
  }
  console.log('\n' + '='.repeat(80) + '\n');

  // Example 2: Inspect a form input with accessibility features
  console.log('Example 2: Inspecting Email Input Field\n');
  console.log('Selector: #email\n');

  const result2 = await agent.inspect('#email');
  if (result2.success) {
    console.log(result2.formattedReport);
    console.log('\n--- AI Analysis ---');
    console.log(result2.aiInsights);
  }
  console.log('\n' + '='.repeat(80) + '\n');

  // Example 3: Inspect an image with alt text
  console.log('Example 3: Inspecting Image Element\n');
  console.log('Selector: .gallery-image\n');

  const result3 = await agent.inspect('.gallery-image');
  if (result3.success) {
    console.log(result3.formattedReport);
    console.log('\n--- AI Analysis ---');
    console.log(result3.aiInsights);
  }
  console.log('\n' + '='.repeat(80) + '\n');

  // Example 4: Inspect a form with data attributes
  console.log('Example 4: Inspecting Submit Button\n');
  console.log('Selector: button[type="submit"]\n');

  const result4 = await agent.inspect('button[type="submit"]');
  if (result4.success) {
    console.log(result4.formattedReport);
    console.log('\n--- AI Analysis ---');
    console.log(result4.aiInsights);
  }

  console.log('\n=== Demo Complete ===');
}

main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
