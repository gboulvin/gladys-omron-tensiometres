// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides the defaults and normalizes the object
// received from the SDK, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest (checked by
// test/manifest.test.js). Credentials have no default.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the cloud. Gladys polls once a minute at most:
  // slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 900,
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * deliver numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    api_url: String(raw.api_url ?? '')
      .trim()
      .replace(/\/+$/, ''),
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency) ? frequency : DEFAULT_CONFIG.poll_frequency,
  };
}

/** True when the credentials needed to reach the cloud are all there. */
export function isConfigured(config) {
  return /^https:\/\//.test(config.api_url) && config.email !== '' && config.password !== '';
}
