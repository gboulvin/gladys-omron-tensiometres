// Fake Omron cloud shared by the tests: no network.
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { Hub } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const CREDENTIALS = {
  api_url: 'https://omron.test/',
  email: 'me@example.com',
  password: 'secret-password',
};

export const measurement = (id, at, systolic, diastolic, pulse = 70, irregular = false) => ({
  id,
  measuredAt: at,
  systolic,
  diastolic,
  pulse,
  irregular,
});

/** A fake client whose `rows` (per profile id) the test can extend. */
export function fakeClient(rows) {
  return {
    calls: [],
    async getProfiles() {
      return [
        { id: 'u1', name: 'Alice' },
        { id: 'u2', name: 'Bob' },
      ];
    },
    async getMeasurements(profileId, since) {
      this.calls.push({ profileId, since });
      return (rows[profileId] ?? []).filter((m) => !since || m.measuredAt > since.toISOString());
    },
  };
}

export function setup(rows = {}, extraConfig = {}) {
  const gladys = createFakeGladys();
  const client = fakeClient(rows);
  const hub = new Hub(gladys, () => client);
  hub.configure(normalizeConfig({ ...CREDENTIALS, ...extraConfig }));
  return { gladys, hub, client, rows };
}
