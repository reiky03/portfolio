const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../public/appVideo/performance-utils.js'), 'utf8');
const context = { window: {} };
vm.runInNewContext(source, context);
const { findVisiblePage } = context.window.AppVideoPerformance;

test('finds the visible page without scanning every page', () => {
  const bottoms = Array.from({ length: 1481 }, (_, index) => (index + 1) * 500);
  let reads = 0;
  const index = findVisiblePage(bottoms.length, mid => {
    reads++;
    return bottoms[mid];
  }, 725250);
  assert.equal(index, 1450);
  assert.ok(reads <= 11, `used ${reads} reads`);
});

test('clamps the visible page and handles an empty chapter', () => {
  assert.equal(findVisiblePage(0, () => 0, 100), 0);
  assert.equal(findVisiblePage(3, index => (index + 1) * 100, -10), 0);
  assert.equal(findVisiblePage(3, index => (index + 1) * 100, 1000), 2);
});
