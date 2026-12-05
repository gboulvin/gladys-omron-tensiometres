// -----------------------------------------------------------------------------
// Device type: BLOOD PRESSURE MONITOR PROFILE.
// One Gladys device per user profile of the Omron account: its platform id is
// the profile id given by the cloud, never its name (a name can be edited).
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { classify, isHigh } from '../classify.js';

export const DEVICE_TYPE = 'blood-pressure';

// Feature keys are forever: Gladys keys the history on them.
export const FEATURE = {
  SYSTOLIC: 'systolic',
  DIASTOLIC: 'diastolic',
  PULSE: 'pulse',
  IRREGULAR: 'irregular_heartbeat',
};

// Scene trigger keys, as declared in the manifest `scene_triggers`.
export const NEW_MEASUREMENT_TRIGGER = 'new_measurement';
export const HIGH_PRESSURE_TRIGGER = 'high_blood_pressure';
export const SCENE_TRIGGER_KEYS = [NEW_MEASUREMENT_TRIGGER, HIGH_PRESSURE_TRIGGER];

const numeric = (name, key, ids, min, max) => ({
  name,
  external_id: ids.feature(key),
  // The SDK has no blood pressure category: `unknown` + a plain integer
  // sensor. The unit (mmHg, bpm) is in the feature name, the SDK has none.
  category: DEVICE_FEATURE_CATEGORIES.UNKNOWN,
  type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
  min,
  max,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

/** Discovery payload of a profile ({ id, name }). */
export function buildDevice(gladys, profile) {
  const ids = gladys.externalIds(DEVICE_TYPE, profile.id);
  return {
    name: `Omron - ${profile.name}`,
    external_id: ids.device,
    // The cloud is read once a minute at most; the user's own interval is
    // applied by the poller (createPoller in ./index.js).
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      numeric('Systolic pressure (mmHg)', FEATURE.SYSTOLIC, ids, 0, 300),
      numeric('Diastolic pressure (mmHg)', FEATURE.DIASTOLIC, ids, 0, 200),
      numeric('Pulse (bpm)', FEATURE.PULSE, ids, 0, 250),
      {
        ...numeric('Irregular heartbeat', FEATURE.IRREGULAR, ids, 0, 1),
        type: DEVICE_FEATURE_TYPES.SENSOR.BINARY,
      },
    ],
  };
}

/**
 * Publish a measurement as device states, and fire the scene events when
 * `announce` is set (a new reading, not the baseline read at startup).
 */
export async function publishMeasurement(gladys, profile, measurement, { announce }) {
  const ids = gladys.externalIds(DEVICE_TYPE, profile.id);
  const { systolic, diastolic, pulse, irregular } = measurement;
  const states = [
    { device_feature_external_id: ids.feature(FEATURE.SYSTOLIC), state: systolic },
    { device_feature_external_id: ids.feature(FEATURE.DIASTOLIC), state: diastolic },
    { device_feature_external_id: ids.feature(FEATURE.IRREGULAR), state: irregular ? 1 : 0 },
  ];
  if (Number.isFinite(measurement.pulse)) {
    states.push({ device_feature_external_id: ids.feature(FEATURE.PULSE), state: pulse });
  }
  await gladys.publishStates(states);
  if (!announce) return;
  // One event per measurement, never per poll. `data` is flat and only carries
  // declared keys (`device` filters, the rest are scene variables).
  const category = classify(systolic, diastolic);
  const data = {
    device: ids.device,
    systolic,
    diastolic,
    pulse: Number.isFinite(pulse) ? pulse : 0,
    category,
    irregular_heartbeat: Boolean(irregular),
  };
  await gladys.publishSceneEvent(NEW_MEASUREMENT_TRIGGER, data);
  if (isHigh(systolic, diastolic)) {
    await gladys.publishSceneEvent(HIGH_PRESSURE_TRIGGER, data);
  }
}
