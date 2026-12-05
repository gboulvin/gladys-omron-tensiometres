import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, isConfigured, normalizeConfig } from '../src/config.js';
import { CREDENTIALS } from './helpers.js';

test('normalizeConfig applies the defaults and forces the types', () => {
  assert.equal(normalizeConfig().poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(normalizeConfig({ poll_frequency: '120' }).poll_frequency, 120);
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 900);
});

test('normalizeConfig trims the address and drops its trailing slash', () => {
  assert.equal(normalizeConfig(CREDENTIALS).api_url, 'https://omron.test');
});

test('isConfigured needs an https address, an email and a password', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig(CREDENTIALS)), true);
  assert.equal(isConfigured(normalizeConfig({ ...CREDENTIALS, api_url: 'http://x.test' })), false);
  assert.equal(isConfigured(normalizeConfig({ ...CREDENTIALS, password: '' })), false);
});
