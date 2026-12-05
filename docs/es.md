# Omron (tensiomètres)

Lecturas de tensión de su cuenta en la nube de Omron.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Omron (tensiomètres)** y haga clic en **Instalar**. Espere a que el contenedor arranque.

## Configuración

Rellene la pestaña **Configuración**:

- **Dirección del servicio en la nube**: dirección HTTPS del servicio en la nube de Omron. Omron no publica una API pública documentada para cuentas de particulares: la integración espera un servicio REST con `POST /auth/login`, `GET /profiles` y `GET /profiles/{id}/measurements?since=` (véase `src/omron.js`). Compruebe la dirección adecuada para su cuenta antes de usarla.
- **Correo y contraseña**: la cuenta de la aplicación OMRON connect (la contraseña se guarda como secreto y nunca se registra).
- **Intervalo de actualización**: entre 60 y 3600 segundos (900 por defecto).

El botón **Probar la conexión** comprueba la cuenta.

## Dispositivos

Cada perfil de la cuenta se convierte en un dispositivo **Omron - nombre**, con presión sistólica (mmHg), presión diastólica (mmHg), pulso (lpm) y un indicador de latido irregular, todos con historial. Inicie un escaneo en Gladys para añadirlos. La integración solo lee datos.

## Escenas y paneles

### Disparadores

**Nueva medición**: ha llegado una lectura. Variables: sistólica, diastólica, pulso, categoría, latido irregular. **Tensión alta**: una lectura alcanzó 140/90 mmHg o más. Ambos se filtran por perfil. La primera lectura tras un arranque solo fija una referencia y no dispara nada.

### Acciones

**Actualizar mediciones** lee la nube ahora (salida: número de lecturas nuevas). **Obtener la última medición** devuelve la última lectura de un perfil.

### Widget

**Última tensión** muestra en directo sistólica, diastólica y pulso, la categoría (ESC/ESH 2018) y un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-omron-tensiometres/issues).

> Solo informativo: esta integración no sustituye el consejo médico.
