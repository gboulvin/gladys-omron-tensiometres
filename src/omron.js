// -----------------------------------------------------------------------------
// Client of the Omron cloud (OMRON connect accounts).
//
// ASSUMPTION: Omron publishes no documented public REST API for the blood
// pressure data of consumer accounts. This client talks to a small REST facade
// whose host the user configures (`api_url`) and whose contract is:
//   POST {api}/auth/login                    {email,password} -> {access_token, expires_in}
//   GET  {api}/profiles                      -> [{id, name}]
//   GET  {api}/profiles/{id}/measurements?since=<ISO date>
//        -> [{id, measured_at, systolic, diastolic, pulse, irregular_heartbeat}]
// Only this file knows the wire format: adapt it here if the real service
// differs. The token lives in memory only, and nothing secret is logged.
// `fetch` is injectable so the tests never touch the network.
// -----------------------------------------------------------------------------

const REQUEST_TIMEOUT_MS = 10_000;
// Renew the token a little before it expires.
const TOKEN_MARGIN_MS = 60_000;

export class OmronClient {
  constructor(config, fetchImpl = globalThis.fetch) {
    this.config = config;
    this.fetch = fetchImpl;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  async request(path, { method = 'GET', body, auth = true } = {}, retry = true) {
    const headers = { Accept: 'application/json' };
    if (body) headers['Content-Type'] = 'application/json';
    if (auth) headers.Authorization = `Bearer ${await this.login()}`;
    const response = await this.fetch(`${this.config.api_url}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 401 && auth && retry) {
      // The token was revoked: log in again once.
      this.token = null;
      return this.request(path, { method, body, auth }, false);
    }
    if (!response.ok) {
      throw new Error(`Omron cloud answered HTTP ${response.status} on ${method} ${path}`);
    }
    return response.json();
  }

  /** Resolve a valid access token, logging in when needed. */
  async login() {
    if (this.token && Date.now() < this.tokenExpiresAt - TOKEN_MARGIN_MS) {
      return this.token;
    }
    const { access_token: token, expires_in: expiresIn } = await this.request(
      '/auth/login',
      {
        method: 'POST',
        body: { email: this.config.email, password: this.config.password },
        auth: false,
      },
      false,
    );
    if (!token) throw new Error('Omron cloud login returned no token');
    this.token = token;
    this.tokenExpiresAt = Date.now() + Number(expiresIn ?? 3600) * 1000;
    return token;
  }

  /** @returns {Promise<{id: string, name: string}[]>} */
  async getProfiles() {
    const profiles = await this.request('/profiles');
    return profiles.map((p) => ({ id: String(p.id), name: String(p.name ?? p.id) }));
  }

  /**
   * Measurements taken after `since` (a Date), oldest first.
   * @returns {Promise<{id: string, measuredAt: string, systolic: number,
   *   diastolic: number, pulse: number, irregular: boolean}[]>}
   */
  async getMeasurements(profileId, since) {
    const query = since ? `?since=${encodeURIComponent(since.toISOString())}` : '';
    const rows = await this.request(
      `/profiles/${encodeURIComponent(profileId)}/measurements${query}`,
    );
    return rows
      .map((row) => ({
        id: String(row.id ?? row.measured_at),
        measuredAt: new Date(row.measured_at).toISOString(),
        systolic: Number(row.systolic),
        diastolic: Number(row.diastolic),
        pulse: Number(row.pulse),
        irregular: row.irregular_heartbeat === true,
      }))
      .filter((m) => Number.isFinite(m.systolic) && Number.isFinite(m.diastolic))
      .sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  }
}
