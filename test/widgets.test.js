import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Hub } from '../src/devices/index.js';
import { LAST_MEASUREMENT_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { measurement, setup } from './helpers.js';

const widget = WIDGETS[LAST_MEASUREMENT_WIDGET];
const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000).toISOString();
const T1 = daysAgo(3);
const T2 = daysAgo(2);

test('the widget content is valid and shows the category', async () => {
  const { gladys, hub } = setup({ u1: [measurement('a', T1, 152, 96, 70, true)] });
  await hub.syncAll();
  const content = await widget.get(gladys, { settings: {}, hub });
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items[0].color, 'warning');
  assert.equal(status.items.length, 2, 'irregular heartbeat is flagged');
});

test('the live tiles reference features the integration publishes', async () => {
  const { gladys, hub } = setup();
  const published = new Set(
    (await hub.discoveredDevices()).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const content = await widget.get(gladys, { settings: {}, hub });
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(published.has(tile.device_feature));
});

test('the setting picks the profile to show', async () => {
  const { gladys, hub } = setup();
  const device = gladys.externalIds('blood-pressure', 'u2').device;
  const content = await widget.get(gladys, { settings: { device }, hub });
  assert.ok(content.components[0].device_feature.startsWith(device));
});

test('an unconfigured account shows a hint, valid content', async () => {
  const hub = new Hub(createFakeGladys());
  const content = await widget.get(createFakeGladys(), { settings: {}, hub });
  assert.deepEqual(validateWidgetContent(content), []);
});

test('the refresh button syncs and answers a short toast', async () => {
  const { gladys, hub, rows } = setup({ u1: [measurement('a', T1, 118, 76)] });
  await hub.syncAll();
  rows.u1.push(measurement('b', T2, 120, 78));
  const content = await widget.get(gladys, { settings: {}, hub });
  const { action } = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: action.key, params: {}, hub });
  assert.match(toast.en, /^1 new/);
  assert.ok(toast.en.length <= 200 && toast.fr && toast.de && toast.es);
});

test('an unknown widget action fails', async () => {
  const { gladys, hub } = setup();
  await assert.rejects(widget.action(gladys, { actionKey: 'x', params: {}, hub }), /Unknown/);
});

test('refreshWidgets nudges every widget', () => {
  const fresh = createFakeGladys();
  refreshWidgets(fresh);
  assert.deepEqual(fresh.fake.widgetRefreshes, Object.keys(WIDGETS));
});
