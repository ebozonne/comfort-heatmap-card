[![Marketplace](https://img.shields.io/badge/Marketplace-custom-orange.svg)](https://www.home-assistant.io/integrations/marketplace/)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)

# Comfort Heatmap Card

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

A Home Assistant card that shows a temperature sensor as a heatmap: one row per day, one column per hour, colored by the hourly mean temperature. At a glance you see when a room is cold, when the heating starts, and how the nights go.

![Comfort Heatmap Card](images/card.png)

## ✨ Features

* **A color scale made for felt temperature**: unlike a plain blue-to-red gradient, frost stays readable (grey and lilac below 0 °C), and the scale is richest where comfort is played out, between 10 and 30 °C: cool blues, a green to cream band around 17-20 °C, then orange and red as it gets too warm.
* **Comfort at a glance**: room name and current temperature with a comfort emoji (🥶 🧣 😄 😎 🥵).
* **Two layouts**: days as rows, or days as columns.
* **Color bar**: with the heatmap, alone (one legend for several cards), or hidden.
* **Visual editor**: every option can be set from the card editor, no YAML needed.

<!-- ha-marketplace:exclude-start -->

## 📥 Installation

**In one click**, from the Marketplace (formerly HACS) of Home Assistant:

[![Open your Home Assistant instance and open a repository in the Marketplace.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=ebozonne&repository=comfort-heatmap-card&category=plugin)

**Install**, then reload the page (Ctrl+F5, or clear the app cache in the Companion app).

**From the menus:**

1. **Settings → Marketplace → Add from link** (a GitHub connection is required).
2. Paste `https://github.com/ebozonne/comfort-heatmap-card`, then **Add**.
3. Open **Comfort Heatmap Card**, then **Install**.
4. Reload the page.

Before Home Assistant 2026.11, in HACS: ⋮ → **Custom repositories**, type **Dashboard**, **Download**, then reload the page.

**Manually:** copy `dist/comfort-heatmap-card.js` to `/config/www/`, then **Settings → Dashboards → ⋮ → Resources → Add resource**: URL `/local/comfort-heatmap-card.js`, type **JavaScript module**.

<!-- ha-marketplace:exclude-end -->

> [!NOTE]
> The sensor needs long-term statistics: `state_class: measurement`, as most temperature sensors have.

## ⚙️ Card configuration

Add a card from the dashboard (**Add card → Comfort Heatmap Card**) and set it in the visual editor, or use YAML:

![Visual editor](images/card-config.png)

```yaml
type: custom:comfort-heatmap-card
entity: sensor.kitchen_temperature
title: 🥐 Kitchen
display: both
grid_options:
  columns: full
```

| Parameter | Example | Description |
| --- | --- | --- |
| `entity:` | `sensor.kitchen_temperature` | **REQUIRED**: temperature sensor with long-term statistics |
| `title:` | `🥐 Kitchen` | **OPTIONAL**: title on the card (Default: sensor name) |
| `display:` | `both` | **OPTIONAL**: `heatmap`, `legend` (color bar alone, no `entity` needed) or `both` (Default: heatmap) |
| `orientation:` | `vertical` | **OPTIONAL**: `horizontal` (days as rows) or `vertical` (days as columns) (Default: horizontal) |
| `days:` | `30` | **OPTIONAL**: number of days, 1 to 90 (Default: 30) |
| `height:` | `200` | **OPTIONAL**: heatmap height in pixels (Default: 200) |
| `night_veil:` | `true` | **OPTIONAL**: shade the nights (Default: true) |
| `time_zone:` | `server` | **OPTIONAL**: `server` = Home Assistant time zone, `browser` = device time zone (Default: server) |
| `colors:` | `vivid` | **OPTIONAL**: `comfort` (soft colors), `vivid` (same hues, saturated) or your own scale, see below (Default: comfort) |

## 🌡️ Color scale

From −10 °C to 42 °C: dark grey and lilac for frost, white around 3 °C, blues up to 15 °C, green around 17 °C, cream at 20 °C, orange at 25 °C, red at 30 °C, brown then black for extreme heat.

The `vivid` scale keeps the same hues, saturated: purple for frost, bright blues, green, yellow at 20 °C, orange, then red.

**Your own scale (YAML only):**

```yaml
type: custom:comfort-heatmap-card
entity: sensor.kitchen_temperature
display: both
colors:
  15: '#1e6fe0'
  19: '#22b573'
  22: '#ffd60a'
  28: '#e8261c'
```

One line per temperature (°C), two or more, any order; colors blend in between and stay fixed beyond both ends. Keep the quotes: without them, YAML reads `#` as a comment. Color names (`'orange'`) work too. The color bar follows your scale.

Comfort emoji: 🥶 below 18 °C, 🧣 below 20 °C, 😄 below 25 °C, 😎 below 28 °C, 🥵 above.

## 📝 Notes

* **Local time**: days and hours follow the time zone of your Home Assistant installation, so the heatmap matches your clocks at home even when you look at it from abroad (`time_zone: browser` to use the device time zone instead). Statistics are stored in UTC and converted hour by hour; on the night clocks go back, the repeated hour is averaged, and on the night clocks go forward, the missing hour stays empty.
* **Night veil**: nights are shaded from the sun position at your home (location of your Home Assistant), with a smooth twilight.
* **Themes**: texts over the colors switch between dark and light to stay readable on any theme; axis labels follow your dashboard theme (dark or light).

## 📄 License

MIT, see [LICENSE](LICENSE).
