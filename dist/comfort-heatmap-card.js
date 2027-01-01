/**
 * Comfort Heatmap Card — self-contained Lovelace card (no Plotly, no library).
 *
 * Days × time of day, colour = hourly mean temperature (long-term statistics).
 * Days and hours are in the Home Assistant time zone (hass.config.time_zone),
 * whatever the browser's time zone. Days are flat (no blending between days);
 * values are interpolated along the hours only. A night veil follows the sun.
 *
 * type: custom:comfort-heatmap-card
 * entity: sensor.cuisine_temperature   # required unless display: legend
 * title: 🥐 cuisine                     # optional (default: friendly name)
 * days: 30                              # optional, 1-90 (default 30)
 * height: 200                           # optional, heatmap height in px (default 200)
 * orientation: horizontal               # optional: horizontal (days = rows) | vertical (days = columns)
 * display: heatmap                      # optional: heatmap | legend | both
 * night_veil: true                      # optional, sun-based shading (default true)
 * time_zone: server                     # optional: server (default) | browser
 * colors: comfort                       # optional: comfort (default) | vivid | your own scale:
 *   10: '#1e6fe0'                       #   temperature: 'color', two or more, quotes needed
 *   25: 'orange'
 */

const CHC_VERSION = '0.2.1';
console.info(`%c COMFORT-HEATMAP-CARD %c ${CHC_VERSION} `, 'color:#fff;background:#e57373;font-weight:700', 'color:#e57373;background:#fff');

// Temperature color scales (°C).
const CHC_SCALES = {
  comfort: { // same stops as the former Plotly card
    '-10': '#1a1a1a', '-2.98': '#dcd0ff', 3: '#ffffff', 10.02: '#c1e8ff', 15.01: '#8eb9f5', 16.99: '#a1d6b2',
    20: '#fef3c7', 25: '#ffb38a', 29.99: '#e57373', 34.98: '#5e271a', 42: '#000000',
  },
  vivid: { // same hues, saturated
    '-10': '#2b1055', '-3': '#7b5cff', 3: '#d8ecff', 10: '#38b6ff', 15: '#1e6fe0', 17: '#22b573',
    20: '#ffd60a', 25: '#ff8c1a', 30: '#e8261c', 35: '#8e1b10', 42: '#2a0a05',
  },
};
/** `colors` option (scale name or {temperature: color}) -> [[t, [r, g, b]], …] sorted by temperature. */
const chcStops = (colors) => {
  const fail = (why) => { throw new Error(`comfort-heatmap-card: "colors": ${why}`); };
  const scale = typeof colors === 'string' ? Object.hasOwn(CHC_SCALES, colors) && CHC_SCALES[colors] : colors;
  if (!scale || typeof scale !== 'object' || Array.isArray(scale)) fail("must be comfort, vivid or a list of temperature: 'color'");
  const ctx = document.createElement('canvas').getContext('2d');
  const stops = Object.entries(scale).map(([key, color]) => {
    const t = Number(key);
    if (!key.trim() || !Number.isFinite(t)) fail(`"${key}" is not a temperature`);
    if (color == null) fail(`has no color at ${key} (put it in quotes: '#ff8c1a')`);
    ctx.fillStyle = '#000000'; ctx.fillStyle = color; const hex = ctx.fillStyle;
    ctx.fillStyle = '#ffffff'; ctx.fillStyle = color; // an unknown color leaves the previous one
    if (hex !== ctx.fillStyle || !/^#[0-9a-f]{6}$/.test(hex)) fail(`"${color}" at ${key} is not a plain color`);
    return [t, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))];
  }).sort((a, b) => a[0] - b[0]);
  if (stops.length < 2 || stops.some(([t], i) => i && t === stops[i - 1][0])) fail('needs two or more different temperatures');
  return stops;
};

