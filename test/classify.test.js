import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classify, isHigh } from '../src/classify.js';

test('classify follows the ESC/ESH categories, the highest value wins', () => {
  assert.equal(classify(115, 75), 'optimal');
  assert.equal(classify(125, 78), 'normal');
  assert.equal(classify(135, 82), 'high_normal');
  assert.equal(classify(145, 85), 'grade1');
  assert.equal(classify(110, 95), 'grade1');
  assert.equal(classify(165, 70), 'grade2');
  assert.equal(classify(120, 115), 'grade3');
  assert.equal(classify(185, 70), 'grade3');
});

test('isHigh is true from 140/90 mmHg', () => {
  assert.equal(isHigh(139, 89), false);
  assert.equal(isHigh(140, 80), true);
  assert.equal(isHigh(120, 90), true);
});
