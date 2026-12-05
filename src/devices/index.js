// -----------------------------------------------------------------------------
// Device hub: discovers the profiles of the Omron account, reads their
// measurements and publishes them. index.js (SDK wiring), the scene actions and
// the widget all go through one Hub instance.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { isConfigured } from '../config.js';
import { OmronClient } from '../omron.js';
import { DEVICE_TYPE, buildDevice, publishMeasurement } from './bloodPressure.js';

export { SCENE_TRIGGER_KEYS } from './bloodPressure.js';

const logger = createLogger({ name: DEVICE_TYPE });

// First read of a profile: look this far back for its latest measurement.
const BASELINE_DAYS = 30;
// A burst of old readings (phone synced after a long time) fires at most this
// many scene events: the core admits 300 events a minute.
const MAX_EVENTS_PER_SYNC = 10;

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 900 s interval does not slip to 960 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

export class Hub {
  constructor(gladys, clientFactory = (config) => new OmronClient(config)) {
    this.gladys = gladys;
    this.clientFactory = clientFactory;
    this.configure({});
  }

  /** (Re)bind to a configuration: new credentials mean a fresh session. */
  configure(config) {
    this.config = config;
    this.client = isConfigured(config) ? this.clientFactory(config) : null;
    this.profiles = new Map(); // device external_id -> profile
    this.lastSeen = new Map(); // profile id -> ISO date of the latest measurement read
    this.latest = new Map(); // profile id -> latest measurement
    this.lastReads = new Map();
  }

  get configured() {
    return this.client !== null;
  }

  /** List the profiles of the account (used by discovery and tests of the link). */
  async loadProfiles() {
    if (!this.client) throw new Error('Omron account not configured');
    const profiles = await this.client.getProfiles();
    this.profiles = new Map(
      profiles.map((p) => [this.gladys.externalIds(DEVICE_TYPE, p.id).device, p]),
    );
    return profiles;
  }

  async discoveredDevices() {
    if (!this.client) return [];
    const profiles = await this.loadProfiles();
    return profiles.map((p) => buildDevice(this.gladys, p));
  }

  /** Profile owning a Gladys device external_id, or undefined. */
  async profileOf(externalId) {
    if (!this.profiles.has(externalId) && this.client) await this.loadProfiles();
    return this.profiles.get(externalId);
  }

  /**
   * Read the new measurements of a profile and publish them. The first read
   * of a profile only sets the baseline (no scene event for old readings).
   * @returns {Promise<number>} number of new measurements announced
   */
  async syncProfile(profile) {
    const seen = this.lastSeen.get(profile.id);
    const since = seen ? new Date(seen) : new Date(Date.now() - BASELINE_DAYS * 24 * 3600 * 1000);
    const fresh = (await this.client.getMeasurements(profile.id, since)).filter(
      (m) => !seen || m.measuredAt > seen,
    );
    if (fresh.length === 0) return 0;
    const last = fresh.at(-1);
    this.lastSeen.set(profile.id, last.measuredAt);
    this.latest.set(profile.id, last);
    if (!seen) {
      await publishMeasurement(this.gladys, profile, last, { announce: false });
      return 0;
    }
    // Oldest first, so the device ends on the latest value; only the most
    // recent readings fire events.
    const announced = fresh.slice(-MAX_EVENTS_PER_SYNC);
    for (const m of fresh) {
      await publishMeasurement(this.gladys, profile, m, { announce: announced.includes(m) });
    }
    logger.info(`${fresh.length} new measurement(s) for profile ${profile.id}`);
    return fresh.length;
  }

  /** Sync every profile of the account. @returns {Promise<number>} new measurements */
  async syncAll() {
    if (!this.client) throw new Error('Omron account not configured');
    let total = 0;
    for (const profile of await this.loadProfiles()) {
      total += await this.syncProfile(profile);
    }
    return total;
  }

  /**
   * `onPoll` dispatcher: read the device's profile at the refresh interval of
   * the config (`poll_frequency`, seconds). Resolves `true` when it was read,
   * `false` when skipped. A failing read is retried at the next poll.
   */
  async poll(device) {
    if (!this.client) return false;
    const now = Date.now();
    const lastRead = this.lastReads.get(device.external_id);
    if (
      lastRead !== undefined &&
      now - lastRead < this.config.poll_frequency * 1000 - POLL_TOLERANCE_MS
    ) {
      return false;
    }
    const profile = await this.profileOf(device.external_id);
    if (!profile) return false;
    await this.syncProfile(profile);
    this.lastReads.set(device.external_id, now);
    return true;
  }
}

export const MESSAGES = {
  notConfigured: {
    en: 'Fill in the Omron account in the configuration first.',
    fr: "Renseignez d'abord le compte Omron dans la configuration.",
    de: 'Tragen Sie zuerst das Omron-Konto in der Konfiguration ein.',
    es: 'Introduzca primero la cuenta de Omron en la configuración.',
  },
};
