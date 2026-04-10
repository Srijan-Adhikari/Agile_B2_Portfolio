// tests/menu.test.js
// TestCafe functional tests for the Cafe Management System

import { Selector } from 'testcafe';

// ─────────────────────────────────────────────
// TEST 1: API — GET /menu returns JSON with items
// ─────────────────────────────────────────────
fixture('Cafe API – Menu Endpoint')
  .page('http://localhost:3000/menu');

test('GET /menu returns a list of menu items', async t => {
  const body = await Selector('body').innerText;
  const data = JSON.parse(body);

  await t
    .expect(data.success).eql(true)
    .expect(Array.isArray(data.data)).ok('data should be an array')
    .expect(data.data.length).gt(0, 'should have at least one menu item');

  const firstItem = data.data[0];
  await t
    .expect(firstItem).ok()
    .expect(typeof firstItem.id).eql('number')
    .expect(typeof firstItem.name).eql('string')
    .expect(typeof firstItem.price).eql('number')
    .expect(['coffee', 'tea', 'dessert', 'food'].includes(firstItem.category)).ok('category should be one of: coffee, tea, dessert, food');
});


// ─────────────────────────────────────────────
// TEST 2: UI — Menu page renders items from API
// ─────────────────────────────────────────────
fixture('Cafe CLIENT – Menu UI')
  //  Updated to use Express instead of Live Server
  .page('http://localhost:3000/');

test('Menu page displays menu items loaded from the API', async t => {
  const menuCard = Selector('.menu-card');

  // Wait up to 8 seconds for API data to load into UI
  await t.expect(menuCard.count).gt(0, { timeout: 8000 });

  const firstName = menuCard.nth(0).find('.item-name');
  const firstPrice = menuCard.nth(0).find('.item-price');

  await t
    .expect(firstName.exists).ok('Each card should have an item name')
    .expect(firstPrice.exists).ok('Each card should have a price');

  const heading = Selector('h1');
  await t.expect(heading.innerText).contains('Menu');
});


// ─────────────────────────────────────────────
// TEST 3: API — POST /menu creates a new item 
// ─────────────────────────────────────────────
fixture('Cafe API – Create Menu Item')
  .page('http://localhost:3000/');

test('POST /menu creates and returns a new menu item', async t => {
  const response = await t.eval(() =>
    fetch('http://localhost:3000/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'TestCafe Special',
        category: 'coffee',
        price: 5.99,
        availability: 1,
      }),
    }).then(r => r.json())
  );

  await t
    .expect(response.success).eql(true)
    .expect(response.data.name).eql('TestCafe Special')
    .expect(response.data.price).eql(5.99)
    .expect(response.data.category).eql('coffee');
});


// ─────────────────────────────────────────────
// TEST 4: API — Validation rejects bad input
// ─────────────────────────────────────────────
fixture('Cafe API – Validation')
  .page('http://localhost:3000/');

test('POST /menu rejects item with missing name', async t => {
  const response = await t.eval(() =>
    fetch('http://localhost:3000/menu', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: 'coffee',
        price: 3.00 // ❌ missing name
      }),
    }).then(r => r.json())
  );

  await t
    .expect(response.success).eql(false)
    .expect(response.message).eql('Validation failed');
});