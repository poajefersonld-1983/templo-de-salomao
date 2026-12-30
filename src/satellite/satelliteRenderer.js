import { CUBIT_STANDARDS, STRUCTURE_MAP } from '../data/scriptureData.js';
import {
  computeDaySummary,
  computeMoonPosition,
  computeMoonSummary,
  computeSunPosition,
  SOLAR_PRESETS,
} from '../data/astronomy.js';

const ZOOM = 19;
const TX_MIN = 313457;
const TY_MIN = 213288;
const IMG_W = 1536;
const IMG_H = 1280;

const DOME_LAT = 31.77808;
const DOME_LON = 35.23541;
const METERS_PER_PX = (156543.03392 * Math.cos((DOME_LAT * Math.PI) / 180)) / Math.pow(2, ZOOM);

const HYPOTHESES = {
  central: {
    id: 'central',
    name: 'Consenso Central (Domo da Rocha)',
    lat: 31.77808,
    lon: 35.23541,
    color: '#f6c95b',
  },
  north: {
    id: 'north',
    name: 'Hipótese Norte (Domo das Tábuas · A. Kaufman)',
    lat: 31.77903,
    lon: 35.23545,
    color: '#59d9ff',
  },
  south: {
    id: 'south',
    name: 'Hipótese Sul (entre Domo e Al-Aqsa · T. Sagiv)',
    lat: 31.77685,
    lon: 35.23560,
    color: '#d194ff',
  },
};

const LANDMARKS = [
  { lat: 31.77808, lon: 35.23541, label: 'Domo da Rocha (Pedra Fundamental)', color: '#ffe58f', hideInDidactic: true },
  { lat: 31.77745, lon: 35.23442, label: 'Praça do Muro das Lamentações (Oeste)', color: '#f2e6cf', hideInDidactic: false },
  { lat: 31.77888, lon: 35.23704, label: 'Porta Dourada / Muralha Oriental (Leste)', color: '#ffd977', hideInDidactic: false },
  { lat: 31.77903, lon: 35.23545, label: 'Domo das Tábuas (Norte)', color: '#9cd0ff', hideInDidactic: false },
];

