import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { Hub } from '../src/devices/index.js';
import { HIGH_PRESSURE_TRIGGER, NEW_MEASUREMENT_TRIGGER } from '../src/devices/bloodPressure.js';
import { measurement, setup } from './helpers.js';

const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();
const T1 = daysAgo(3);
const T2 = daysAgo(2);
const T3 = daysAgo(1);

test('one device per profile, published with every column Gladys needs', async () => {
  const { gladys, hub } = setup();
  const devices = await hub.discoveredDevices();
  assert.equal(devices.length, 2);
  await gladys.publishDiscoveredDevices(devices); // the fake refuses an invalid payload
  assert.equal(gladys.fake.discoveredDevices.length, 2);
  for (const device of devices) {
    assert.equal(device.poll_frequency, DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    for (const f of device.features) {
      assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
      assert.equal(f.read_only, true);
      assert.equal(typeof f.has_feedback, 'boolean');
    }
  }
});

test('external ids come from the profile id, not from its name', async () => {
  const { gladys, hub } = setup();
  const [alice] = await hub.discoveredDevices();
  assert.equal(alice.external_id, gladys.externalIds('blood-pressure', 'u1').device);
  assert.ok(!alice.external_id.includes('Alice'));
});

test('without credentials the hub has nothing to publish', async () => {
  const hub = new Hub(createFakeGladys());
  assert.equal(hub.configured, false);
  assert.deepEqual(await hub.discoveredDevices(), []);
  assert.equal(await hub.poll({ external_id: 'x' }), false);
  await assert.rejects(hub.syncAll(), /not configured/);
});

test('the first read is a baseline: states published, no scene event', async () => {
  const { gladys, hub } = setup({ u1: [measurement('a', T1, 150, 95)] });
  await hub.syncAll();
  assert.equal(gladys.fake.states.length > 0, true);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a new measurement publishes the states and fires new_measurement', async () => {
  const { gladys, hub, rows } = setup({ u1: [measurement('a', T1, 118, 76)] });
  await hub.syncAll();
  rows.u1.push(measurement('b', T2, 124, 79, 66, true));
  assert.equal(await hub.syncAll(), 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, NEW_MEASUREMENT_TRIGGER);
  assert.deepEqual(event.data, {
    device: gladys.externalIds('blood-pressure', 'u1').device,
    systolic: 124,
    diastolic: 79,
    pulse: 66,
    category: 'normal',
    irregular_heartbeat: true,
  });
  assert.equal(gladys.fake.sceneEvents.length, 1, 'normal pressure: no alert');
  // Nothing new: nothing fired twice.
  assert.equal(await hub.syncAll(), 0);
  assert.equal(gladys.fake.sceneEvents.length, 1);
});

test('a high reading also fires high_blood_pressure', async () => {
  const { gladys, hub, rows } = setup({ u1: [measurement('a', T1, 118, 76)] });
  await hub.syncAll();
  rows.u1.push(measurement('b', T3, 152, 96));
  await hub.syncAll();
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [NEW_MEASUREMENT_TRIGGER, HIGH_PRESSURE_TRIGGER],
  );
});

test('the poller reads a profile at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const { gladys, hub, client } = setup({}, { poll_frequency: 300 });
  const device = { external_id: gladys.externalIds('blood-pressure', 'u1').device };
  assert.equal(await hub.poll(device), true);
  t.mock.timers.tick(60_000);
  assert.equal(await hub.poll(device), false, 'not due yet');
  t.mock.timers.tick(250_000);
  assert.equal(await hub.poll(device), true, 'due within the tolerance');
  assert.equal(client.calls.length, 2);
});

test('a failed read is retried at the next poll', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 0 });
  const { gladys, hub, client } = setup();
  const device = { external_id: gladys.externalIds('blood-pressure', 'u1').device };
  const original = client.getMeasurements;
  client.getMeasurements = async () => {
    throw new Error('boom');
  };
  await assert.rejects(hub.poll(device), /boom/);
  client.getMeasurements = original;
  t.mock.timers.tick(60_000);
  assert.equal(await hub.poll(device), true);
});

test('the poller ignores a device the account does not have', async () => {
  const { hub } = setup();
  assert.equal(await hub.poll({ external_id: 'external-integration:other:x' }), false);
});
