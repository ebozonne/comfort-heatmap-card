[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Statut](https://img.shields.io/badge/statut-b%C3%AAta-yellow.svg)

# Comfort Heatmap Card

**Lire dans une autre langue :** [Français](README.fr.md) | [English](README.md)

Une carte Home Assistant qui affiche un capteur de température en carte de chaleur : une ligne par jour, une colonne par heure, colorée selon la température moyenne de l'heure. D'un coup d'œil, on voit quand une pièce a froid, quand le chauffage démarre et comment se passent les nuits.

## ✨ Fonctionnalités

* **Heure locale de votre Home Assistant** : les jours et les heures suivent le fuseau horaire de votre installation, même quand vous consultez le tableau de bord depuis l'étranger (option pour prendre le fuseau de l'appareil).
* **Voile de nuit** : les nuits sont assombries d'après la position du soleil chez vous, avec un crépuscule progressif.
* **Jours nets** : chaque jour est une ligne franche ; les valeurs sont fondues le long des heures seulement, jamais d'un jour à l'autre.
* **En direct** : l'heure en cours affiche la valeur actuelle ; la carte se rafraîchit seule.
* **Confort d'un coup d'œil** : nom de la pièce et température actuelle avec un emoji de confort (🥶 🧣 😄 😎 🥵), en bas à gauche.
* **Repères jour et nuit** : lune et soleil grisés au-dessus de la carte, placés d'après le lever, le midi solaire et le coucher du jour.
* **Barre de couleurs** : avec la carte, seule (une légende pour plusieurs cartes) ou masquée ; valeurs écrites dans la barre.
* **Deux dispositions** : jours en lignes ou jours en colonnes.
* **Éditeur visuel** : toutes les options se règlent depuis l'éditeur de carte, sans YAML.
* **Lisible avec tous les thèmes** : les textes posés sur les couleurs passent seuls du sombre au clair.
* **Compacte** : la carte de chaleur occupe toute la carte, jours à droite et heures en bas.
* **Sans dépendance** : un seul fichier JavaScript, aucune bibliothèque de graphiques.
* **Mode sombre/clair** : le texte suit le thème du tableau de bord.

## 🎬 Démo

Téléchargez [demo.html](demo.html) avec le dossier `dist` et ouvrez-le dans un navigateur : données simulées, choix du fuseau horaire (Paris, Auckland, New York) et du thème. Pas besoin de Home Assistant.

## 📥 Installation via HACS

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

```yaml
type: custom:comfort-heatmap-card
entity: sensor.cuisine_temperature
title: 🥐 Cuisine
grid_options:
  columns: full
```

| Paramètre | Exemple | Description |
| --- | --- | --- |
| `entity:` | `sensor.cuisine_temperature` | **REQUIS** : capteur de température avec statistiques à long terme |
| `title:` | `🥐 Cuisine` | **FACULTATIF** : titre sur la carte (défaut : nom du capteur) |
| `days:` | `30` | **FACULTATIF** : nombre de jours (lignes), de 1 à 90 (défaut : 30) |
| `height:` | `200` | **FACULTATIF** : hauteur de la carte de chaleur en pixels (défaut : 200) |
| `orientation:` | `vertical` | **FACULTATIF** : `horizontal` (jours en lignes) ou `vertical` (jours en colonnes, heures de haut en bas) (défaut : horizontal) |
| `night_veil:` | `true` | **FACULTATIF** : assombrir les nuits (défaut : true) |
| `display:` | `both` | **FACULTATIF** : `heatmap`, `legend` (barre de couleurs seule, sans `entity`) ou `both` (défaut : heatmap) |
| `time_zone:` | `server` | **FACULTATIF** : `server` = fuseau de Home Assistant, `browser` = fuseau de l'appareil (défaut : server) |

## 🌡️ Échelle de couleurs

De −10 °C à 42 °C : gris foncé et lilas pour le gel, blanc vers 3 °C, bleus jusqu'à 15 °C, vert vers 17 °C, crème à 20 °C, orange à 25 °C, rouge à 30 °C, brun puis noir pour les fortes chaleurs.

Emoji de confort : 🥶 sous 18 °C, 🧣 sous 20 °C, 😄 sous 25 °C, 😎 sous 28 °C, 🥵 au-delà.

## 🕒 Gestion de l'heure

Home Assistant enregistre les statistiques en UTC. La carte convertit chaque heure dans le fuseau de votre installation Home Assistant : la carte de chaleur correspond aux horloges de la maison, quel que soit le fuseau du téléphone ou de l'ordinateur utilisé. La nuit du passage à l'heure d'hiver, l'heure répétée est moyennée ; la nuit du passage à l'heure d'été, l'heure manquante reste vide.

## 📄 Licence

MIT, voir [LICENSE](LICENSE).
