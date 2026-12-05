// -----------------------------------------------------------------------------
// Dashboard widget: the latest blood pressure reading of a profile.
// Declarative content (see the SDK README): the core renders it. The three
// tiles are bound to device features, so they follow the published states live.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { LEVEL_LABELS, classify } from './classify.js';
import { MESSAGES } from './devices/index.js';
import { DEVICE_TYPE, FEATURE } from './devices/bloodPressure.js';

const logger = createLogger({ name: 'widgets' });

export const LAST_MEASUREMENT_WIDGET = 'last_measurement';
const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_COLORS = {
  optimal: WIDGET_COLORS.SUCCESS,
  normal: WIDGET_COLORS.SUCCESS,
  high_normal: WIDGET_COLORS.WARNING,
  grade1: WIDGET_COLORS.WARNING,
  grade2: WIDGET_COLORS.DANGER,
  grade3: WIDGET_COLORS.DANGER,
};

const refreshButton = {
  type: 'button',
  label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
  icon: 'refresh-cw',
  style: 'secondary',
  action: { key: ACTIONS.REFRESH },
};

export const WIDGETS = {
  [LAST_MEASUREMENT_WIDGET]: {
    // `settings.device` is the optional profile to show (a "devices" select);
    // without it the first profile of the account is used.
    async get(gladys, { settings, hub }) {
      logger.debug(`onWidgetGet <- ${LAST_MEASUREMENT_WIDGET}`);
      if (!hub.configured) {
        return {
          ttl_seconds: 60,
          components: [{ type: 'text', text: MESSAGES.notConfigured }],
        };
      }
      if (hub.profiles.size === 0) await hub.loadProfiles();
      const known = [...hub.profiles];
      const entry = known.find(([externalId]) => externalId === settings?.device) ?? known[0];
      if (!entry) {
        return {
          ttl_seconds: 300,
          components: [
            {
              type: 'text',
              text: {
                en: 'No profile found on the Omron account.',
                fr: 'Aucun profil trouvé sur le compte Omron.',
                de: 'Kein Profil im Omron-Konto gefunden.',
                es: 'No se encontró ningún perfil en la cuenta de Omron.',
              },
            },
          ],
        };
      }
      const [, profile] = entry;
      const ids = gladys.externalIds(DEVICE_TYPE, profile.id);
      const components = [
        {
          type: 'value',
          label: { en: 'Systolic', fr: 'Systolique', de: 'Systolisch', es: 'Sistólica' },
          icon: 'activity',
          device_feature: ids.feature(FEATURE.SYSTOLIC),
        },
        {
          type: 'value',
          label: { en: 'Diastolic', fr: 'Diastolique', de: 'Diastolisch', es: 'Diastólica' },
          icon: 'activity',
          device_feature: ids.feature(FEATURE.DIASTOLIC),
        },
        {
          type: 'value',
          label: { en: 'Pulse', fr: 'Pouls', de: 'Puls', es: 'Pulso' },
          icon: 'heart',
          device_feature: ids.feature(FEATURE.PULSE),
        },
      ];
      const last = hub.latest.get(profile.id);
      if (last) {
        const level = classify(last.systolic, last.diastolic);
        components.push({
          type: 'status',
          items: [
            {
              label: { en: 'Category', fr: 'Catégorie', de: 'Kategorie', es: 'Categoría' },
              icon: 'info',
              value: LEVEL_LABELS[level],
              color: LEVEL_COLORS[level],
            },
            ...(last.irregular
              ? [
                  {
                    label: { en: 'Heartbeat', fr: 'Rythme', de: 'Herzschlag', es: 'Latido' },
                    icon: 'alert-triangle',
                    value: {
                      en: 'Irregular',
                      fr: 'Irrégulier',
                      de: 'Unregelmäßig',
                      es: 'Irregular',
                    },
                    color: WIDGET_COLORS.WARNING,
                  },
                ]
              : []),
          ],
        });
      }
      components.push(refreshButton);
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, hub }) {
      logger.info(`onWidgetAction <- ${LAST_MEASUREMENT_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) throw new Error(`Unknown widget action: ${actionKey}`);
      if (!hub.configured) throw new Error(MESSAGES.notConfigured.en);
      const count = await hub.syncAll();
      return {
        en: `${count} new measurement(s).`,
        fr: `${count} nouvelle(s) mesure(s).`,
        de: `${count} neue Messung(en).`,
        es: `${count} medición(es) nueva(s).`,
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
