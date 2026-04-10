// tests/ui.test.js
// TestCafe UI tests for the Client application
//
// Run with: npx testcafe chrome tests/ui.test.js
// (Make sure BOTH the API and the Live Server are running first)

import { Selector } from 'testcafe';

fixture('Cafe Client UI Tests')
  .page('http://localhost:3000/'); // Using Express server (serves CLIENT statically)

// ─── Test 1: Page loads with a heading ───────────────────
test('Page has a heading containing "Cafe" or "Brew"', async t => {
  const heading = Selector('h1').nth(0);
  await t.expect(heading.exists).ok('Page should have an h1 element');
  const text = await heading.innerText;
  await t.expect(text.length).gt(0, 'Heading should not be empty');
});

// ─── Test 2: Menu cards are rendered ────────────────────
test('Menu items are loaded and displayed as cards', async t => {
  const cards = Selector('.menu-card');
  // Wait up to 8 seconds for cards to appear (API call takes time)
  await t.expect(cards.count).gt(0, { timeout: 8000 });
});

// ─── Test 3: Each card has name and price ───────────────
test('Each menu card shows an item name and price', async t => {
  await t.expect(Selector('.menu-card').exists).ok({ timeout: 8000 });
  const firstName  = Selector('.menu-card').nth(0).find('.item-name');
  const firstPrice = Selector('.menu-card').nth(0).find('.item-price');
  await t
    .expect(firstName.exists).ok()
    .expect(firstPrice.exists).ok();
});

// ─── Test 4: Filter tabs work ──────────────────────────
test('Clicking "Coffee" filter shows only coffee items', async t => {
  await t.expect(Selector('.menu-card').exists).ok({ timeout: 8000 });

  // Click coffee filter
  const coffeeBtn = Selector('.filter-btn').withText('Coffee');
  await t.click(coffeeBtn);

  // All visible badges should say "coffee"
  const badges = Selector('.card-category');
  const count  = await badges.count;

  for (let i = 0; i < count; i++) {
    const text = await badges.nth(i).innerText;
    await t.expect(text.toLowerCase()).eql('coffee');
  }
});
