[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Statut](https://img.shields.io/badge/statut-b%C3%AAta-yellow.svg)

# Comfort Heatmap Card

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

Une carte Home Assistant qui affiche un capteur de température en carte de chaleur : une ligne par jour, une colonne par heure, colorée selon la température moyenne de l'heure. D'un coup d'œil, on voit quand une pièce a froid, quand le chauffage démarre et comment se passent les nuits.

![Comfort Heatmap Card](images/card.png)

## ✨ Fonctionnalités

* **Une échelle de couleurs pensée pour la température ressentie** : contrairement à un simple dégradé du bleu au rouge, le gel reste lisible (gris et lilas sous 0 °C), et l'échelle est la plus riche là où se joue le confort, entre 10 et 30 °C : bleus frais, une bande du vert au crème vers 17-20 °C, puis orange et rouge quand il fait trop chaud.
* **Confort d'un coup d'œil** : nom de la pièce et température actuelle avec un emoji de confort (🥶 🧣 😄 😎 🥵).
* **Deux dispositions** : jours en lignes ou jours en colonnes.
* **Barre de couleurs** : avec la carte, seule (une légende pour plusieurs cartes) ou masquée.
* **Éditeur visuel** : toutes les options se règlent depuis l'éditeur de carte, sans YAML.

## 📥 Installation via HACS

**En un clic :**

[![Ouvrir votre instance Home Assistant et ouvrir un dépôt dans HACS.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=ebozonne&repository=comfort-heatmap-card&category=plugin)

Téléchargez **Comfort Heatmap Card**, puis rechargez la page (Ctrl+F5, ou videz le cache dans l'application Companion).

**À la main dans HACS :**

1. Ouvrez **HACS** dans Home Assistant.
2. Menu en haut à droite (les trois petits points) → **Dépôts personnalisés**.
3. Ajoutez l'URL de ce dépôt : `https://github.com/ebozonne/comfort-heatmap-card`, type **Tableau de bord**.
4. Cherchez **Comfort Heatmap Card** dans HACS et cliquez sur **Télécharger**.
5. Rechargez la page (Ctrl+F5, ou videz le cache dans l'application Companion).

> [!NOTE]
> Tant que la carte est en bêta, activez les pré-versions de ce dépôt dans HACS pour voir les versions bêta.

**À la main :** copiez `dist/comfort-heatmap-card.js` dans `/config/www/`, puis **Paramètres → Tableaux de bord → ⋮ → Ressources → Ajouter une ressource** : URL `/local/comfort-heatmap-card.js`, type **Module JavaScript**.

> [!NOTE]
> Le capteur doit avoir des statistiques à long terme : `state_class: measurement`, comme la plupart des capteurs de température.

## ⚙️ Configuration de la carte

Ajoutez une carte depuis le tableau de bord (**Ajouter une carte → Comfort Heatmap Card**) et réglez-la dans l'éditeur visuel, ou en YAML :

![Éditeur visuel](images/card-config.png)

```yaml
type: custom:comfort-heatmap-card
entity: sensor.cuisine_temperature
title: 🥐 Cuisine
display: both
grid_options:
  columns: full
```

| Paramètre | Exemple | Description |
| --- | --- | --- |
| `entity:` | `sensor.cuisine_temperature` | **REQUIS** : capteur de température avec statistiques à long terme |
| `title:` | `🥐 Cuisine` | **FACULTATIF** : titre sur la carte (défaut : nom du capteur) |
| `display:` | `both` | **FACULTATIF** : `heatmap`, `legend` (barre de couleurs seule, sans `entity`) ou `both` (défaut : heatmap) |
| `orientation:` | `vertical` | **FACULTATIF** : `horizontal` (jours en lignes) ou `vertical` (jours en colonnes) (défaut : horizontal) |
| `days:` | `30` | **FACULTATIF** : nombre de jours, de 1 à 90 (défaut : 30) |
| `height:` | `200` | **FACULTATIF** : hauteur de la carte de chaleur en pixels (défaut : 200) |
| `night_veil:` | `true` | **FACULTATIF** : assombrir les nuits (défaut : true) |
| `time_zone:` | `server` | **FACULTATIF** : `server` = fuseau de Home Assistant, `browser` = fuseau de l'appareil (défaut : server) |
| `colors:` | `vivid` | **FACULTATIF** : `comfort` (couleurs douces), `vivid` (mêmes teintes, saturées) ou votre propre échelle, voir plus bas (défaut : comfort) |

## 🌡️ Échelle de couleurs

De −10 °C à 42 °C : gris foncé et lilas pour le gel, blanc vers 3 °C, bleus jusqu'à 15 °C, vert vers 17 °C, crème à 20 °C, orange à 25 °C, rouge à 30 °C, brun puis noir pour les fortes chaleurs.

L'échelle `vivid` garde les mêmes teintes, saturées : violet pour le gel, bleus vifs, vert, jaune à 20 °C, orange, puis rouge.

**Votre propre échelle (en YAML seulement) :**

```yaml
type: custom:comfort-heatmap-card
entity: sensor.cuisine_temperature
display: both
colors:
  15: '#1e6fe0'
  19: '#22b573'
  22: '#ffd60a'
  28: '#e8261c'
```

Une ligne par température (°C), au moins deux, dans n'importe quel ordre ; les couleurs se fondent entre elles et restent fixes au-delà des deux extrêmes. Gardez les guillemets : sans eux, YAML lit `#` comme un commentaire. Les noms de couleurs en anglais (`'orange'`) marchent aussi. La barre de couleurs suit votre échelle.

Emoji de confort : 🥶 sous 18 °C, 🧣 sous 20 °C, 😄 sous 25 °C, 😎 sous 28 °C, 🥵 au-delà.

## 📝 Notes

* **Heure locale** : les jours et les heures suivent le fuseau horaire de votre installation Home Assistant ; la carte correspond donc aux horloges de la maison, même consultée depuis l'étranger (`time_zone: browser` pour prendre le fuseau de l'appareil). Les statistiques sont enregistrées en UTC et converties heure par heure ; la nuit du passage à l'heure d'hiver, l'heure répétée est moyennée, et la nuit du passage à l'heure d'été, l'heure manquante reste vide.
* **Voile de nuit** : les nuits sont assombries d'après la position du soleil chez vous (emplacement de votre Home Assistant), avec un crépuscule progressif.
* **Thèmes** : les textes posés sur les couleurs passent du sombre au clair pour rester lisibles avec tous les thèmes ; les axes suivent le thème du tableau de bord (sombre ou clair).

## 📄 Licence

MIT, voir [LICENSE](LICENSE).
