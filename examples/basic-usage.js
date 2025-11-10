import { BrowserAgent } from '../src/index.js';
import fs from 'fs';

/**
 * Basic usage example for Browser Agent
 */
async function main() {
  // Initialize the agent
  const agent = new BrowserAgent({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4-turbo-preview',
    enablePlanning: true,
  });

  // Example HTML (or load from a file)
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="description" content="A sample e-commerce product page">
      <title>Premium Wireless Headphones - TechStore</title>
    </head>
    <body>
      <header>
        <nav role="navigation">
          <div class="logo">TechStore</div>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/products">Products</a></li>
            <li><a href="/about">About</a></li>
            <li><a href="/cart" id="cart-link">Cart (0)</a></li>
          </ul>
        </nav>
      </header>

      <main>
        <article class="product-detail">
          <h1>Premium Wireless Headphones</h1>

          <section class="product-images">
            <img src="/images/headphones-main.jpg" alt="Premium wireless headphones in black" />
          </section>

          <section class="product-info">
            <h2>Product Details</h2>
            <p class="price" data-price="299.99">$299.99</p>
            <p class="description">
              Experience crystal-clear audio with our premium wireless headphones.
              Featuring active noise cancellation, 30-hour battery life, and
              premium materials for maximum comfort.
            </p>

            <h3>Features</h3>
            <ul class="features-list">
              <li>Active Noise Cancellation (ANC)</li>
              <li>30-hour battery life</li>
              <li>Bluetooth 5.0 connectivity</li>
              <li>Premium leather ear cushions</li>
              <li>Foldable design with carrying case</li>
            </ul>

            <form id="add-to-cart-form" action="/cart/add" method="POST">
              <input type="hidden" name="product-id" value="WH-1000" />

              <label for="quantity">Quantity:</label>
              <select id="quantity" name="quantity">
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
              </select>

              <label for="color">Color:</label>
              <select id="color" name="color">
                <option value="black">Black</option>
                <option value="silver">Silver</option>
                <option value="blue">Blue</option>
              </select>

              <button type="submit" class="btn-primary" id="add-to-cart">
                Add to Cart
              </button>
            </form>
          </section>

          <section class="reviews">
            <h2>Customer Reviews</h2>
            <div class="review" data-rating="5">
              <h4>Amazing sound quality!</h4>
              <p class="reviewer">By Sarah J. - Verified Purchase</p>
              <p>These headphones exceeded my expectations. The noise cancellation works perfectly.</p>
            </div>
            <div class="review" data-rating="4">
              <h4>Great but pricey</h4>
              <p class="reviewer">By Mike D. - Verified Purchase</p>
              <p>Excellent quality, though a bit expensive. Battery life is impressive.</p>
            </div>
          </section>
        </article>
      </main>

      <footer role="contentinfo">
        <div class="footer-content">
          <p>&copy; 2024 TechStore. All rights reserved.</p>
          <ul class="footer-links">
            <li><a href="/privacy">Privacy Policy</a></li>
            <li><a href="/terms">Terms of Service</a></li>
            <li><a href="/contact">Contact Us</a></li>
          </ul>
        </div>
      </footer>
    </body>
    </html>
  `;

  console.log('=== Browser Agent Demo ===\n');

  // 1. Load HTML
  console.log('1. Loading HTML...');
  const loadResult = await agent.loadHTML(html);
  console.log(`✓ ${loadResult.message}\n`);

  // 2. Get page summary
  console.log('2. Page Summary:');
  const summary = agent.getPageSummary();
  console.log(JSON.stringify(summary, null, 2));
  console.log();

  // 3. Chat - Simple question
  console.log('3. Simple Question: "What is the price of the product?"\n');
  const answer1 = await agent.chat('What is the price of the product?');
  console.log('Answer:', answer1.answer);
  console.log('Metadata:', answer1.metadata);
  console.log();

  // 4. Chat - Complex analytical question
  console.log('4. Complex Question: "What are the main features and how do customer reviews rate this product?"\n');
  const answer2 = await agent.chat('What are the main features and how do customer reviews rate this product?');
  console.log('Answer:', answer2.answer);
  console.log('Metadata:', answer2.metadata);
  console.log();

  // 5. Chat - Navigation question
  console.log('5. Navigation Question: "How can I add this product to my cart?"\n');
  const answer3 = await agent.chat('How can I add this product to my cart?');
  console.log('Answer:', answer3.answer);
  console.log('Metadata:', answer3.metadata);
  console.log();

  // 6. Inspect mode - Inspect the add to cart button
  console.log('6. Inspect Mode: Inspecting the "Add to Cart" button\n');
  const inspection = await agent.inspect('#add-to-cart');

  if (inspection.success) {
    console.log('Formatted Report:');
    console.log(inspection.formattedReport);
    console.log('\nAI Insights:');
    console.log(inspection.aiInsights);
  } else {
    console.log('Error:', inspection.error);
  }
  console.log();

  // 7. Search by text
  console.log('7. Text Search: Finding elements containing "battery"\n');
  const searchResults = agent.searchByText('battery');
  console.log('Found', searchResults.length, 'elements:');
  searchResults.forEach(result => {
    console.log(`- ${result.tag} (${result.selector}): "${result.text.substring(0, 80)}..."`);
  });
  console.log();

  // 8. Export conversation
  console.log('8. Exporting conversation history...');
  const conversation = agent.exportConversation();
  console.log(`✓ Exported ${conversation.messages.length} messages`);

  console.log('\n=== Demo Complete ===');
}

// Run the demo
main().catch(error => {
  console.error('Error:', error);
  process.exit(1);
});
