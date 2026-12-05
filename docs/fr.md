# Omron (tensiomètres)

Mesures de tension de votre compte cloud Omron.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes, cherchez **Omron (tensiomètres)** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Renseignez l'onglet **Configuration** :

- **Adresse du service cloud**: adresse HTTPS du service cloud Omron. Omron ne publie pas d'API publique documentée pour les comptes grand public : l'intégration attend un service REST avec `POST /auth/login`, `GET /profiles` et `GET /profiles/{id}/measurements?since=` (voir `src/omron.js`). Vérifiez l'adresse adaptée à votre compte avant de l'utiliser.
- **E-mail et mot de passe**: le compte de l'application OMRON connect (le mot de passe est stocké comme secret et jamais journalisé).
- **Intervalle de rafraîchissement**: entre 60 et 3600 secondes (900 par défaut).

Le bouton **Tester la connexion** vérifie le compte.

## Appareils

Chaque profil du compte devient un appareil **Omron - nom**, avec la tension systolique (mmHg), la tension diastolique (mmHg), le pouls (bpm) et un indicateur de rythme irrégulier, tous historisés. Lancez un scan dans Gladys pour les ajouter. L'intégration ne fait que lire les données.

## Scènes et tableaux de bord

### Déclencheurs

**Nouvelle mesure** : une mesure est arrivée. Variables : systolique, diastolique, pouls, catégorie, rythme irrégulier. **Tension élevée** : une mesure a atteint 140/90 mmHg ou plus. Les deux se filtrent par profil. La première lecture après un démarrage sert de référence et ne déclenche rien.

### Actions

**Actualiser les mesures** lit le cloud maintenant (sortie : nombre de nouvelles mesures). **Obtenir la dernière mesure** renvoie la dernière mesure d'un profil.

### Widget

**Dernière tension** affiche en direct la systolique, la diastolique et le pouls, la catégorie (ESC/ESH 2018) et un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-omron-tensiometres/issues).

> À titre informatif : cette intégration ne remplace pas un avis médical.
