# Omron (tensiomètres)

Blutdruckwerte aus Ihrem Omron-Cloud-Konto.

## Installation

Öffnen Sie in Gladys **Integrationen**, dann den Store für externe Integrationen, suchen Sie **Omron (tensiomètres)** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Füllen Sie den Tab **Konfiguration** aus:

- **Adresse des Cloud-Dienstes**: HTTPS-Adresse des Omron-Cloud-Dienstes. Omron veröffentlicht keine dokumentierte öffentliche API für Privatkonten: Die Integration erwartet einen REST-Dienst mit `POST /auth/login`, `GET /profiles` und `GET /profiles/{id}/measurements?since=` (siehe `src/omron.js`). Prüfen Sie vor der Nutzung die passende Adresse für Ihr Konto.
- **E-Mail und Passwort**: das Konto der OMRON-connect-App (das Passwort wird als Geheimnis gespeichert und nie protokolliert).
- **Aktualisierungsintervall**: zwischen 60 und 3600 Sekunden (standardmäßig 900).

Mit **Verbindung testen** prüfen Sie das Konto.

## Geräte

Jedes Profil des Kontos wird zu einem Gerät **Omron - Name** mit systolischem Druck (mmHg), diastolischem Druck (mmHg), Puls (bpm) und einer Anzeige für unregelmäßigen Herzschlag, alle mit Verlauf. Starten Sie in Gladys einen Scan, um sie hinzuzufügen. Die Integration liest nur Daten.

## Szenen und Dashboards

### Auslöser

**Neue Messung**: eine Messung ist eingetroffen. Variablen: systolisch, diastolisch, Puls, Kategorie, unregelmäßiger Herzschlag. **Erhöhter Blutdruck**: eine Messung erreichte 140/90 mmHg oder mehr. Beide lassen sich nach Profil filtern. Das erste Lesen nach dem Start dient nur als Basis und löst nichts aus.

### Aktionen

**Messungen aktualisieren** liest die Cloud sofort (Ausgabe: Anzahl neuer Messungen). **Letzte Messung abrufen** liefert die letzte Messung eines Profils.

### Widget

**Letzter Blutdruck** zeigt systolisch, diastolisch und Puls live, die Kategorie (ESC/ESH 2018) und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-omron-tensiometres/issues).

> Nur zur Information: Diese Integration ersetzt keinen ärztlichen Rat.
