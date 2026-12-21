[![hacs_badge](https://img.shields.io/badge/HACS-Custom-orange.svg)](https://github.com/hacs/integration)
![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2026.2%2B-41BDF5.svg)
![Status](https://img.shields.io/badge/status-beta-yellow.svg)

# Comfort Heatmap Card

**Read this in other languages:** [Français](README.fr.md) | [English](README.md)

A Home Assistant card that shows a temperature sensor as a heatmap: one row per day, one column per hour, coloured by the hourly mean temperature. At a glance you see when a room is cold, when the heating starts, and how the nights go.

## ✨ Features

* **Local time of your Home Assistant**: days and hours follow the time zone of your Home Assistant installation, even when you look at the dashboard from abroad (option to use the device time zone instead).
* **Night veil**: nights are shaded from the sun position at your home, with a smooth twilight.
* **Sharp days**: each day is a clean row; values are blended along the hours only, never between days.
* **Live**: the current hour shows the current value; the card refreshes on its own.
* **Comfort at a glance**: room name and current temperature with a comfort emoji (🥶 🧣 😄 😎 🥵), bottom left.
* **Day and night marks**: grey moon and sun above the heatmap, placed from today's sunrise, noon and sunset.
* **Colour bar**: shown with the heatmap, alone (one legend for several cards), or hidden; values written inside the bar.
* **Two layouts**: days as rows, or days as columns.
* **Visual editor**: every option can be set from the card editor, no YAML needed.
* **Readable on any theme**: texts over the colours switch between dark and light automatically.
* **Compact**: the heatmap fills the card, with day labels on the right and hours at the bottom.
* **No dependency**: a single JavaScript file, no chart library.
* **Dark/Light mode**: text follows your dashboard theme.

## 🎬 Demo

Download [demo.html](demo.html) with the `dist` folder and open it in a browser: simulated data, with a choice of time zone (Paris, Auckland, New York) and theme. No Home Assistant needed.

## 📥 Installation via HACS

1. Open **HACS** in Home Assistant.
2. Top-right menu (three dots) → **Custom repositories**.
3. Add the URL of this repository: `https://github.com/ebozonne/comfort-heatmap-card`, type **Dashboard**.
4. Search for **Comfort Heatmap Card** in HACS and click **Download**.
5. Reload the page (Ctrl+F5, or clear the app cache in the Companion app).

> [!NOTE]
> While the card is in beta, enable the pre-releases for this repository in HACS to see the beta versions.

**Manually:** copy `dist/comfort-heatmap-card.js` to `/config/www/`, then **Settings → Dashboards → ⋮ → Resources → Add resource**: URL `/local/comfort-heatmap-card.js`, type **JavaScript module**.

> [!NOTE]
> The sensor needs long-term statistics: `state_class: measurement`, as most temperature sensors have.

## ⚙️ Card configuration

```yaml
type: custom:comfort-heatmap-card
entity: sensor.kitchen_temperature
title: 🥐 Kitchen
grid_options:
  columns: full
```

| Parameter | Example | Description |
| --- | --- | --- |
| `entity:` | `sensor.kitchen_temperature` | **REQUIRED**: temperature sensor with long-term statistics |
| `title:` | `🥐 Kitchen` | **OPTIONAL**: title on the card (Default: sensor name) |
| `days:` | `30` | **OPTIONAL**: number of days (rows), 1 to 90 (Default: 30) |
| `height:` | `200` | **OPTIONAL**: heatmap height in pixels (Default: 200) |
| `orientation:` | `vertical` | **OPTIONAL**: `horizontal` (days as rows) or `vertical` (days as columns, hours from top to bottom) (Default: horizontal) |
| `night_veil:` | `true` | **OPTIONAL**: shade the nights (Default: true) |
| `display:` | `both` | **OPTIONAL**: `heatmap`, `legend` (colour bar alone, no `entity` needed) or `both` (Default: heatmap) |
| `time_zone:` | `server` | **OPTIONAL**: `server` = Home Assistant time zone, `browser` = device time zone (Default: server) |

## 🌡️ Colour scale

From −10 °C to 42 °C: dark grey and lilac for frost, white around 3 °C, blues up to 15 °C, green around 17 °C, cream at 20 °C, orange at 25 °C, red at 30 °C, brown then black for extreme heat.

Comfort emoji: 🥶 below 18 °C, 🧣 below 20 °C, 😄 below 25 °C, 😎 below 28 °C, 🥵 above.

## 🕒 How the time is handled

Home Assistant stores statistics in UTC. The card converts each hour to the time zone of your Home Assistant installation, so the heatmap matches your clocks at home, whatever the time zone of the phone or computer you use. On the night clocks go back, the repeated hour is averaged; on the night clocks go forward, the missing hour stays empty.

## 📄 License

MIT, see [LICENSE](LICENSE).
