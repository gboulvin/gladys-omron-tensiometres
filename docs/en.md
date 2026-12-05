# Omron (tensiomètres)

Blood pressure readings from your Omron cloud account.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Omron (tensiomètres)** and click **Install**. Wait for the container to start.

## Configuration

Fill in the **Configuration** tab:

- **Cloud service address**: HTTPS address of the Omron cloud service. Omron publishes no documented public API for consumer accounts: the integration expects a REST service with `POST /auth/login`, `GET /profiles` and `GET /profiles/{id}/measurements?since=` (see `src/omron.js`). Check the address that suits your account before using it.
- **Email and password**: the account of the OMRON connect app (the password is stored as a secret and never logged).
- **Refresh interval**: between 60 and 3600 seconds (900 by default).

Use **Test the connection** to check the account.

## Devices

Each profile of the account becomes a device **Omron - name**, with systolic pressure (mmHg), diastolic pressure (mmHg), pulse (bpm) and an irregular heartbeat indicator, all with history. Start a scan in Gladys to add them. The integration only reads data.

## Scenes and dashboards

### Triggers

**New measurement**: a reading arrived. Variables: systolic, diastolic, pulse, category, irregular heartbeat. **High blood pressure**: a reading reached 140/90 mmHg or more. Both can be filtered by profile. The first read after a start only sets a baseline and fires nothing.

### Actions

**Refresh measurements** reads the cloud now (output: number of new readings). **Get the last measurement** returns the latest reading of a profile.

### Widget

**Last blood pressure** shows systolic, diastolic and pulse live, the category (ESC/ESH 2018) and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-omron-tensiometres/issues).

> Information only: this integration does not replace medical advice.