const CHC_COMFORT = [[18, '🥶'], [20, '🧣'], [25, '😄'], [28, '😎'], [Infinity, '🥵']];
const CHC_VEIL_MAX = 0.28;  // darkest night veil (alpha): light, so the colors stay readable at night
const CHC_VEIL_DAY = 3;     // sun elevation (°) above which there is no veil
const CHC_VEIL_NIGHT = -12; // sun elevation (°) below which the veil is full
const CHC_REFRESH_MS = 10 * 60 * 1000;
const CHC_LEGEND_H = 18;    // colour bar height (px), numbers inside
const CHC_DEFAULTS = { days: 30, height: 200, orientation: 'horizontal', display: 'heatmap', night_veil: true, time_zone: 'server', colors: 'comfort' };

const chcColor = (stops, t) => {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    const [t1, c1] = stops[i];
    if (t <= t1) {
      const [t0, c0] = stops[i - 1];
      const f = (t - t0) / (t1 - t0);
      return c0.map((v, k) => v + (c1[k] - v) * f);
    }
  }
  return stops[stops.length - 1][1];
};
/** Relative luminance (0-1) of an [r, g, b] colour. */
const chcLum = ([r, g, b]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
/** Readable text on a background: dark on light colours, light on dark ones. */
const chcInk = (lum) => (lum > 0.55
  ? { color: '#1b1b1b', halo: 'rgba(255,255,255,.55)' }
  : { color: '#ffffff', halo: 'rgba(0,0,0,.6)' });

/** Sun elevation (degrees) at a given time and place (NOAA-style approximation). */
const chcSunElevation = (ms, lat, lon) => {
  const rad = Math.PI / 180;
  const d = ms / 86400000 + 2440587.5 - 2451545.0;
  const g = ((357.529 + 0.98560028 * d) % 360) * rad;
  const q = (280.459 + 0.98564736 * d) % 360;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
  const e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const ha = (gmst * 15 + lon - ra) * rad;
  return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
};
const chcVeil = (elev) => {
  const f = Math.min(1, Math.max(0, (CHC_VEIL_DAY - elev) / (CHC_VEIL_DAY - CHC_VEIL_NIGHT)));
  return CHC_VEIL_MAX * f * f * (3 - 2 * f); // smoothstep
};

// Editor texts (fallback English)
const CHC_I18N = {
  en: {
    entity: 'Temperature sensor', title: 'Title', display: 'Display', orientation: 'Orientation', days: 'Days',
    height: 'Height', night_veil: 'Night veil', time_zone: 'Time zone', colors: 'Colors',
    heatmap: 'Heatmap', legend: 'Color bar only', both: 'Heatmap + color bar',
    horizontal: 'Days as rows', vertical: 'Days as columns',
    server: 'Home Assistant time zone', browser: 'Device time zone',
    comfort: 'Comfort (soft)', vivid: 'Vivid',
  },
  fr: {
    entity: 'Capteur de température', title: 'Titre', display: 'Affichage', orientation: 'Orientation', days: 'Jours',
    height: 'Hauteur', night_veil: 'Voile de nuit', time_zone: 'Fuseau horaire', colors: 'Couleurs',
    heatmap: 'Carte de chaleur', legend: 'Barre de couleurs seule', both: 'Carte + barre de couleurs',
    horizontal: 'Jours en lignes', vertical: 'Jours en colonnes',
    server: 'Fuseau de Home Assistant', browser: "Fuseau de l'appareil",
    comfort: 'Confort (doux)', vivid: 'Vives',
  },
};
const chcT = (hass, key) => {
  const lang = String(hass?.locale?.language || hass?.language || 'en').split('-')[0];
  return (CHC_I18N[lang] || CHC_I18N.en)[key] ?? CHC_I18N.en[key] ?? key;
};

class ComfortHeatmapCard extends HTMLElement {
  setConfig(config) {
    const c = { ...CHC_DEFAULTS, ...config };
    if (!['heatmap', 'legend', 'both'].includes(c.display)) throw new Error('comfort-heatmap-card: "display" must be heatmap, legend or both');
    if (!['horizontal', 'vertical'].includes(c.orientation)) throw new Error('comfort-heatmap-card: "orientation" must be horizontal or vertical');
    if (!c.entity && c.display !== 'legend') throw new Error('comfort-heatmap-card: "entity" is required');
    c.days = Math.max(1, Math.min(90, Number(c.days) || 30));
    c.height = Math.max(60, Number(c.height) || 200);
    this._stops = chcStops(c.colors);
    const dataChanged = !this._config || this._config.entity !== c.entity || this._config.days !== c.days;
    this._config = c;
    if (c.display === 'legend') this._stats = [];
    else if (dataChanged) { this._stats = null; this._fetchedAt = 0; }
    if (this._root) {
      if (dataChanged && c.display !== 'legend' && this._hass) this._fetch();
      this._updateStatus();
      this._draw();
    }
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._root) this._build();
    const needData = this._config.display !== 'legend';
    if (needData && (first || !this._stats || Date.now() - this._fetchedAt > CHC_REFRESH_MS || this._hourChanged())) this._fetch();
    this._updateStatus();
    if (!needData && first) this._draw();
  }

  getCardSize() {
    const c = this._config || CHC_DEFAULTS;
    return Math.max(1, Math.ceil(((c.display === 'legend' ? 0 : c.height) + (c.display === 'heatmap' ? 0 : CHC_LEGEND_H + 4)) / 50));
  }
  static getConfigElement() { return document.createElement('comfort-heatmap-card-editor'); }
  static getStubConfig(hass) {
    const e = Object.keys(hass?.states || {}).find((id) => id.startsWith('sensor.') && hass.states[id].attributes?.device_class === 'temperature');
    return { entity: e || 'sensor.temperature' };
  }

  connectedCallback() { if (this._root && this._ro) this._ro.observe(this._root); }
  disconnectedCallback() { this._ro?.disconnect(); }

  // ── Time zone helpers (HA server time zone by default, never hard-coded) ──
  _tz() {
    return this._config.time_zone === 'browser'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : (this._hass?.config?.time_zone || Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  _local(ms) {
    const tz = this._tz();
    if (!this._fmt || this._fmtTz !== tz) {
      this._fmtTz = tz;
      this._fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      });
    }
    const p = Object.fromEntries(this._fmt.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    return { key: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24, minute: Number(p.minute) };
  }
  _offset(ms) {
    const l = this._local(ms);
    const [y, m, d] = l.key.split('-').map(Number);
    return Date.UTC(y, m - 1, d, l.hour, l.minute) - Math.floor(ms / 60000) * 60000;
  }
  /** UTC instant of local midnight for a YYYY-MM-DD key. */
  _midnight(key) {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d) - this._offset(Date.UTC(y, m - 1, d, 12));
  }
  _hourChanged() {
    const h = this._local(Date.now()).hour;
    const changed = this._lastHour !== undefined && h !== this._lastHour;
    this._lastHour = h;
    return changed;
  }

  // ── Data: hourly mean statistics ─────────────────────────────────────
  async _fetch() {
    if (this._busy || !this._hass || this._config.display === 'legend') return;
    this._busy = true;
    this._fetchedAt = Date.now();
    const entity = this._config.entity;
    try {
      const res = await this._hass.callWS({
        type: 'recorder/statistics_during_period',
        start_time: new Date(Date.now() - (this._config.days + 1) * 86400000).toISOString(),
        statistic_ids: [entity],
        period: 'hour',
        types: ['mean'],
      });
      if (entity === this._config.entity) this._stats = res?.[entity] || [];
    } catch (err) {
      console.warn('comfort-heatmap-card: statistics unavailable', err);
      this._stats = [];
    } finally {
      this._busy = false;
    }
    this._draw();
  }

  /** Days: [{key, label, short, values[24]}], oldest first, last = today (local). */
  _days() {
    const n = this._config.days;
    const today = this._local(Date.now());
    const [ty, tm, td] = today.key.split('-').map(Number);
    const lang = this._hass?.locale?.language || this._hass?.language || 'en';
    const wd = new Intl.DateTimeFormat(lang, { weekday: 'short', timeZone: 'UTC' });
    const days = [];
    const byKey = {};
    for (let i = n - 1; i >= 0; i--) {
      const dt = new Date(Date.UTC(ty, tm - 1, td - i, 12));
      const key = dt.toISOString().slice(0, 10);
      const short = `${key.slice(8, 10)}/${key.slice(5, 7)}`;
      const day = { key, short, label: `${wd.format(dt).replace('.', '')} ${short}`, sum: new Array(24).fill(0), cnt: new Array(24).fill(0) };
      days.push(day);
      byKey[key] = day;
    }
    for (const s of this._stats || []) {
      const ms = typeof s.start === 'number' ? s.start : Date.parse(s.start);
      if (s.mean == null || Number.isNaN(ms)) continue;
      const l = this._local(ms);
      const day = byKey[l.key];
      if (!day) continue;
      day.sum[l.hour] += s.mean; // DST fall back: the repeated hour is averaged
      day.cnt[l.hour] += 1;
    }
    for (const d of days) d.values = d.sum.map((v, h) => (d.cnt[h] ? v / d.cnt[h] : null));
    const cur = parseFloat(this._hass?.states?.[this._config.entity]?.state);
    const last = days[days.length - 1];
    if (last && Number.isFinite(cur) && last.values[today.hour] == null) last.values[today.hour] = cur;
    return days;
  }

  // ── Rendering ─────────────────────────────────────────────────────────
  _build() {
    const shadow = this.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        :host { display: block; }
        ha-card { padding: 0; overflow: hidden; position: relative; }
        .wrap { position: relative; width: 100%; }
        canvas { display: block; width: 100%; }
        .label { position: absolute; left: 6px; display: flex; flex-direction: column; line-height: 1.15;
                 font-weight: 700; pointer-events: none; white-space: nowrap; }
        .label .name { font-size: 11px; }
        .label .temp { font-size: 16px; }
        .sky { position: absolute; pointer-events: none; }
        .sky span { position: absolute; font-size: 12px; line-height: 1; filter: grayscale(1); opacity: .75; }
        .sky.h span { top: 1px; transform: translateX(-50%); }
        .sky.v span { right: 2px; transform: translateY(-50%); }
        .tip { position: absolute; display: none; pointer-events: none; background: var(--card-background-color, #fff);
               color: var(--primary-text-color); border: 1px solid var(--divider-color); border-radius: 4px;
               padding: 2px 6px; font-size: 11px; white-space: nowrap; z-index: 1; }
      </style>
      <ha-card><div class="wrap">
        <canvas></canvas>
        <div class="sky"></div>
        <div class="label"><span class="name"></span><span class="temp"></span></div>
        <div class="tip"></div>
      </div></ha-card>`;
    this._root = shadow.querySelector('.wrap');
    this._canvas = shadow.querySelector('canvas');
    this._label = shadow.querySelector('.label');
    this._name = shadow.querySelector('.name');
    this._temp = shadow.querySelector('.temp');
    this._sky = shadow.querySelector('.sky');
    this._tip = shadow.querySelector('.tip');
    this._canvas.addEventListener('mousemove', (e) => this._hover(e));
    this._canvas.addEventListener('mouseleave', () => { this._tip.style.display = 'none'; });
    this._ro = new ResizeObserver(() => this._draw());
    this._ro.observe(this._root);
  }

  _updateStatus() {
    if (!this._label) return;
    const legendOnly = this._config.display === 'legend';
    this._label.style.display = legendOnly ? 'none' : '';
    if (legendOnly) return;
    const st = this._hass?.states?.[this._config.entity];
    const t = parseFloat(st?.state);
    this._name.textContent = this._config.title ?? st?.attributes?.friendly_name ?? this._config.entity;
    this._temp.textContent = Number.isFinite(t) ? `${CHC_COMFORT.find(([max]) => t < max)[1]} ${t.toFixed(1)}°C` : '';
  }

  /** Grey moon / sun / moon marks from today's real sun times (fixed marks without a location). */
  _sunMarks(midUtc, lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return [[1, '🌙'], [13.4, '☀️'], [22.5, '🌙']];
    let rise = null, set = null, noon = 12, best = -91, prev = null;
    for (let m = 0; m <= 1440; m += 5) {
      const e = chcSunElevation(midUtc + m * 60000, lat, lon);
      if (e > best) { best = e; noon = m / 60; }
      if (prev !== null && prev < -0.833 && e >= -0.833 && rise === null) rise = m / 60;
      if (prev !== null && prev >= -0.833 && e < -0.833) set = m / 60;
      prev = e;
    }
    if (best < -0.833) return [[12, '🌙']];                 // polar night
    if (rise === null && set === null) return [[noon, '☀️']]; // midnight sun
    const marks = [[noon, '☀️']];
    if (rise !== null && rise > 1.5) marks.push([rise / 2, '🌙']);
    if (set !== null && set < 22.5) marks.push([(set + 24) / 2, '🌙']);
    return marks;
  }

  /** Colour bar with the numbers inside (ink adapted to the colour under each number). */
  _drawLegend(ctx, dpr, y0, plotW, text) {
    const stops = this._stops, t0 = stops[0][0], t1 = stops[stops.length - 1][0];
    const barY = y0 + 2, barH = CHC_LEGEND_H;
    const pw = Math.round(plotW * dpr), ph = Math.round(barH * dpr);
    const img = ctx.createImageData(pw, ph);
    for (let x = 0; x < pw; x++) {
      const [r, g, b] = chcColor(stops, t0 + ((x + 0.5) / pw) * (t1 - t0));
      for (let y = 0; y < ph; y++) img.data.set([r, g, b, 255], (y * pw + x) * 4);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(img, 0, Math.round(barY * dpr));
    ctx.scale(dpr, dpr);
    ctx.font = `600 10px ${this._fontFamily()}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const step = [0.5, 1, 2, 5, 10, 20, 50, 100].find((d) => (t1 - t0) / d <= 7) || 200;
    for (let t = Math.ceil(t0 / step) * step; t <= t1; t += step) {
      const x = Math.min(plotW - 9, Math.max(9, ((t - t0) / (t1 - t0)) * plotW));
      ctx.fillStyle = chcInk(chcLum(chcColor(stops, t))).color;
      ctx.fillText(`${t}`, x, barY + barH / 2 + 0.5);
    }
    ctx.fillStyle = text;
    ctx.textAlign = 'left';
    ctx.fillText('°C', plotW + 4, barY + barH / 2);
  }

  /** Font family of the card, resolved: a canvas ignores a font that contains var(). */
  _fontFamily() { return getComputedStyle(this._root).fontFamily || 'sans-serif'; }

  _draw() {
    if (!this._canvas || !this._hass || !this._stats) return;
    const W = this._root.clientWidth;
    if (!W) return;
    const { display, orientation } = this._config;
    const vertical = orientation === 'vertical';
    const heatH = display === 'legend' ? 0 : this._config.height;
    const legH = display === 'heatmap' ? 0 : CHC_LEGEND_H + 4;
    const H = heatH + legH;
    const dpr = window.devicePixelRatio || 1;
    const text = getComputedStyle(this).getPropertyValue('--primary-text-color').trim() || '#888';
    // Tight on purpose: no outer margins. Gutter on the right, axis at the bottom.
    const gutterW = vertical ? 48 : 56, axisH = 16;
    const plotW = Math.max(10, W - gutterW), plotH = Math.max(10, heatH - axisH);
    const c = this._canvas;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.height = `${H}px`;
    const ctx = c.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);

    this._sky.style.display = heatH ? '' : 'none';
    this._label.style.bottom = `${legH + axisH + 3}px`;
    if (legH) this._drawLegend(ctx, dpr, heatH, plotW, text);
    if (!heatH) { this._layout = null; return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const days = this._days();
    const n = days.length;
    this._layout = { days, plotW, plotH, vertical };
    const pw = Math.round(plotW * dpr), ph = Math.round(plotH * dpr);
    const img = ctx.createImageData(pw, ph);
    const lat = this._hass.config?.latitude, lon = this._hass.config?.longitude;
    const veil = this._config.night_veil !== false && Number.isFinite(lat) && Number.isFinite(lon);
    const nowMs = Date.now();
    const hourLen = vertical ? ph : pw; // pixels along the hours
    const dayLen = vertical ? pw : ph;  // pixels across the days

    days.forEach((d, di) => {
      const midUtc = this._midnight(d.key);
      const strip = new Uint8ClampedArray(hourLen * 4);
      for (let k = 0; k < hourLen; k++) {
        const hf = ((k + 0.5) / hourLen) * 24;      // local time of day (h)
        const tms = midUtc + hf * 3600000;
        if (di === n - 1 && tms > nowMs) continue;   // future: empty
        const a = Math.floor(hf - 0.5), f = hf - 0.5 - a; // linear between hour centres
        const va = d.values[Math.max(0, a)], vb = d.values[Math.min(23, a + 1)];
        const v = va == null ? vb : vb == null ? va : va + (vb - va) * f;
        if (v == null) continue;
        let [r, g, b] = chcColor(this._stops, v);
        if (veil) {
          const al = chcVeil(chcSunElevation(tms, lat, lon));
          r *= 1 - al; g *= 1 - al; b *= 1 - al;
        }
        strip.set([r, g, b, 255], k * 4);
      }
      const s0 = Math.round((di * dayLen) / n), s1 = Math.round(((di + 1) * dayLen) / n);
      if (!vertical) {
        for (let y = s0; y < s1; y++) img.data.set(strip, y * pw * 4); // flat rows
      } else {
        for (let k = 0; k < hourLen; k++) {
          const px = strip.subarray(k * 4, k * 4 + 4);
          for (let x = s0; x < s1; x++) img.data.set(px, (k * pw + x) * 4); // flat columns
        }
      }
    });
    ctx.putImageData(img, 0, 0);
    this._inkLabel(img, pw, ph, dpr);

    // Axes. Hour labels sit at the exact hour, like the veil, the sun marks and the current time.
    ctx.scale(dpr, dpr);
    ctx.fillStyle = text;
    const family = this._fontFamily();
    const font = (px) => `${px}px ${family}`;
    const dayStep = (size, need) => Math.max(1, Math.ceil(need / size));
    if (!vertical) {
      ctx.font = font(10); ctx.textBaseline = 'top';
      for (let h = 0; h < 24; h += 3) {
        ctx.textAlign = h ? 'center' : 'left'; // 0h would be cut by the card edge
        ctx.fillText(`${h}h`, h ? (h / 24) * plotW : 2, plotH + 3);
      }
      ctx.font = font(9); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      const rowH = plotH / n, step = dayStep(rowH, 10);
      days.forEach((d, di) => { if (!((n - 1 - di) % step)) ctx.fillText(d.label, plotW + 4, (di + 0.5) * rowH); });
    } else {
      ctx.font = font(10); ctx.textAlign = 'left';
      for (let h = 0; h < 24; h += 3) {
        ctx.textBaseline = h ? 'middle' : 'top';
        ctx.fillText(`${h}h`, plotW + 4, h ? (h / 24) * plotH : 2);
      }
      ctx.font = font(9); ctx.textBaseline = 'top';
      const colW = plotW / n, step = dayStep(colW, 34);
      days.forEach((d, di) => {
        if ((n - 1 - di) % step) return; // always label today
        const x = (di + 0.5) * colW;
        ctx.textAlign = di === n - 1 ? 'right' : 'center';
        ctx.fillText(d.short, di === n - 1 ? Math.min(plotW, x + colW / 2) : Math.max(14, x), plotH + 3);
      });
    }

    // Sun / moon marks: above the heatmap (horizontal) or in the gutter (vertical)
    const marks = this._sunMarks(this._midnight(days[n - 1].key), lat, lon);
    this._sky.className = `sky ${vertical ? 'v' : 'h'}`;
    Object.assign(this._sky.style, vertical
      ? { left: `${plotW}px`, top: '0', width: `${gutterW}px`, height: `${plotH}px` }
      : { left: '0', top: '0', width: `${plotW}px`, height: '16px' });
    this._sky.innerHTML = marks.map(([h, e]) => `<span style="${vertical ? 'top' : 'left'}:${(h / 24) * 100}%">${e}</span>`).join('');
  }

  /** Name / temperature ink: dark or light from the heatmap colours under the label. */
  _inkLabel(img, pw, ph, dpr) {
    const x1 = Math.min(pw, Math.round(130 * dpr)), y0 = Math.max(0, ph - Math.round(36 * dpr));
    let sum = 0, cnt = 0;
    for (let y = y0; y < ph; y += 2) {
      for (let x = 0; x < x1; x += 2) {
        const i = (y * pw + x) * 4;
        if (img.data[i + 3]) { sum += chcLum([img.data[i], img.data[i + 1], img.data[i + 2]]); cnt++; }
      }
    }
    if (!cnt) { this._label.style.color = 'var(--primary-text-color)'; this._label.style.textShadow = 'none'; return; }
    const ink = chcInk(sum / cnt);
    this._label.style.color = ink.color;
    this._label.style.textShadow = `0 0 3px ${ink.halo}, 0 0 1px ${ink.halo}`;
  }

  _hover(e) {
    const L = this._layout;
    if (!L) return;
    const rect = this._canvas.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (x < 0 || x >= L.plotW || y < 0 || y >= L.plotH) { this._tip.style.display = 'none'; return; }
    const n = L.days.length;
    const di = Math.floor((L.vertical ? x / L.plotW : y / L.plotH) * n);
    const h = Math.floor((L.vertical ? y / L.plotH : x / L.plotW) * 24);
    const d = L.days[di];
    const v = d?.values[h];
    if (v == null) { this._tip.style.display = 'none'; return; }
    this._tip.textContent = `${v.toFixed(1)} °C · ${d.label} · ${h}h`;
    this._tip.style.display = 'block';
    this._tip.style.left = `${Math.min(x + 8, L.plotW - 120)}px`;
    this._tip.style.top = `${Math.max(0, y - 22)}px`;
  }
}

// ── Visual editor (HA <ha-form>) ─────────────────────────────────────────
class ComfortHeatmapCardEditor extends HTMLElement {
  setConfig(config) { this._config = { ...config }; this._render(); }
  set hass(hass) { this._hass = hass; this._render(); }

  _schema() {
    const opts = (keys) => keys.map((k) => ({ value: k, label: chcT(this._hass, k) }));
    const legendOnly = (this._config.display || 'heatmap') === 'legend';
    return [
      { name: 'display', selector: { select: { mode: 'dropdown', options: opts(['heatmap', 'both', 'legend']) } } },
      // a custom scale is edited in YAML: no field, and it is kept as is
      ...(typeof (this._config.colors ?? 'comfort') === 'string' ? [{ name: 'colors', selector: { select: { mode: 'dropdown', options: opts(['comfort', 'vivid']) } } }] : []),
      ...(legendOnly ? [] : [
        { name: 'entity', required: true, selector: { entity: { domain: 'sensor', device_class: 'temperature' } } },
        { name: 'title', selector: { text: {} } },
        { name: 'orientation', selector: { select: { mode: 'dropdown', options: opts(['horizontal', 'vertical']) } } },
        { type: 'grid', name: '', schema: [
          { name: 'days', selector: { number: { min: 1, max: 90, mode: 'box' } } },
          { name: 'height', selector: { number: { min: 60, max: 800, step: 10, mode: 'box', unit_of_measurement: 'px' } } },
        ] },
        { name: 'night_veil', selector: { boolean: {} } },
        { name: 'time_zone', selector: { select: { mode: 'dropdown', options: opts(['server', 'browser']) } } },
      ]),
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this._form.computeLabel = (s) => chcT(this._hass, s.name);
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        const cfg = { ...this._config, ...ev.detail.value };
        for (const [k, v] of Object.entries(CHC_DEFAULTS)) if (cfg[k] === v) delete cfg[k]; // short YAML
        if (!cfg.title) delete cfg.title;
        this._config = cfg;
        this.dispatchEvent(new CustomEvent('config-changed', { detail: { config: cfg }, bubbles: true, composed: true }));
        this._render();
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = { ...CHC_DEFAULTS, ...this._config };
  }
}

if (!customElements.get('comfort-heatmap-card')) {
  customElements.define('comfort-heatmap-card', ComfortHeatmapCard);
  customElements.define('comfort-heatmap-card-editor', ComfortHeatmapCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: 'comfort-heatmap-card',
    name: 'Comfort Heatmap Card',
    description: 'Temperature heatmap (days × hours) in Home Assistant local time, with a sun-based night veil.',
    preview: true,
  });
}
