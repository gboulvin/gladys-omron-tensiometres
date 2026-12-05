import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OmronClient } from '../src/omron.js';
import { normalizeConfig } from '../src/config.js';
import { CREDENTIALS } from './helpers.js';

const json = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });

function fakeFetch(handlers) {
  const calls = [];
  const fetch = async (url, init) => {
    calls.push({ url, init });
    const path = new URL(url).pathname;
    return handlers[path](init, calls.length);
  };
  fetch.calls = calls;
  return fetch;
}

const config = normalizeConfig(CREDENTIALS);

test('the client logs in once and reuses the token', async () => {
  const fetch = fakeFetch({
    '/auth/login': () => json({ access_token: 'tok', expires_in: 3600 }),
    '/profiles': () => json([{ id: 1, name: 'Alice' }]),
  });
  const client = new OmronClient(config, fetch);
  assert.deepEqual(await client.getProfiles(), [{ id: '1', name: 'Alice' }]);
  await client.getProfiles();
  assert.equal(fetch.calls.filter((c) => c.url.endsWith('/auth/login')).length, 1);
  assert.equal(fetch.calls.at(-1).init.headers.Authorization, 'Bearer tok');
});

test('the client logs in again after a 401', async () => {
  let profileCalls = 0;
  const fetch = fakeFetch({
    '/auth/login': () => json({ access_token: 'tok', expires_in: 3600 }),
    '/profiles': () => json([], ++profileCalls === 1 ? 401 : 200),
  });
  const client = new OmronClient(config, fetch);
  assert.deepEqual(await client.getProfiles(), []);
  assert.equal(fetch.calls.filter((c) => c.url.endsWith('/auth/login')).length, 2);
});

test('a refused login fails without leaking the password', async () => {
  const fetch = fakeFetch({ '/auth/login': () => json({}, 403) });
  const client = new OmronClient(config, fetch);
  await assert.rejects(client.getProfiles(), (err) => {
    assert.match(err.message, /HTTP 403/);
    assert.ok(!err.message.includes(CREDENTIALS.password));
    return true;
  });
});

test('measurements are normalized, filtered and sorted oldest first', async () => {
  const fetch = fakeFetch({
    '/auth/login': () => json({ access_token: 'tok' }),
    '/profiles/u1/measurements': () =>
      json([
        { id: 'b', measured_at: '2026-01-02T08:00:00Z', systolic: 130, diastolic: 85, pulse: 60 },
        {
          id: 'a',
          measured_at: '2026-01-01T08:00:00Z',
          systolic: '120',
          diastolic: 80,
          pulse: 70,
          irregular_heartbeat: true,
        },
        { id: 'c', measured_at: '2026-01-03T08:00:00Z', systolic: null, diastolic: 'x' },
      ]),
  });
  const rows = await new OmronClient(config, fetch).getMeasurements('u1', new Date(0));
  assert.deepEqual(
    rows.map((r) => [r.id, r.systolic, r.irregular]),
    [
      ['a', 120, true],
      ['b', 130, false],
    ],
  );
  assert.match(fetch.calls.at(-1).url, /since=1970-01-01/);
});