function latLonToImgPx(lat, lon) {
  const n = Math.pow(2, ZOOM);
  const xt = ((lon + 180) / 360) * n;
  const latR = (lat * Math.PI) / 180;
  const yt = ((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n;
  return {
    x: (xt - TX_MIN) * 256,
    y: (yt - TY_MIN) * 256,
  };
}

function imgPxToLatLon(ix, iy) {
  const n = Math.pow(2, ZOOM);
  const xt = TX_MIN + ix / 256;
  const yt = TY_MIN + iy / 256;
  const lon = (xt / n) * 360 - 180;
  const latR = Math.atan(Math.sinh(Math.PI * (1 - (2 * yt) / n)));
  return { lat: (latR * 180) / Math.PI, lon };
}

export class SatelliteRenderer {
  constructor(canvas, coordsHud, { onSelectStructure } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.coordsHud = coordsHud;
    this.onSelectStructure = onSelectStructure;

    this.mode = 'sat_original'; // 'sat_original' | 'sat_overlay' | 'sat_didactic'
    this.cubitStandard = 'standard';
    this.hypothesis = 'central'; // 'central' | 'north' | 'south' | 'all'
    this.overlayOpacity = 0.85;
    this.showLandmarks = true;
    this.showAstro = false;
    this.customNames = {};

    this.solarPreset = 'equinox_autumn';
    this.lunarPhase = 'full_moon';
    this.solarHour = 7.25;
    this.showMoon = true;

    this.panX = IMG_W / 2;
    this.panY = IMG_H / 2;
    this.zoom = 0.72;
    this.initializedCamera = false;

    this.isDragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };

    this.imgOriginal = new Image();
    this.imgOriginal.src = './satellite/satelite-atual.jpg';
    this.imgOriginal.onload = () => this.render();

    this.imgDidactic = new Image();
    this.imgDidactic.src = './satellite/satelite-didatico.jpg';
    this.imgDidactic.onload = () => this.render();

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.14 : 0.88;
        this.zoomBy(factor, e.offsetX, e.offsetY);
      },
      { passive: false }
    );

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragMoved = false;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const imgPt = this.screenToImg(e.offsetX, e.offsetY);
      const { lat, lon } = imgPxToLatLon(imgPt.x, imgPt.y);
      this.coordsHud.textContent = `Jerusalém · ${lat.toFixed(5)}° N, ${lon.toFixed(5)}° E · Zoom ${(this.zoom * 100).toFixed(0)}%`;

      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

      this.panX -= dx / this.zoom;
      this.panY -= dy / this.zoom;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.render();
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.style.cursor = 'grab';

      if (!this.dragMoved && e.target === this.canvas && this.mode !== 'sat_original') {
        const rect = this.canvas.getBoundingClientRect();
        const imgPt = this.screenToImg(e.clientX - rect.left, e.clientY - rect.top);
        const hit = this._hitTestTemple(imgPt.x, imgPt.y);
        if (hit) this.onSelectStructure?.(hit);
      }
    });
  }

  _pxPerCubit() {
    const cubitM = CUBIT_STANDARDS[this.cubitStandard]?.meters || 0.45;
    return cubitM / METERS_PER_PX;
  }

  _activeAnchor() {
    const hKey = this.mode === 'sat_didactic' || this.hypothesis === 'all' ? 'central' : this.hypothesis;
    const h = HYPOTHESES[hKey] || HYPOTHESES.central;
    return latLonToImgPx(h.lat, h.lon);
  }

  _hitTestTemple(ix, iy) {
    const anchor = this._activeAnchor();
    const ppc = this._pxPerCubit();
    // Converte pixel da imagem para coordenadas em côvados do projeto (Dvir centro em x=-20, z=0)
    const wx = -20 + (ix - anchor.x) / ppc;
    const wz = (iy - anchor.y) / ppc;

    const order = [
      'ark_of_covenant',
      'pillar_jachin',
      'pillar_boaz',
      'molten_sea',
      'bronze_altar',
      'ten_lavers',
      'holy_of_holies',
      'holy_place',
      'porch_ulam',
      'side_chambers',
      'inner_court',
    ];
    for (const id of order) {
      const b = STRUCTURE_MAP[id]?.bounds2D;
      if (!b) continue;
      if (wx >= b.minX && wx <= b.maxX && wz >= b.minZ && wz <= b.maxZ) {
        return id;
      }
    }
    return null;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'sat_didactic') {
      this.showLandmarks = false;
    } else if (mode === 'sat_original' || mode === 'sat_overlay') {
      this.showLandmarks = true;
    }
    this.render();
  }

  setCustomNames(customNames = {}) {
    this.customNames = { ...customNames };
    this.render();
  }

  labelFor(id, fallback) {
    return this.customNames[id] || fallback;
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w < 10 || h < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.cssWidth = w;
    this.cssHeight = h;
    this.dpr = dpr;
    if (!this.initializedCamera) {
      this.resetCamera();
      this.initializedCamera = true;
    } else {
      this.render();
    }
  }

  resetCamera() {
    const w = this.cssWidth || 900;
    const h = this.cssHeight || 650;
    const dome = latLonToImgPx(DOME_LAT, DOME_LON);
    this.panX = dome.x + 55;
    this.panY = dome.y;
    const fitZoom = Math.min(w / IMG_W, h / IMG_H);
    this.zoom = Math.max(fitZoom * 1.15, 0.72);
    this.render();
  }

  zoomBy(factor, pivotX = (this.cssWidth || 600) / 2, pivotY = (this.cssHeight || 500) / 2) {
    const before = this.screenToImg(pivotX, pivotY);
    this.zoom = Math.max(0.42, Math.min(5.5, this.zoom * factor));
    const after = this.screenToImg(pivotX, pivotY);
    this.panX += before.x - after.x;
    this.panY += before.y - after.y;
    this.render();
  }

  screenToImg(sx, sy) {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 600;
    return {
      x: (sx - w / 2) / this.zoom + this.panX,
      y: (sy - h / 2) / this.zoom + this.panY,
    };
  }

  imgToScreen(ix, iy) {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 600;
    return {
      x: (ix - this.panX) * this.zoom + w / 2,
      y: (iy - this.panY) * this.zoom + h / 2,
    };
  }

  _drawPill(ctx, sx, sy, text, { fg = '#f6e8c8', border = '#d4a84b', size = 11 } = {}) {
    ctx.save();
    ctx.font = `600 ${size}px Inter, system-ui, sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 7;
    const bh = size + 9;
    const bw = tw + padX * 2;
    const bx = sx - bw / 2;
    const by = sy - bh / 2;

    ctx.fillStyle = 'rgba(11, 15, 24, 0.86)';
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, sx, sy + 0.5);
    ctx.restore();
  }

  _drawTempleOverlay(ctx, hyp, primary = true) {
    const anchor = latLonToImgPx(hyp.lat, hyp.lon);
    const ppc = this._pxPerCubit();
    const toScreen = (wx, wz) => this.imgToScreen(anchor.x + (wx + 20) * ppc, anchor.y + wz * ppc);

    const rectW = (x1, z1, x2, z2, fill, stroke, lw = 1.5, dash = []) => {
      const p1 = toScreen(x1, z1);
      const p2 = toScreen(x2, z2);
      ctx.save();
      ctx.setLineDash(dash);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.strokeRect(p1.x, p1.y, p2.x - p1.x, p2.y - p1.y);
      }
      ctx.restore();
    };

    const circleW = (wx, wz, rCub, fill, stroke, lw = 1.5) => {
      const p = toScreen(wx, wz);
      const r = rCub * ppc * this.zoom;
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      ctx.restore();
    };

    ctx.save();
    ctx.globalAlpha = this.overlayOpacity;

    if (!primary) {
      const c = hyp.color;
      rectW(-65, -50, 135, 50, `${c}18`, c, 1.8, [7, 5]);
      rectW(-43, -23, 44.5, 23, `${c}2e`, c, 1.8, [5, 4]);
      rectW(-30, -10, -10, 10, `${c}4a`, c, 1.8);
      rectW(58, -10, 78, 10, `${c}36`, c, 1.5);
      const lp = toScreen(35, -58);
      this._drawPill(ctx, lp.x, lp.y, hyp.name, { fg: c, border: c, size: 10.5 });
      ctx.restore();
      return;
    }

    // Átrio Grande (320×210) tracejado sutil
    rectW(-120, -105, 200, 105, 'rgba(246, 201, 91, 0.05)', 'rgba(246, 201, 91, 0.45)', 1.4, [8, 6]);
    // Átrio Interno (200×100)
    rectW(-65, -50, 135, 50, 'rgba(246, 201, 91, 0.14)', '#f6c95b', 2.4);

    // Eixo Equinocial Leste-Oeste
    const pW = toScreen(-135, 0);
    const pE = toScreen(240, 0);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 217, 119, 0.78)';
    ctx.setLineDash([8, 5]);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pW.x, pW.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.stroke();
    ctx.restore();

    // Pódio, Escadaria, Câmaras Laterais
    rectW(-43, -23, 44.5, 23, 'rgba(212, 178, 116, 0.42)', '#f2d084', 1.8);
    rectW(44.5, -10, 50.5, 10, 'rgba(232, 198, 134, 0.58)', '#ffe39c', 1.2);

    // Santo dos Santos (20×20), Lugar Santo (40×20), Pórtico (10×20)
    rectW(-30, -10, -10, 10, 'rgba(255, 215, 64, 0.56)', '#fff0a6', 2.2);
    rectW(-10, -10, 30, 10, 'rgba(238, 185, 56, 0.42)', '#ffd977', 1.8);
    rectW(30, -10, 40, 10, 'rgba(224, 188, 115, 0.44)', '#ffe39c', 1.8);

    // Arca e Querubins
    rectW(-21.8, -10, -20.2, 10, 'rgba(255, 238, 128, 0.78)');
    rectW(-21.8, -1.5, -20.2, 1.5, '#fff9c4', '#7c4d00', 1);

    // Colunas Jaquim (Sul) e Boaz (Norte)
    circleW(42.5, 5.5, 1.91, '#d98432', '#ffe08a', 1.5);
    circleW(42.5, -5.5, 1.91, '#d98432', '#ffe08a', 1.5);

    // Altar de Holocausto (20×20) + rampa Sul
    rectW(58, -10, 78, 10, 'rgba(224, 118, 40, 0.68)', '#ffc670', 2.0);
    rectW(65.8, 10, 70.2, 24, 'rgba(210, 126, 54, 0.56)', '#ffc670', 1.2);

    // Mar de Fundição (Ø 10, Sudeste) e 10 Pias
    circleW(52, 18, 5.0, 'rgba(34, 140, 204, 0.82)', '#ffc970', 2.0);
    for (const lx of [2, 11, 20, 29, 38]) {
      for (const sz of [-29, 29]) {
        circleW(lx, sz, 2.0, 'rgba(42, 148, 210, 0.75)', '#ffc970', 1.2);
      }
    }

    // Rótulos essenciais
    if (this.zoom >= 0.55) {
      const pDvir = toScreen(-20, -32);
      this._drawPill(ctx, pDvir.x, pDvir.y, this.labelFor('holy_of_holies', 'Santo dos Santos'), { size: 10.5 });

      const pAltar = toScreen(68, -18);
      this._drawPill(ctx, pAltar.x, pAltar.y, this.labelFor('bronze_altar', 'Altar (20×20)'), { size: 10 });

      const pSea = toScreen(52, 33);
      this._drawPill(ctx, pSea.x, pSea.y, this.labelFor('molten_sea', 'Mar de Fundição'), {
        fg: '#bae6fd',
        border: '#60a5fa',
        size: 10,
      });

      if (this.zoom >= 1.15) {
        const pJ = toScreen(42.5, 11.5);
        const pB = toScreen(42.5, -11.5);
        this._drawPill(ctx, pJ.x, pJ.y, this.labelFor('pillar_jachin', 'Jaquim (Sul)'), { size: 9.5 });
        this._drawPill(ctx, pB.x, pB.y, this.labelFor('pillar_boaz', 'Boaz (Norte)'), { size: 9.5 });
      }
    }

    ctx.restore();
  }

  _drawAstroOverlay(ctx) {
    const anchor = this._activeAnchor();
    const ppc = this._pxPerCubit();
    const radiusPx = 155 * ppc;
    const preset = SOLAR_PRESETS[this.solarPreset] || SOLAR_PRESETS.equinox_autumn;
    const sun = computeSunPosition(preset.declinationDeg, this.solarHour);
    const daySummary = computeDaySummary(preset.declinationDeg, 48);

    const drawArc = (arc, color, dashed) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash(dashed);
      ctx.beginPath();
      arc.forEach((p, idx) => {
        const az = (p.azDeg * Math.PI) / 180;
        const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
        const sp = this.imgToScreen(
          anchor.x + radiusPx * Math.cos(el) * Math.sin(az),
          anchor.y - radiusPx * Math.cos(el) * Math.cos(az)
        );
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
      ctx.restore();
    };

    drawArc(daySummary.arc, 'rgba(255, 213, 99, 0.78)', [5, 4]);
    const origin = this.imgToScreen(anchor.x, anchor.y);

    if (sun.elDeg > 0) {
      const az = (sun.azDeg * Math.PI) / 180;
      const el = (sun.elDeg * Math.PI) / 180;
      const sp = this.imgToScreen(
        anchor.x + radiusPx * Math.cos(el) * Math.sin(az),
        anchor.y - radiusPx * Math.cos(el) * Math.cos(az)
      );
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 208, 72, 0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(origin.x, origin.y);
      ctx.stroke();
      ctx.fillStyle = '#ffd563';
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (this.showMoon) {
      const moonSummary = computeMoonSummary(this.solarPreset, this.lunarPhase, 48);
      drawArc(moonSummary.arc, 'rgba(124, 196, 255, 0.85)', [6, 4]);
      const moon = computeMoonPosition(this.solarPreset, this.lunarPhase, this.solarHour);
      if (moon.elDeg > 0) {
        const az = (moon.azDeg * Math.PI) / 180;
        const el = (moon.elDeg * Math.PI) / 180;
        const mp = this.imgToScreen(
          anchor.x + radiusPx * Math.cos(el) * Math.sin(az),
          anchor.y - radiusPx * Math.cos(el) * Math.cos(az)
        );
        ctx.save();
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(mp.x, mp.y);
        ctx.lineTo(origin.x, origin.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#dbeafe';
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  _drawScaleBar(ctx, w, h) {
    const ppc = this._pxPerCubit();
    const pxPerCubitScreen = ppc * this.zoom;
    const cubitsBar = pxPerCubitScreen < 1.1 ? 100 : pxPerCubitScreen < 2.2 ? 50 : 20;
    const barPx = cubitsBar * pxPerCubitScreen;
    const meters = cubitsBar * (CUBIT_STANDARDS[this.cubitStandard]?.meters || 0.45);

    const x2 = w - 20;
    const x1 = x2 - barPx;
    const y = h - 22;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 15, 24, 0.88)';
    ctx.strokeStyle = 'rgba(212, 168, 75, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x1 - 14, y - 24, barPx + 28, 36, 7);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#f6c95b';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x1, y - 6);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineTo(x2, y - 6);
    ctx.stroke();

    ctx.fillStyle = '#f6e8c8';
    ctx.font = '600 10.5px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${cubitsBar} côv = ${meters.toFixed(1)} m  ·  N ↑  L →`, (x1 + x2) / 2, y - 12);
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;
    if (!w || !h) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = '#090c12';
    ctx.fillRect(0, 0, w, h);

    const img = this.mode === 'sat_didactic' ? this.imgDidactic : this.imgOriginal;
    if (img.complete && img.naturalWidth > 0) {
      const p0 = this.imgToScreen(0, 0);
      ctx.drawImage(img, p0.x, p0.y, IMG_W * this.zoom, IMG_H * this.zoom);
    } else {
      ctx.fillStyle = '#9aa4b6';
      ctx.font = '500 13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Carregando imagem de satélite de Jerusalém...', w / 2, h / 2);
    }

    // Sobreposição do Templo na aba "Satélite + Templo"
    if (this.mode === 'sat_overlay') {
      if (this.hypothesis === 'all') {
        this._drawTempleOverlay(ctx, HYPOTHESES.north, false);
        this._drawTempleOverlay(ctx, HYPOTHESES.south, false);
        this._drawTempleOverlay(ctx, HYPOTHESES.central, true);
      } else {
        this._drawTempleOverlay(ctx, HYPOTHESES[this.hypothesis] || HYPOTHESES.central, true);
      }
    }

    // Marcos atuais do satélite
    if (this.showLandmarks) {
      for (const lm of LANDMARKS) {
        if (this.mode === 'sat_didactic' && lm.hideInDidactic) continue;
        const ip = latLonToImgPx(lm.lat, lm.lon);
        const sp = this.imgToScreen(ip.x, ip.y);
        ctx.save();
        ctx.fillStyle = lm.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        this._drawPill(ctx, sp.x, sp.y - 16, lm.label, { fg: lm.color, border: lm.color, size: 10.5 });
      }
    }

    // Sobreposição opcional de Sol & Caminho da Lua
    if (this.showAstro) {
      this._drawAstroOverlay(ctx);
    }

    this._drawScaleBar(ctx, w, h);
    ctx.restore();
  }
}
