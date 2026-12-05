import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { NEW_MEASUREMENT_TRIGGER } from '../src/devices/bloodPressure.js';
import { Hub } from '../src/devices/index.js';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { measurement, setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const keysOf = (list) => (list ?? []).map((e) => e.key);
const declaration = (list, key) => manifest[list].find((e) => e.key === key);
const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();
const T1 = daysAgo(3);
const T2 = daysAgo(2);

test('refresh_measurements returns the number of new readings', async () => {
  const { gladys, hub, rows } = setup({ u1: [measurement('a', T1, 118, 76)] });
  assert.deepEqual(await SCENE_ACTIONS.refresh_measurements(gladys, { hub }), {
    new_measurements: 0,
  });
  rows.u1.push(measurement('b', T2, 121, 79));
  assert.deepEqual(await SCENE_ACTIONS.refresh_measurements(gladys, { hub }), {
    new_measurements: 1,
  });
});

test('get_last_measurement returns declared outputs only', async () => {
  const { gladys, hub } = setup({ u1: [measurement('a', T1, 132, 84, 64)] });
  const device = gladys.externalIds('blood-pressure', 'u1').device;
  const out = await SCENE_ACTIONS.get_last_measurement(gladys, { fields: { device }, hub });
  assert.deepEqual(out, {
    found: true,
    systolic: 132,
    diastolic: 84,
    pulse: 64,
    category: 'high_normal',
    measured_at: T1,
  });
  const declared = keysOf(declaration('scene_actions', 'get_last_measurement').outputs);
  for (const key of Object.keys(out)) assert.ok(declared.includes(key), key);
});

test('get_last_measurement says found: false for a profile without reading', async () => {
  const { gladys, hub } = setup();
  const device = gladys.externalIds('blood-pressure', 'u2').device;
  assert.deepEqual(await SCENE_ACTIONS.get_last_measurement(gladys, { fields: { device }, hub }), {
    found: false,
  });
});

test('scene actions fail on an unknown device or an unconfigured account', async () => {
  const { gladys, hub } = setup();
  await assert.rejects(
    SCENE_ACTIONS.get_last_measurement(gladys, { fields: { device: 'nope' }, hub }),
    /Unknown device/,
  );
  const bare = new Hub(createFakeGladys());
  await assert.rejects(SCENE_ACTIONS.refresh_measurements(gladys, { hub: bare }), /Fill in/);
});

test('the scene triggers are fired with data matching their declaration', async () => {
  assert.ok(SCENE_TRIGGER_KEYS.includes(NEW_MEASUREMENT_TRIGGER));
  const { gladys, hub, rows } = setup({ u1: [measurement('a', T1, 118, 76)] });
  await hub.syncAll();
  rows.u1.push(measurement('b', T2, 150, 95));
  await hub.syncAll();
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = declaration('scene_triggers', key);
    const declared = [...keysOf(trigger.fields), ...keysOf(trigger.variables)];
    for (const [k, v] of Object.entries(data)) {
      assert.ok(declared.includes(k), `${key}: data.${k} is not declared`);
      assert.ok(v === null || typeof v !== 'object');
    }
  }
});
