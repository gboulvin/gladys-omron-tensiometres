// -----------------------------------------------------------------------------
// Entry point of the Gladys external integration.
//
// Role of this file: wire the SDK to the Omron hub (src/devices/). It holds NO
// business logic. Handlers are registered BEFORE connect().
//
// Environment variables provided by the Gladys supervisor to the container:
//   - GLADYS_HOST_API_URL         (host API URL)
//   - GLADYS_INTEGRATION_TOKEN    (integration-scoped JWT)
//   - GLADYS_INTEGRATION_SELECTOR (integration identifier)
// The SDK reads them automatically: `new GladysIntegration()` is enough.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { Hub } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const hub = new Hub(gladys);

// Apply a configuration (new credentials = new cloud session).
function applyConfig(raw) {
  hub.configure(normalizeConfig(raw));
}

// Publish the devices (one per profile of the Omron account), when reachable.
async function publishDevices() {
  const devices = await hub.discoveredDevices();
  if (devices.length > 0) await gladys.publishDiscoveredDevices(devices);
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// Every feature is read-only: nothing to command.
gladys.onSetValue(async (device, feature) => {
  throw new Error(`${feature.external_id} is read-only`);
});

// Gladys polls once a minute; the hub applies the user's `poll_frequency`.
gladys.onPoll(async (device) => {
  if (!(await hub.poll(device))) {
    logger.debug(`onPoll skipped for ${device.external_id}`);
  }
});

// Manifest action: "Test the connection" button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  const profiles = await hub.loadProfiles();
  return {
    en: `Connection OK: ${profiles.length} profile(s) found.`,
    fr: `Connexion OK : ${profiles.length} profil(s) trouvé(s).`,
    de: `Verbindung OK: ${profiles.length} Profil(e) gefunden.`,
    es: `Conexión OK: ${profiles.length} perfil(es) encontrado(s).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, hub }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, hub }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, hub }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  applyConfig(newConfig);
  try {
    await publishDevices();
    await gladys.setConnectionStatus(hub.configured);
  } catch (err) {
    logger.error('Publishing devices failed', err.message);
    await gladys.setConnectionStatus(false, connectionError).catch(() => {});
  }
  refreshWidgets(gladys);
});

const connectionError = {
  en: 'Cannot reach the Omron cloud, check the configuration.',
  fr: 'Impossible de joindre le cloud Omron, vérifiez la configuration.',
  de: 'Die Omron-Cloud ist nicht erreichbar, prüfen Sie die Konfiguration.',
  es: 'No se puede acceder a la nube de Omron, revise la configuración.',
};

gladys.on('connected', async () => {
  try {
    applyConfig(await gladys.getConfig());
    if (!hub.configured) {
      await gladys.setConnectionStatus(false, {
        en: 'Fill in the Omron account in the configuration.',
        fr: 'Renseignez le compte Omron dans la configuration.',
        de: 'Tragen Sie das Omron-Konto in der Konfiguration ein.',
        es: 'Introduzca la cuenta de Omron en la configuración.',
      });
      return;
    }
    await publishDevices();
    await gladys.setConnectionStatus(true);
    refreshWidgets(gladys);
  } catch (err) {
    // Never log the config: it holds the password.
    logger.error('Post-connection initialization failed', err.message);
    await gladys.setConnectionStatus(false, connectionError).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Omron integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
