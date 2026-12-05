// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and registered by
// index.js with `gladys.onSceneAction(key, ...)`. Handlers receive the RESOLVED
// fields and resolve the declared scalar `outputs`. Throwing fails this action
// only. Scene TRIGGERS are fired by src/devices/bloodPressure.js.
//
// Never fire a scene event as a consequence of a received action: a scene bound
// to it would loop. That is why `refresh_measurements` only announces readings
// that are really new on the cloud.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { classify } from './classify.js';
import { MESSAGES } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

function requireConfigured(hub) {
  if (!hub.configured) throw new Error(MESSAGES.notConfigured.en);
}

export const SCENE_ACTIONS = {
  async refresh_measurements(gladys, { hub }) {
    requireConfigured(hub);
    logger.info('Scene action refresh_measurements');
    return { new_measurements: await hub.syncAll() };
  },

  async get_last_measurement(gladys, { fields, hub }) {
    requireConfigured(hub);
    logger.info(`Scene action get_last_measurement <- ${fields.device}`);
    const profile = await hub.profileOf(fields.device);
    if (!profile) throw new Error(`Unknown device ${fields.device}`);
    if (!hub.latest.has(profile.id)) await hub.syncProfile(profile);
    const last = hub.latest.get(profile.id);
    if (!last) return { found: false };
    return {
      found: true,
      systolic: last.systolic,
      diastolic: last.diastolic,
      pulse: Number.isFinite(last.pulse) ? last.pulse : 0,
      category: classify(last.systolic, last.diastolic),
      measured_at: last.measuredAt,
    };
  },
};
