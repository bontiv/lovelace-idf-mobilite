# Carte Lovelace : Île‑de‑France Mobilité

[![hacs_badge](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?style=flat-square&logo=HomeAssistantCommunityStore&logoColor=white)](https://github.com/hacs/integration)
[![release](https://img.shields.io/github/v/release/bontiv/lovelace-idf-mobilite?style=flat-square)](https://github.com/bontiv/lovelace-idf-mobilite/releases)
[![last_commit](https://img.shields.io/github/last-commit/bontiv/lovelace-idf-mobilite/main?style=flat-square)](https://github.com/bontiv/lovelace-idf-mobilite/commits/main)
[![issues](https://img.shields.io/github/issues/bontiv/lovelace-idf-mobilite?style=flat-square)](https://github.com/bontiv/lovelace-idf-mobilite/issues)
[![stars](https://img.shields.io/github/stars/bontiv/lovelace-idf-mobilite?style=flat-square)](https://github.com/bontiv/lovelace-idf-mobilite/stargazers)
[![license](https://img.shields.io/github/license/bontiv/lovelace-idf-mobilite?style=flat-square)](https://github.com/bontiv/lovelace-idf-mobilite/blob/main/LICENSE)

[![companion_badge](https://img.shields.io/badge/Companion%20Integration-IDF%20Mobilité%20Assistant-5A4FCF?style=flat-square&logo=homeassistant&logoColor=white)](https://github.com/yyrkoon94/idf-mobilite-assistant)
[![prim_api](https://img.shields.io/badge/Made%20for-IDFM%20PRIM%20API-0078D4?style=flat-square)](https://prim.iledefrance-mobilites.fr/)
[![made_in_idf](https://img.shields.io/badge/Made%20in-%C3%8Ele--de--France-E1000F?style=flat-square&logo=france&logoColor=white)](https://www.iledefrance.fr/)

---

Ce dépôt reprend une grande partie du travail de [yyrkoon94](https://github.com/yyrkoon94/lovelace-idf-mobilite), mais avec un bon nettoyage, un petit coup de bundle, une meilleure compatibilité avec les dernières version de Home Assistant (testé avec la version 2026).

## Présentation

Cette carte Lovelace affiche les prochains passages des transports du réseau **Île‑de‑France Mobilités** :

- Bus
- Tram
- Métro
- RER
- SNCF

Elle gère également les retards, suppressions et bus de remplacement, avec un mode carrousel optionnel pour l'affichage des messages de perturbation.

Elle utilise l'API **PRIM** (*Plateforme Régionale d'Information pour la Mobilité*).

> ⚠️ **Quota PRIM** : les comptes créés depuis mars 2024 disposent de 1000 appels/jour.
> Ajustez la fréquence de rafraîchissement ou demandez une augmentation de quota.

---

## Captures d'écran
<p align="center">
  <img src="images/screenshot1.png" width="450">
  <img src="images/screenshot1.png" width="450">
</p>

<p align="center">
   <img src="images/screenshot2.png" width="450">
</p>

---

## 1. Installer l'intégration

Ajoutez l'intégration par HACS :

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=yyrkoon94&repository=idf-mobilite-assistant&category=integration)

→ Paramètres → Appareils & Services → Ajouter une intégration → **IDF Mobilité Assistant**

## 2. Ajouter vos arrêts
L'intégration vous permet :

- de rechercher un arrêt
- de rechercher une ligne pour les messages de perturbation
- de créer automatiquement les entités nécessaires

## 3. Installation de la carte

[![Open your Home Assistant instance and open a repository inside the Home Assistant Community Store.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=bontiv&repository=lovelace-idf-mobilite&category=plugin)

Installation par HACS.


## 4. Ajouter la carte Lovelace
Dans votre tableau de bord :

- Ajouter une carte
- Choisir **Carte IDF Mobilité**
- Sélectionner les entités créées par l'intégration

---

## 5. Configuration de la carte

La carte dispose d'un éditeur graphique complet dans Home Assistant.

<p align="center">
   <img src="images/cardeditor.png" width="700">
</p>

---

### 🟦 1. Type d'arrêt

Choisissez le type de ligne :

- **RER / SNCF**
- **Bus / Tram / Métro**

Certaines options dépendent de ce choix.

---

### 🟩 2. Arrêts

La carte prend en charge une **liste d'arrêts non limitée** : ajoutez autant d'arrêts que nécessaire, réordonnez-les, éditez ou supprimez-les individuellement.

- **Ajouter un arrêt** : sélectionnez une entité Siri dans le champ situé sous la liste ; l'arrêt est ajouté immédiatement.
- **Réordonner** : boutons ▲ / ▼ sur chaque ligne pour changer l'ordre d'affichage.
- **Configurer** (✎) : ouvre le panneau de détail de l'arrêt pour changer l'entité et régler ses options propres (filtrage des lignes, options RER ou BUS).
- **Supprimer** (✕) : retire l'arrêt de la carte.

#### Filtrage des lignes (par arrêt)

- **Lignes à exclure**
  Exemple : `bus-210;metro-11`

- **Références de lignes à exclure**
  Pour filtrer des branches spécifiques.

#### Options BUS (par arrêt)
- Inclure uniquement certaines destinations
- Ou exclure certaines destinations
- Switch pour inverser le comportement

#### Options RER / SNCF (par arrêt)
- Nombre de départs à afficher
- Délai maximum (minutes)
- Afficher l'heure au lieu du délai
  - Option : conserver le délai pour X départs
- Afficher le quai
- Grouper les destinations
  - Libellé personnalisé possible

> ℹ️ **Migration automatique** : les configurations créées avant cette fonctionnalité (paramètres `entity` / `second_entity` et suffixes `_first_line` / `_second_line`) continuent de fonctionner sans aucune modification. Elles sont automatiquement converties en liste `entities` dès l'ouverture de l'éditeur ou le chargement de la carte.

---

### 🟥 4. Messages (optionnel)

La carte peut afficher les messages d'information et de perturbation.

#### Sélection des entités
Vous pouvez sélectionner **une ou plusieurs entités** contenant `disruptions`.

#### Options
- Filtrer les messages par texte
- Afficher les perturbations
- Afficher les alertes
- Afficher les messages d'information
- Mode statique (pas de défilement)

---

### 🟦 5. Options générales d'affichage

- Mode écran (style panneau TV)
- Afficher le nom de la station
- Mode sans bordure
- Faire scroller les destination si elle
- BUS : afficher "à l'approche / à l'arrêt"
- BUS : afficher 3 départs
- RER : afficher les bus de remplacement
- Gestion des transports supprimés ou retardés
<img src="images/cancel_and_three.png" width="400">

---

### 🟪 6. Aide à la configuration

- Afficher les références des lignes
  → utile pour configurer les filtres avancés

---

## Référence des paramètres de configuration YAML

Voici la liste complète de tous les paramètres disponibles dans la configuration YAML de la carte.

### Paramètres généraux

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `type` | `string` | — | **Obligatoire.** Doit toujours valoir `custom:idf-mobilite-card`. |
| `lineType` | `string` | `RER` | Type de transport affiché. Valeurs possibles : `RER` (RER / SNCF) ou `BUS` (Bus / Tram / Métro). |
| `show_screen` | `boolean` | `false` | Active le mode « panneau TV » (fond sombre, logo RATP, style affichage gare). |
| `wall_panel` | `boolean` | `false` | Mode sans bordure / fond transparent, adapté à un affichage mural. |
| `show_station_name` | `boolean` | `true` | Affiche ou masque le nom de la station en en-tête de la carte. |
| `destination_scroll` | `boolean` | `false` | Active le défilement horizontal (ping-pong) des noms de destination trop longs. |

---

### Arrêts (`entities`)

Depuis la version qui introduit la liste d'arrêts illimitée, la carte utilise un tableau `entities` (comme les cartes natives `entities` ou `history-graph`). Chaque élément du tableau représente un arrêt et accepte les paramètres suivants :

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `entity` | `string` | — | **Obligatoire.** Identifiant de l'entité Home Assistant contenant les données Siri (ex : `sensor.prim_la_defense`). |
| `exclude_lines` | `string` | — | Liste de lignes à exclure, séparées par des points-virgules (ex : `bus-210;metro-11`). |
| `exclude_lines_ref` | `list` | — | Liste de références de lignes à exclure (branches spécifiques). Tableau de chaînes. |

#### Options Bus / Tram / Métro (par arrêt)

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `included_destination` | `string` | — | Destinations à inclure ou exclure (selon `show_only_included`). Séparées par des points-virgules. |
| `show_only_included` | `boolean` | `false` | Si `false`, les destinations de `included_destination` sont **exclues**. Si `true`, seules ces destinations sont **incluses**. |

#### Options RER / SNCF (par arrêt)

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `nb_departure` | `number` | — | Nombre de départs à afficher. Si omis, tous les départs disponibles sont affichés. |
| `max_delay` | `number` | `60` | Délai maximum en minutes au-delà duquel les départs ne sont plus affichés. |
| `show_hour_departure` | `boolean` | `false` | Affiche l'heure de départ (ex : `14:32`) au lieu du délai en minutes. |
| `show_hour_departure_index` | `number` | — | Index à partir duquel l'heure est affichée à la place du délai (les départs avant cet index restent en minutes). Nécessite `show_hour_departure: true`. |
| `show_departure_platform` | `boolean` | `false` | Affiche le numéro de quai de départ. |
| `group_destination` | `boolean` | `false` | Regroupe les départs par destination. |
| `group_destination_name` | `string` | — | Filtre l'affichage sur une destination précise (libellé exact). Nécessite `group_destination: true`. |

#### Rétrocompatibilité

Les anciennes configurations utilisant `entity` / `second_entity` en clé racine, avec les suffixes `_first_line` / `_second_line` (ainsi que `exclude_second_lines`, `exclude_second_lines_ref`, `included_second_lines_destination`, `show_only_included_second_lines`), restent **entièrement supportées**. Elles sont automatiquement converties vers le tableau `entities` en mémoire, sans qu'aucune action manuelle ne soit nécessaire. Il est toutefois recommandé de rouvrir l'éditeur graphique une fois afin de réenregistrer la configuration au nouveau format.

---

### Messages et perturbations

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `messages` | `string` ou `list` | — | Entité ou liste d'entités Home Assistant contenant les données de perturbations (`disruptions`). |
| `filter_messages` | `string` | — | Texte de filtrage : seuls les messages contenant cette chaîne sont affichés. |
| `display_info_message` | `boolean` | `false` | Affiche les messages d'information réseau. |
| `display_delays_message` | `boolean` | `false` | Affiche les messages de perturbation (retards significatifs, `SIGNIFICANT_DELAYS`). |
| `display_no_service_message` | `boolean` | `false` | Affiche les alertes de suppression de service (`NO_SERVICE`). |
| `no_messages_scroll` | `boolean` | `false` | Désactive le défilement horizontal des messages (affichage statique). Ignoré si `enable_message_carousel` est activé. |
| `enable_message_carousel` | `boolean` | `false` | Affiche les messages sous forme de carrousel à onglets (sidebar avec icônes de ligne, rotation automatique toutes les 20s, navigation par clic). |
| `max_tabs` | `number` | `3` | Nombre maximum d'onglets visibles simultanément dans le carrousel (utilisé uniquement si `enable_message_carousel` est activé). |

---

### Options spécifiques Bus

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `show_bus_stop_label` | `boolean` | `false` | Affiche des libellés textuels à la place des chiffres pour les états spéciaux : « À l'approche », « À quai », « Supprimé », « Retardé ». |
| `display_third_stop` | `boolean` | `false` | Affiche un troisième départ par destination (2 par défaut). |

---

### Options spécifiques RER / SNCF

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `show_replacement_bus` | `boolean` | `false` | Affiche les bus de remplacement dans les résultats RER / SNCF. |

---

### Aide à la configuration

| Paramètre | Type | Défaut | Description |
|-----------|------|--------|-------------|
| `show_train_ref` | `boolean` | `false` | Affiche la référence technique des lignes/trains, utile pour configurer les filtres `exclude_lines_ref`. |

---

### Exemple complet

```yaml
type: custom:idf-mobilite-card
lineType: RER
entities:
  - entity: sensor.prim_la_defense
    exclude_lines: ""
    nb_departure: 5
    max_delay: 90
    show_hour_departure: true
    show_hour_departure_index: 2
    show_departure_platform: true
    group_destination: false
  - entity: sensor.prim_saint_lazare
    nb_departure: 3
show_replacement_bus: true
messages:
  - sensor.prim_messages_ligne_a
display_delays_message: true
display_no_service_message: true
no_messages_scroll: false
show_station_name: true
show_screen: false
wall_panel: false
destination_scroll: true
```

> L'exemple ci-dessus utilise le nouveau format `entities`. L'ancien format à plat (`entity` / `second_entity` / suffixes `_first_line` / `_second_line`) reste accepté, voir [Rétrocompatibilité](#rétrocompatibilité).


## Heartbeat vers le backend (quota PRIM)

Pour limiter les appels à l'API PRIM aux moments où la carte est réellement affichée, la carte envoie un signal ("heartbeat") toutes les 60 secondes vers le backend, via un appel de service Home Assistant :

```js
hass.callService('idf_mobilite_assistant', 'refresh', {})
```

- Un seul heartbeat est émis par minute et par panel, même si plusieurs cartes sont affichées simultanément (dédupliqué côté carte).
- Si la carte est affichée sur plusieurs appareils/dashboards en parallèle, le backend peut recevoir plusieurs signaux par minute : il lui appartient de les dédupliquer (par exemple en ignorant tout heartbeat reçu moins de 60 secondes après le précédent, avec une tolérance de 5% — un signal reçu à 58 secondes n'est donc pas ignoré).
- Si le service `idf_mobilite_assistant.refresh` n'est pas disponible (intégration compagnon absente ou trop ancienne), la carte continue de fonctionner normalement sans envoyer de heartbeat.

Ce mécanisme nécessite une version compatible de l'intégration [idf-mobilite-assistant](https://github.com/yyrkoon94/idf-mobilite-assistant) exposant ce service (option « Polling en arrière-plan » à désactiver côté backend pour en bénéficier) et pilotant son polling en conséquence.

## Crédits

Carte inspirée du travail de [Lesensei](https://github.com/lesensei) sur [idfm-card](https://github.com/lesensei/idfm-card) et de [yyrkoon94](https://github.com/yyrkoon94/lovelace-idf-mobilite).
