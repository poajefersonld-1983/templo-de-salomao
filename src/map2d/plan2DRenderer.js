import { CUBIT_STANDARDS, STRUCTURES, STRUCTURE_MAP } from '../data/scriptureData.js';
import {
  computeDaySummary,
  computeMoonPosition,
  computeMoonSummary,
  computeSunPosition,
  formatHour,
  JERUSALEM_COORDS,
  SOLAR_PRESETS,
} from '../data/astronomy.js';

export class Plan2DRenderer {
  constructor(canvas, coordsHud, { onSelectStructure } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.coordsHud = coordsHud;
    this.onSelectStructure = onSelectStructure;

    this.viewType = 'ground'; // 'ground' | 'upper' | 'section' | 'jerusalem'
    this.cubitStandard = 'standard';
    this.porchHeight = 30;
    this.showGrid = true;
    this.showDims = true;
    this.rulerMode = false;
    this.selectedId = 'holy_of_holies';

    this.solarPreset = 'equinox_autumn';
    this.solarHour = 7.25;
    this.lunarPhase = 'full_moon';
    this.showMoon = true;
    this.customNames = {};

    // Câmera 2D: world (côvados) -> screen
    this.panX = 28; // centro X inicial em côvados
    this.panY = 0; // centro Z inicial (ou -Y no corte)
    this.zoom = 4.2; // pixels por côvado

    this.isDragging = false;
    this.dragMoved = false;
    this.dragStart = { x: 0, y: 0 };
    this.rulerStart = null;
    this.rulerEnd = null;

    this._bindEvents();
    this.resize();
  }

  _bindEvents() {
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoomBy(factor, e.offsetX, e.offsetY);
    }, { passive: false });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.dragMoved = false;

      if (this.rulerMode) {
        const w = this.screenToWorld(e.offsetX, e.offsetY);
        this.rulerStart = w;
        this.rulerEnd = w;
        this.isDragging = true;
        this.render();
        return;
      }

      this.isDragging = true;
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const world = this.screenToWorld(e.offsetX, e.offsetY);
      if (this.viewType === 'section') {
        this.coordsHud.textContent = `Eixo L–O: ${world.x.toFixed(1)} côv · Altura: ${(-world.y).toFixed(1)} côv`;
      } else {
        const dirNS = world.y < 0 ? 'Norte' : 'Sul';
        const dirEW = world.x >= 0 ? 'Leste' : 'Oeste';
        this.coordsHud.textContent = `X: ${world.x.toFixed(1)} côv (${dirEW}) · Z: ${world.y.toFixed(1)} côv (${dirNS})`;
      }

      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStart.x;
      const dy = e.clientY - this.dragStart.y;
      if (Math.hypot(dx, dy) > 4) this.dragMoved = true;

      if (this.rulerMode) {
        this.rulerEnd = world;
        this.render();
        return;
      }

      this.panX -= dx / this.zoom;
      this.panY -= dy / this.zoom;
      this.dragStart = { x: e.clientX, y: e.clientY };
      this.render();
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.style.cursor = this.rulerMode ? 'crosshair' : 'grab';

      if (!this.dragMoved && !this.rulerMode && e.target === this.canvas) {
        const rect = this.canvas.getBoundingClientRect();
        const world = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
        const hit = this._hitTest(world.x, world.y);
        if (hit) {
          this.selectedId = hit;
          this.onSelectStructure?.(hit);
          this.render();
        }
      }
    });
  }

  _hitTest(wx, wy) {
    if (this.viewType === 'section') {
      const h = -wy;
      if (wx >= 58 && wx <= 78 && h >= 0 && h <= 11) return 'bronze_altar';
      if (wx >= 40.5 && wx <= 44.5 && h >= 6 && h <= 30) return 'pillar_jachin';
      if (wx >= 30 && wx <= 40 && h >= 6) return 'porch_ulam';
      if (wx >= -10 && wx <= 30 && h >= 6 && h <= 36) return 'holy_place';
      if (wx >= -30 && wx <= -10 && h >= 6 && h <= 36) return 'holy_of_holies';
      return null;
    }

    // Prioriza elementos menores primeiro no hit-test 2D
    const priorityOrder = [
      'ark_of_covenant',
      'incense_altar',
      'cherubim',
      'veil_and_doors_dvir',
      'hekhal_doors',
      'pillar_jachin',
      'pillar_boaz',
      'lampstands',
      'showbread_tables',
      'molten_sea',
      'ten_lavers',
      'bronze_altar',
      'holy_of_holies',
      'holy_place',
      'porch_ulam',
      'side_chambers',
      'stone_walls_podium',
      'inner_court',
      'outer_court',
    ];

    for (const id of priorityOrder) {
      const s = STRUCTURE_MAP[id];
      if (!s?.bounds2D) continue;
      const b = s.bounds2D;
      if (wx >= b.minX && wx <= b.maxX && wy >= b.minZ && wy <= b.maxZ) {
        return id;
      }
    }
    return null;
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
    this.render();
  }

  setCustomNames(customNames = {}) {
    this.customNames = { ...customNames };
    this.render();
  }

  labelFor(id, fallback) {
    return this.customNames[id] || fallback;
  }

  setViewType(viewType) {
    this.viewType = viewType;
    this.resetCamera();
  }

  resetCamera() {
    const w = this.cssWidth || 800;
    if (this.viewType === 'ground') {
      this.panX = 24;
      this.panY = 0;
      this.zoom = Math.max(2.6, Math.min(5.2, w / 225));
    } else if (this.viewType === 'upper') {
      this.panX = 0;
      this.panY = 0;
      this.zoom = Math.max(4.5, Math.min(8.5, w / 110));
    } else if (this.viewType === 'section') {
      this.panX = 20;
      this.panY = this.porchHeight === 120 ? -52 : -22;
      this.zoom = this.porchHeight === 120 ? Math.max(2.2, w / 180) : Math.max(3.6, w / 145);
    } else if (this.viewType === 'jerusalem') {
      this.panX = 45;
      this.panY = 0;
      this.zoom = Math.max(1.15, Math.min(2.2, w / 460));
    }
    this.render();
  }

  zoomBy(factor, pivotScreenX = (this.cssWidth || 600) / 2, pivotScreenY = (this.cssHeight || 500) / 2) {
    const before = this.screenToWorld(pivotScreenX, pivotScreenY);
    this.zoom = Math.max(0.55, Math.min(24, this.zoom * factor));
    const after = this.screenToWorld(pivotScreenX, pivotScreenY);
    this.panX += before.x - after.x;
    this.panY += before.y - after.y;
    this.render();
  }

  screenToWorld(sx, sy) {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 600;
    return {
      x: (sx - w / 2) / this.zoom + this.panX,
      y: (sy - h / 2) / this.zoom + this.panY,
    };
  }

  worldToScreen(wx, wy) {
    const w = this.cssWidth || 800;
    const h = this.cssHeight || 600;
    return {
      x: (wx - this.panX) * this.zoom + w / 2,
      y: (wy - this.panY) * this.zoom + h / 2,
    };
  }

  fmtDim(cubits) {
    const meters = cubits * CUBIT_STANDARDS[this.cubitStandard].meters;
    return `${cubits} côv (${meters.toFixed(1)} m)`;
  }

  render() {
    const ctx = this.ctx;
    const w = this.cssWidth;
    const h = this.cssHeight;
    if (!w || !h) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Fundo azul-ardósia arquitetônico
    ctx.fillStyle = '#0d121c';
    ctx.fillRect(0, 0, w, h);

    if (this.showGrid) {
      this._drawGrid(ctx, w, h);
    }

    if (this.viewType === 'ground') {
      this._drawGroundPlan(ctx, w, h);
    } else if (this.viewType === 'upper') {
      this._drawUpperPlan(ctx, w, h);
    } else if (this.viewType === 'section') {
      this._drawLongitudinalSection(ctx, w, h);
    } else if (this.viewType === 'jerusalem') {
      this._drawJerusalemSolarMap(ctx, w, h);
    }

    if (this.rulerStart && this.rulerEnd) {
      this._drawRuler(ctx);
    }

    this._drawScaleBar(ctx, w, h);
    ctx.restore();
  }

  _drawGrid(ctx, w, h) {
    const topLeft = this.screenToWorld(0, 0);
    const botRight = this.screenToWorld(w, h);
    const step = this.zoom > 5 ? 5 : this.zoom > 2 ? 10 : 25;

    const startX = Math.floor(topLeft.x / step) * step;
    const endX = Math.ceil(botRight.x / step) * step;
    const startY = Math.floor(topLeft.y / step) * step;
    const endY = Math.ceil(botRight.y / step) * step;

    ctx.lineWidth = 1;
    for (let x = startX; x <= endX; x += step) {
      const sx = this.worldToScreen(x, 0).x;
      ctx.strokeStyle = x === 0 ? 'rgba(212, 168, 75, 0.28)' : 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, h);
      ctx.stroke();
    }
    for (let y = startY; y <= endY; y += step) {
      const sy = this.worldToScreen(0, y).y;
      ctx.strokeStyle = y === 0 ? 'rgba(212, 168, 75, 0.35)' : 'rgba(255, 255, 255, 0.05)';
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(w, sy);
      ctx.stroke();
    }
  }

  _rect(ctx, x1, y1, x2, y2, fill, stroke = null, lw = 1) {
    const p1 = this.worldToScreen(x1, y1);
    const p2 = this.worldToScreen(x2, y2);
    const rx = Math.min(p1.x, p2.x);
    const ry = Math.min(p1.y, p2.y);
    const rw = Math.abs(p2.x - p1.x);
    const rh = Math.abs(p2.y - p1.y);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fillRect(rx, ry, rw, rh);
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.strokeRect(rx, ry, rw, rh);
    }
  }

  _circle(ctx, wx, wy, rCubits, fill, stroke = null, lw = 1.2) {
    const p = this.worldToScreen(wx, wy);
    const r = rCubits * this.zoom;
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
  }

  _label(ctx, wx, wy, text, { color = '#e9dec7', size = 11, align = 'center', bold = false } = {}) {
    const p = this.worldToScreen(wx, wy);
    ctx.fillStyle = color;
    ctx.font = `${bold ? '600 ' : ''}${size}px Inter, system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, p.x, p.y);
  }

  _dimLine(ctx, x1, y1, x2, y2, text, offsetPx = 0) {
    if (!this.showDims) return;
    const p1 = this.worldToScreen(x1, y1);
    const p2 = this.worldToScreen(x2, y2);
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 16) return;
    const nx = (-dy / len) * offsetPx;
    const ny = (dx / len) * offsetPx;

    ctx.save();
    ctx.strokeStyle = 'rgba(134, 197, 255, 0.72)';
    ctx.fillStyle = '#9cd0ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p1.x + nx, p1.y + ny);
    ctx.lineTo(p2.x + nx, p2.y + ny);
    ctx.stroke();

    // Ticks nas pontas
    for (const pt of [p1, p2]) {
      ctx.beginPath();
      ctx.moveTo(pt.x + nx - (dy / len) * 4, pt.y + ny + (dx / len) * 4);
      ctx.lineTo(pt.x + nx + (dy / len) * 4, pt.y + ny - (dx / len) * 4);
      ctx.stroke();
    }

    const mx = (p1.x + p2.x) / 2 + nx;
    const my = (p1.y + p2.y) / 2 + ny;
    ctx.font = '600 10px Inter, sans-serif';
    const tw = ctx.measureText(text).width + 8;
    ctx.fillStyle = 'rgba(13, 18, 28, 0.9)';
    ctx.fillRect(mx - tw / 2, my - 8, tw, 16);
    ctx.fillStyle = '#9cd0ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, mx, my);
    ctx.restore();
  }

  _drawSelectionHighlight(ctx) {
    const s = STRUCTURE_MAP[this.selectedId];
    if (!s?.bounds2D) return;
    const b = s.bounds2D;
    ctx.save();
    ctx.setLineDash([6, 4]);
    this._rect(ctx, b.minX - 0.6, b.minZ - 0.6, b.maxX + 0.6, b.maxZ + 0.6, 'rgba(246, 201, 91, 0.08)', '#f6c95b', 2);
    ctx.restore();
  }

  _drawSkyPath2D(ctx, arcPoints, originX, radiusCubits, { color, dashed = [6, 4], width = 2, showArrows = false }) {
    if (!arcPoints || arcPoints.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed);
    ctx.beginPath();
    arcPoints.forEach((p, idx) => {
      const az = (p.azDeg * Math.PI) / 180;
      const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
      const wx = originX + radiusCubits * Math.cos(el) * Math.sin(az);
      const wz = -radiusCubits * Math.cos(el) * Math.cos(az);
      const sp = this.worldToScreen(wx, wz);
      if (idx === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    });
    ctx.stroke();

    if (showArrows) {
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      for (const idx of [Math.floor(arcPoints.length * 0.25), Math.floor(arcPoints.length * 0.5), Math.floor(arcPoints.length * 0.75)]) {
        if (idx <= 0 || idx >= arcPoints.length - 1) continue;
        const pPrev = arcPoints[idx - 1];
        const pNext = arcPoints[idx + 1];
        const toScreen = (p) => {
          const az = (p.azDeg * Math.PI) / 180;
          const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
          return this.worldToScreen(
            originX + radiusCubits * Math.cos(el) * Math.sin(az),
            -radiusCubits * Math.cos(el) * Math.cos(az)
          );
        };
        const a = toScreen(pPrev);
        const b = toScreen(pNext);
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const mid = toScreen(arcPoints[idx]);
        ctx.save();
        ctx.translate(mid.x, mid.y);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-4, -3.5);
        ctx.lineTo(-4, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  _drawSolarOverlay2D(ctx, { originX = 20, pathRadius = 108, showSunPath = false } = {}) {
    const preset = SOLAR_PRESETS[this.solarPreset] || SOLAR_PRESETS.equinox_autumn;
    const sun = computeSunPosition(preset.declinationDeg, this.solarHour);

    // Eixo Leste–Oeste exato (Equinócio)
    const pW = this.worldToScreen(-90, 0);
    const pE = this.worldToScreen(155, 0);
    ctx.save();
    ctx.strokeStyle = 'rgba(246, 201, 91, 0.36)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pW.x, pW.y);
    ctx.lineTo(pE.x, pE.y);
    ctx.stroke();

    // Caminho projetado do Sol (opcional, ex.: Mapa de Jerusalém)
    if (showSunPath) {
      const daySummary = computeDaySummary(preset.declinationDeg, 48);
      this._drawSkyPath2D(ctx, daySummary.arc, originX, pathRadius, {
        color: 'rgba(255, 213, 99, 0.48)',
        dashed: [4, 4],
        width: 1.5,
      });
    }

    // Vetor solar na hora atual (se acima do horizonte)
    if (sun.elDeg > 0) {
      const az = (sun.azDeg * Math.PI) / 180;
      const el = (sun.elDeg * Math.PI) / 180;
      const rProj = showSunPath ? pathRadius * Math.cos(el) : pathRadius;
      const dx = Math.sin(az) * rProj;
      const dz = -Math.cos(az) * rProj;
      const origin = this.worldToScreen(originX, 0);
      const sunPt = this.worldToScreen(originX + dx, dz);

      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(255, 198, 66, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sunPt.x, sunPt.y);
      ctx.lineTo(origin.x, origin.y);
      ctx.stroke();

      ctx.fillStyle = '#ffd563';
      ctx.beginPath();
      ctx.arc(sunPt.x, sunPt.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Sol Az ${sun.azDeg.toFixed(1)}° · El ${sun.elDeg.toFixed(1)}°`, sunPt.x + 10, sunPt.y);
    }

    // Caminho completo da Lua + projeção lunar (sempre visível quando camada Lua está ativa)
    if (this.showMoon) {
      const moonSummary = computeMoonSummary(this.solarPreset, this.lunarPhase, 64);
      const moonRadius = pathRadius * 0.94;
      this._drawSkyPath2D(ctx, moonSummary.arc, originX, moonRadius, {
        color: 'rgba(124, 196, 255, 0.78)',
        dashed: [6, 4],
        width: 2.0,
        showArrows: true,
      });

      const moon = computeMoonPosition(this.solarPreset, this.lunarPhase, this.solarHour);
      if (moon.elDeg > 0) {
        const az = (moon.azDeg * Math.PI) / 180;
        const el = (moon.elDeg * Math.PI) / 180;
        const rProj = moonRadius * Math.cos(el);
        const dx = Math.sin(az) * rProj;
        const dz = -Math.cos(az) * rProj;
        const origin = this.worldToScreen(originX, 0);
        const moonPt = this.worldToScreen(originX + dx, dz);

        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = 'rgba(147, 197, 253, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(moonPt.x, moonPt.y);
        ctx.lineTo(origin.x, origin.y);
        ctx.stroke();

        // Disco lunar com fase aproximada
        ctx.setLineDash([]);
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(moonPt.x, moonPt.y, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(moonPt.x, moonPt.y, 7, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#dbeafe';
        if (moon.illumination >= 0.95) {
          ctx.beginPath();
          ctx.arc(moonPt.x, moonPt.y, 7, 0, Math.PI * 2);
          ctx.fill();
        } else if (moon.illumination > 0.05) {
          const isWaxing = moon.elongationDeg <= 180;
          const offset = (1 - moon.illumination) * 11;
          ctx.beginPath();
          ctx.arc(moonPt.x + (isWaxing ? offset : -offset), moonPt.y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(moonPt.x, moonPt.y, 7, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#bfdbfe';
        ctx.font = '600 10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `Lua (${moon.phase.shortName}) Az ${moon.azDeg.toFixed(1)}° · El ${moon.elDeg.toFixed(1)}°`,
          moonPt.x + 10,
          moonPt.y + 2
        );
      } else if (moonSummary.arc.length > 0) {
        // Indica no início do arco quando a Lua está abaixo do horizonte
        const first = moonSummary.arc[0];
        const az = (first.azDeg * Math.PI) / 180;
        const pRise = this.worldToScreen(originX + moonRadius * Math.sin(az), -moonRadius * Math.cos(az));
        ctx.fillStyle = '#93c5fd';
        ctx.font = '600 10px Inter, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(
          `Caminho da Lua · nasce às ${formatHour(moonSummary.moonriseHour)}`,
          pRise.x + 8,
          pRise.y - 6
        );
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // VISTA 1: PLANTA BAIXA TÉRREO
  // =========================================================================
  _drawGroundPlan(ctx, w, h) {
    // Átrio Grande (esplanada)
    this._rect(ctx, -120, -105, 200, 105, 'rgba(200, 182, 152, 0.04)', 'rgba(200, 182, 152, 0.25)', 1.5);

    // Átrio Interno (200×100 côv: x = -65..+135, z = -50..+50)
    this._rect(ctx, -65, -50, 135, 50, 'rgba(200, 182, 152, 0.08)', '#8c7858', 3);

    // Pódio de pedra e Escadaria Leste
    this._rect(ctx, -43, -23, 44.5, 23, 'rgba(180, 162, 132, 0.14)', '#a99778', 1.5);
    for (let i = 0; i < 10; i++) {
      const sx = 44.5 + i * 0.6;
      this._rect(ctx, sx, -10, sx + 0.6, 10, 'rgba(200, 184, 152, 0.22)', 'rgba(130,115,90,0.6)', 0.7);
    }

    // Câmaras Laterais (Térreo: 5 côvados livres entre 16 e 21, parede externa 21..23)
    this._rect(ctx, -43, -23, 30, -16, 'rgba(145, 105, 65, 0.2)', '#8b7355', 1.5);
    this._rect(ctx, -43, 16, 30, 23, 'rgba(145, 105, 65, 0.2)', '#8b7355', 1.5);
    this._rect(ctx, -43, -16, -36, 16, 'rgba(145, 105, 65, 0.2)', '#8b7355', 1.5);

    // Paredes principais do Templo (espessura 6 côv no térreo)
    this._rect(ctx, -36, -16, 30, -10, '#c8b492', '#e5d4b3', 1);
    this._rect(ctx, -36, 10, 30, 16, '#c8b492', '#e5d4b3', 1);
    this._rect(ctx, -36, -10, -30, 10, '#c8b492', '#e5d4b3', 1);

    // Santo dos Santos (20×20)
    this._rect(ctx, -30, -10, -10, 10, 'rgba(246, 201, 91, 0.2)', '#f2c85b', 1.5);
    // Lugar Santo (40×20)
    this._rect(ctx, -10, -10, 30, 10, 'rgba(218, 165, 58, 0.12)', '#d8ab46', 1.5);
    // Pórtico Ulam (10×20)
    this._rect(ctx, 30, -10, 40, 10, 'rgba(218, 165, 58, 0.08)', '#d7c39f', 2);

    // Divisória + Véu + Portas do Dvir (x = -10)
    this._rect(ctx, -10.3, -10, -9.7, -2, '#f2c85b');
    this._rect(ctx, -10.3, 2, -9.7, 10, '#f2c85b');
    this._rect(ctx, -9.8, -2, -9.4, 2, '#9b2c68', '#f2c85b', 1);

    // Fachada Leste do Lugar Santo + Portas (x = +30)
    this._rect(ctx, 29.5, -10, 30.8, -2.5, '#c8b492');
    this._rect(ctx, 29.5, 2.5, 30.8, 10, '#c8b492');

    // Querubins (10 côv envergadura cada = 20 côv de parede a parede!)
    for (const kz of [-5, 5]) {
      this._rect(ctx, -21.8, kz - 5, -20.2, kz + 5, 'rgba(255, 215, 90, 0.45)', '#ffd966', 1);
      this._circle(ctx, -21, kz, 1.1, '#ffd966', '#8a5d10', 1);
    }

    // Arca da Aliança + varais
    this._rect(ctx, -21.75, -1.25, -20.25, 1.25, '#ffe066', '#fff2b2', 1.5);
    this._rect(ctx, -21.5, -0.9, -10.5, -0.75, '#ffd74d');
    this._rect(ctx, -21.5, 0.75, -10.5, 0.9, '#ffd74d');

    // Altar de Incenso (1×1)
    this._rect(ctx, -7, -0.5, -6, 0.5, '#ffe066', '#fff2b2', 1);

    // 10 Candelabros (5 N / 5 S) e 10 Mesas (5 N / 5 S)
    const xs = [-1, 4.5, 10, 15.5, 21];
    for (const fx of xs) {
      for (const s of [-1, 1]) {
        this._circle(ctx, fx, s * 5.2, 0.65, '#ffcf4d', '#ffffff', 0.8);
        this._rect(ctx, fx - 1, s * 7.8 - 0.5, fx + 1, s * 7.8 + 0.5, '#e8b846', '#fff0b3', 0.8);
      }
    }

    // Colunas Jaquim (Sul +Z) e Boaz (Norte -Z)
    this._circle(ctx, 42.5, 5.5, 1.91, '#c28542', '#ffd28c', 1.8);
    this._circle(ctx, 42.5, -5.5, 1.91, '#c28542', '#ffd28c', 1.8);
    this._label(ctx, 42.5, 9.2, this.labelFor('pillar_jachin', 'Jaquim (Sul)'), { color: '#ffcb7d', size: 10, bold: true });
    this._label(ctx, 42.5, -9.2, this.labelFor('pillar_boaz', 'Boaz (Norte)'), { color: '#ffcb7d', size: 10, bold: true });

    // Altar de Holocausto (20×20) + Rampa Sul
    this._rect(ctx, 58, -10, 78, 10, 'rgba(194, 133, 66, 0.35)', '#e09b50', 2);
    this._rect(ctx, 62, -6, 74, 6, 'rgba(255, 110, 40, 0.38)', '#ff8c42', 1);
    this._rect(ctx, 65.8, 10, 70.2, 24, 'rgba(194, 133, 66, 0.25)', '#c28542', 1);
    this._label(ctx, 68, 0, this.labelFor('bronze_altar', 'Altar (20×20)'), { color: '#ffd9b3', size: 10, bold: true });

    // Mar de Fundição (Ø 10 côv, Sudeste) + 12 Bois nas 4 direções
    for (const [ox, oz] of [
      [52, 13.5], [52, 22.5], [47.5, 18], [56.5, 18],
    ]) {
      this._circle(ctx, ox, oz, 0.9, '#8c5a2b', '#d9a060', 1);
    }
    this._circle(ctx, 52, 18, 5.0, 'rgba(29, 108, 148, 0.55)', '#e09b50', 2.2);
    this._label(ctx, 52, 18, this.labelFor('molten_sea', 'Mar Ø10'), { color: '#bde8ff', size: 10, bold: true });

    // 10 Pias Móveis (5 Sul + 5 Norte)
    for (const lx of [2, 11, 20, 29, 38]) {
      for (const sz of [-29, 29]) {
        this._rect(ctx, lx - 2, sz - 2, lx + 2, sz + 2, 'rgba(194, 133, 66, 0.25)', '#c28542', 1);
        this._circle(ctx, lx, sz, 2.0, 'rgba(29, 108, 148, 0.45)', '#e5a764', 1.2);
      }
    }

    // Rótulos internos
    this._label(ctx, -20, -4.5, this.labelFor('holy_of_holies', 'SANTO DOS SANTOS'), { color: '#ffe58f', size: 10, bold: true });
    this._label(ctx, 10, 0, this.labelFor('holy_place', 'LUGAR SANTO (40×20)'), { color: '#ffe58f', size: 11, bold: true });
    this._label(ctx, 35, 0, this.labelFor('porch_ulam', 'Pórtico'), { color: '#e6d7bb', size: 10, bold: true });
    this._label(ctx, 35, -45, 'NORTE (0° · Lado Esquerdo)', { color: '#9cd0ff', size: 11, bold: true });
    this._label(ctx, 35, 45, 'SUL (180° · Lado Direito · Dir. Trópico de Câncer)', { color: '#ffba75', size: 11, bold: true });

    // Cotas técnicas dinâmicas
    this._dimLine(ctx, -30, -29, -10, -29, this.fmtDim(20));
    this._dimLine(ctx, -10, -29, 30, -29, this.fmtDim(40));
    this._dimLine(ctx, 30, -29, 40, -29, this.fmtDim(10));
    this._dimLine(ctx, -30, 35, 30, 35, `Casa Principal: ${this.fmtDim(60)}`);
    this._dimLine(ctx, 58, -16, 78, -16, this.fmtDim(20));
    this._dimLine(ctx, -65, 57, 135, 57, `Átrio Interno: ${this.fmtDim(200)}`);

    this._drawSolarOverlay2D(ctx);
    this._drawSelectionHighlight(ctx);
  }

  // =========================================================================
  // VISTA 2: 2º E 3º ANDARES DAS CÂMARAS LATERAIS (5 → 6 → 7 CÔVADOS)
  // =========================================================================
  _drawUpperPlan(ctx, w, h) {
    // Mostra metade Norte como 2º Andar (6 côv) e metade Sul como 3º Andar (7 côv) + Câmara Superior acima do Dvir!
    this._label(ctx, 0, -32, 'CÂMARAS LATERAIS: ALARGAMENTO POR RESSALTOS (1 Rs 6:6)', {
      color: '#f6d478',
      size: 12,
      bold: true,
    });

    // Parede do 2º andar (Norte): espessura 5 (10..15) => câmara livre de 15..21 = 6 côvados!
    this._rect(ctx, -35, -15, 30, -10, '#c8b492', '#e5d4b3', 1.2);
    this._rect(ctx, -41, -21, 30, -15, 'rgba(134, 197, 255, 0.16)', '#7ec4ff', 1.5);
    this._label(ctx, -5, -18, '2º Andar (Norte) — Largura: ' + this.fmtDim(6), { color: '#aee0ff', size: 11, bold: true });

    // Parede do 3º andar (Sul): espessura 4 (10..14) => câmara livre de 14..21 = 7 côvados!
    this._rect(ctx, -34, 10, 30, 14, '#c8b492', '#e5d4b3', 1.2);
    this._rect(ctx, -41, 14, 30, 21, 'rgba(246, 201, 91, 0.18)', '#f6c95b', 1.5);
    this._label(ctx, -5, 17.5, '3º Andar (Sul) — Largura: ' + this.fmtDim(7), { color: '#ffe58f', size: 11, bold: true });

    // Parede externa constante em +/-21..23
    this._rect(ctx, -43, -23, 30, -21, '#9c8a6c');
    this._rect(ctx, -43, 21, 30, 23, '#9c8a6c');
    this._rect(ctx, -43, -21, -41, 21, '#9c8a6c');

    // Divisórias das câmaras
    for (let dx = -24; dx <= 24; dx += 12) {
      this._rect(ctx, dx - 0.2, -21, dx + 0.2, -15, '#7c5c38');
      this._rect(ctx, dx - 0.2, 14, dx + 0.2, 21, '#7c5c38');
    }

    // Escada em caracol (1 Rs 6:8)
    this._circle(ctx, 6.5, 18.5, 1.8, 'rgba(212, 140, 65, 0.35)', '#ffd07b', 1.5);
    this._label(ctx, 6.5, 25, 'Escada em caracol (Sul)', { color: '#ffd07b', size: 10 });

    // Câmara Superior acima do Santo dos Santos (2 Cr 3:9) + Vão alto do Lugar Santo
    this._rect(ctx, -30, -10, -10, 10, 'rgba(246, 201, 91, 0.25)', '#f6c95b', 2);
    this._label(ctx, -20, 0, 'Câmara Superior (2 Cr 3:9)\n20×20×10 côv', { color: '#ffe58f', size: 10, bold: true });

    this._rect(ctx, -10, -10, 30, 10, 'rgba(255, 255, 255, 0.04)', '#d8ab46', 1.2);
    this._label(ctx, 10, 0, 'Vão Superior do Lugar Santo (Janelas de Clerestório)', { color: '#c9bea8', size: 10 });

    this._dimLine(ctx, 34, -21, 34, -15, this.fmtDim(6));
    this._dimLine(ctx, 34, 14, 34, 21, this.fmtDim(7));
    this._dimLine(ctx, -30, 27, -10, 27, this.fmtDim(20));
  }

  // =========================================================================
  // VISTA 3: CORTE LONGITUDINAL LESTE–OESTE (ELEVAÇÃO EM CÔVADOS)
  // =========================================================================
  _drawLongitudinalSection(ctx, w, h) {
    // Em vista de corte: world.x = eixo L-O, world.y = -altura (para cima é negativo no canvas!)
    // Linha do chão do Átrio (altura = 0)
    const groundL = this.worldToScreen(-60, 0);
    const groundR = this.worldToScreen(110, 0);
    ctx.strokeStyle = '#8b7a5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(groundL.x, groundL.y);
    ctx.lineTo(groundR.x, groundR.y);
    ctx.stroke();

    // Pódio de pedra (y = 0..6) e escadaria Leste
    this._rect(ctx, -43, -6, 44.5, 0, 'rgba(180, 162, 132, 0.35)', '#c8b492', 1.5);
    for (let s = 0; s < 10; s++) {
      this._rect(ctx, 44.5 + s * 0.6, -(6 - s * 0.6), 44.5 + (s + 1) * 0.6, 0, 'rgba(180, 162, 132, 0.3)', '#c8b492', 0.8);
    }

    // Santo dos Santos (x = -30..-10, alt = 6..26) + Câmara Superior (26..36)
    this._rect(ctx, -30, -26, -10, -6, 'rgba(246, 201, 91, 0.22)', '#f6c95b', 2);
    this._rect(ctx, -30, -36, -10, -26, 'rgba(218, 165, 58, 0.14)', '#d8ab46', 1.5);
    this._label(ctx, -20, -31, 'Câmara Superior (10 côv)', { color: '#ffd977', size: 10 });

    // Lugar Santo (x = -10..+30, alt = 6..36)
    this._rect(ctx, -10, -36, 30, -6, 'rgba(218, 165, 58, 0.1)', '#d8ab46', 1.8);
    // Janelas de clerestório
    for (const wx of [-5.5, 0.5, 6.5, 12.5, 18.5, 24.5]) {
      this._rect(ctx, wx - 0.9, -31.5, wx + 0.9, -27.5, 'rgba(155, 212, 255, 0.35)', '#9cd0ff', 1);
    }

    // Pórtico Ulam (30 ou 120 côvados!)
    const pTop = -(6 + this.porchHeight);
    this._rect(ctx, 30, pTop, 40, -6, 'rgba(200, 180, 145, 0.16)', '#e5d4b3', 2);
    this._label(ctx, 35, pTop - 4, `Pórtico: ${this.fmtDim(this.porchHeight)}`, { color: '#ffe58f', size: 11, bold: true });

    // Querubim (10 côv) e Arca (1.5 côv) no Santo dos Santos
    this._rect(ctx, -22, -16, -20, -6, 'rgba(255, 215, 80, 0.55)', '#ffe58f', 1.2);
    this._rect(ctx, -21.75, -7.75, -20.25, -6.25, '#fff0a6', '#ffd24d', 1.2);
    this._label(ctx, -21, -18.5, 'Querubins (10 côv)', { color: '#ffe58f', size: 9 });

    // Altar de Incenso (2 côv) e Candelabro (2.5 côv)
    this._rect(ctx, -7, -8, -6, -6, '#ffd24d');
    for (const cx of [-1, 4.5, 10, 15.5, 21]) {
      this._rect(ctx, cx - 0.5, -8.6, cx + 0.5, -6, '#ffd24d');
    }

    // Coluna Jaquim/Boaz (18 + 5 côv)
    this._rect(ctx, 41.3, -24, 43.7, -6, 'rgba(194, 133, 66, 0.65)', '#ffd08a', 1.5);
    this._rect(ctx, 40.7, -29, 44.3, -24, 'rgba(220, 155, 80, 0.7)', '#ffd08a', 1.5);
    this._label(
      ctx,
      42.5,
      -31.5,
      `${this.labelFor('pillar_jachin', 'Jaquim')}/${this.labelFor('pillar_boaz', 'Boaz')} (18+5)`,
      { color: '#ffcb7d', size: 9 }
    );

    // Altar de Holocausto (20×10 côv)
    this._rect(ctx, 58, -10, 78, 0, 'rgba(194, 133, 66, 0.45)', '#e09b50', 2);
    this._label(ctx, 68, -5, 'Altar (10 côv alt)', { color: '#ffd9b3', size: 10, bold: true });

    // Feixe de elevação solar atual
    const preset = SOLAR_PRESETS[this.solarPreset] || SOLAR_PRESETS.equinox_autumn;
    const sun = computeSunPosition(preset.declinationDeg, this.solarHour);
    if (sun.elDeg > 0 && sun.azDeg < 180) {
      const elRad = (sun.elDeg * Math.PI) / 180;
      const startX = 110;
      const startY = -12 - Math.tan(elRad) * (110 - 10);
      const p1 = this.worldToScreen(startX, startY);
      const p2 = this.worldToScreen(10, -12);
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 214, 92, 0.78)';
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }

    // Caminho e feixe de elevação lunar atual no corte longitudinal
    if (this.showMoon) {
      const moonSummary = computeMoonSummary(this.solarPreset, this.lunarPhase, 48);
      const secR = this.porchHeight === 120 ? 115 : 85;
      ctx.save();
      ctx.strokeStyle = 'rgba(124, 196, 255, 0.58)';
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      moonSummary.arc.forEach((p, idx) => {
        const az = (p.azDeg * Math.PI) / 180;
        const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
        const wx = 10 + secR * Math.cos(el) * Math.sin(az);
        const wy = -12 - secR * Math.sin(el);
        const sp = this.worldToScreen(wx, wy);
        if (idx === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();

      // Rótulo no topo do caminho lunar no corte
      const peakPt = this.worldToScreen(10, -12 - secR * Math.sin((moonSummary.culminationElDeg * Math.PI) / 180));
      ctx.fillStyle = '#93c5fd';
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `Caminho da Lua (máx. ${moonSummary.culminationElDeg.toFixed(1)}° · ${moonSummary.phase.shortName})`,
        peakPt.x,
        peakPt.y - 10
      );

      const moon = computeMoonPosition(this.solarPreset, this.lunarPhase, this.solarHour);
      if (moon.elDeg > 0) {
        const az = (moon.azDeg * Math.PI) / 180;
        const el = (moon.elDeg * Math.PI) / 180;
        const mx = 10 + secR * Math.cos(el) * Math.sin(az);
        const my = -12 - secR * Math.sin(el);
        const p1 = this.worldToScreen(mx, my);
        const p2 = this.worldToScreen(10, -12);

        ctx.strokeStyle = 'rgba(186, 230, 253, 0.8)';
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#dbeafe';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // Cotas verticais e horizontais
    this._dimLine(ctx, -34, -6, -34, -26, this.fmtDim(20));
    this._dimLine(ctx, -39, 0, -39, -36, `Pódio+Casa: ${this.fmtDim(36)}`);
    this._dimLine(ctx, -30, 8, 30, 8, `Nave+Dvir: ${this.fmtDim(60)}`);
    this._dimLine(ctx, 82, 0, 82, -10, this.fmtDim(10));
  }

  // =========================================================================
  // VISTA 4: MAPA GEOGRÁFICO, SOLAR & TRÓPICO DE CÂNCER (JERUSALÉM)
  // =========================================================================
  _drawJerusalemSolarMap(ctx, w, h) {
    // Curvas topográficas estilizadas de Jerusalém (Monte Moriá, Cedrom, Oliveiras, Ofel)
    ctx.save();
    // Vale do Cedrom (Leste)
    this._rect(ctx, 225, -240, 325, 240, 'rgba(30, 70, 98, 0.22)', 'rgba(100, 170, 210, 0.25)', 1);
    this._label(ctx, 275, -150, 'VALE DO CEDROM', { color: '#8ac7e8', size: 11, bold: true });

    // Monte das Oliveiras (+X > 330)
    this._rect(ctx, 330, -240, 460, 240, 'rgba(110, 145, 85, 0.16)', 'rgba(155, 200, 120, 0.25)', 1);
    this._label(ctx, 390, -120, 'MONTE DAS OLIVEIRAS\n(~815 m alt)', { color: '#b4dc9b', size: 11, bold: true });

    // Cidade de Davi / Ofel ao Sul (+Z > 115)
    this._rect(ctx, -90, 115, 175, 250, 'rgba(180, 140, 95, 0.12)', 'rgba(210, 170, 120, 0.25)', 1);
    this._label(ctx, 42, 185, 'CIDADE DE DAVI / OFEL (SUL)', { color: '#d7c39f', size: 11, bold: true });

    // Esplanada do Moriá & Templo em escala
    this._rect(ctx, -120, -105, 200, 105, 'rgba(200, 182, 152, 0.12)', '#bfa986', 2);
    this._rect(ctx, -65, -50, 135, 50, 'rgba(200, 182, 152, 0.16)', '#d4a84b', 1.5);
    this._rect(ctx, -43, -23, 44.5, 23, 'rgba(246, 201, 91, 0.35)', '#f6c95b', 2);
    this._rect(ctx, 58, -10, 78, 10, 'rgba(224, 155, 80, 0.5)', '#e09b50', 1.5);

    // Rosa dos Ventos monumental (raio 190 côvados centrado em x=35, z=0)
    this._circle(ctx, 35, 0, 190, null, 'rgba(212, 168, 75, 0.45)', 1.5);

    // Linhas de Equinócio e Solstícios
    const drawRay = (azDeg, color, label) => {
      const rad = (azDeg * Math.PI) / 180;
      const x2 = 35 + Math.sin(rad) * 215;
      const y2 = -Math.cos(rad) * 215;
      const p1 = this.worldToScreen(35, 0);
      const p2 = this.worldToScreen(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = '600 10px Inter, sans-serif';
      ctx.textAlign = x2 >= 35 ? 'left' : 'right';
      ctx.fillText(label, p2.x + (x2 >= 35 ? 6 : -6), p2.y);
    };

    drawRay(90, '#f6c95b', 'Equinócio Nascente (90,0° L)');
    drawRay(270, '#f6c95b', 'Equinócio Poente (270,0° O)');
    drawRay(62.1, '#f59e0b', 'Solstício Verão (62,1°)');
    drawRay(297.9, '#f59e0b', 'Pôr Verão (297,9°)');
    drawRay(117.9, '#38bdf8', 'Solstício Inverno (117,9°)');
    drawRay(242.1, '#38bdf8', 'Pôr Inverno (242,1°)');
    drawRay(0, '#9cd0ff', 'Norte (0°)');
    drawRay(180, '#ff9c5c', 'Sul (180°) · Dir. Trópico de Câncer');

    const moonSummary = computeMoonSummary(this.solarPreset, this.lunarPhase, 64);
    if (this.showMoon) {
      drawRay(
        moonSummary.moonriseAzDeg,
        '#7cc4ff',
        `Nascer Lua ${formatHour(moonSummary.moonriseHour)} (${moonSummary.moonriseAzDeg.toFixed(1)}°)`
      );
      drawRay(
        moonSummary.moonsetAzDeg,
        '#7cc4ff',
        `Pôr Lua ${formatHour(moonSummary.moonsetHour)} (${moonSummary.moonsetAzDeg.toFixed(1)}°)`
      );
    }

    this._drawSolarOverlay2D(ctx, { originX: 35, pathRadius: 188, showSunPath: true });

    // Painel explicativo fixo no canto superior esquerdo do mapa sobre o Trópico de Câncer e a Lua
    const boxW = 325;
    const boxH = 152;
    ctx.fillStyle = 'rgba(11, 15, 24, 0.92)';
    ctx.strokeStyle = 'rgba(212, 168, 75, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(14, 14, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f6d478';
    ctx.font = '700 12px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Jerusalém, Trópico de Câncer & Caminho da Lua', 26, 34);

    ctx.fillStyle = '#d4d9e3';
    ctx.font = '400 11px Inter, sans-serif';
    ctx.fillText(`• Monte Moriá: 31°46'41" N, 35°14'07" E`, 26, 54);
    ctx.fillText(`• Trópico de Câncer: 23°26'12" N (+8,34° / ~${JERUSALEM_COORDS.distToTropicKm} km ao Sul)`, 26, 72);
    ctx.fillText('• Meio-dia solar culmina SEMPRE ao Sul (34,8° a 81,7°)', 26, 90);
    ctx.fillText('• Equinócios (Etanim/Nisã): Sol nasce exato a 90,0° Leste', 26, 108);
    ctx.fillText('  atravessando o Altar, Pórtico e eixo do Santo dos Santos.', 26, 124);
    ctx.fillStyle = '#93c5fd';
    ctx.fillText(
      `• Lua (${moonSummary.phase.shortName}): nasce ${formatHour(moonSummary.moonriseHour)} · culmina ${moonSummary.culminationElDeg.toFixed(1)}° (Sul)`,
      26,
      144
    );

    ctx.restore();
  }

  _drawRuler(ctx) {
    const p1 = this.worldToScreen(this.rulerStart.x, this.rulerStart.y);
    const p2 = this.worldToScreen(this.rulerEnd.x, this.rulerEnd.y);
    const distCubits = Math.hypot(this.rulerEnd.x - this.rulerStart.x, this.rulerEnd.y - this.rulerStart.y);
    const distMeters = distCubits * CUBIT_STANDARDS[this.cubitStandard].meters;

    ctx.save();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    for (const pt of [p1, p2]) {
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2 - 14;
    const txt = `${distCubits.toFixed(1)} côv (${distMeters.toFixed(2)} m)`;
    ctx.font = '600 11px Inter, sans-serif';
    const tw = ctx.measureText(txt).width + 12;
    ctx.fillStyle = 'rgba(10, 20, 16, 0.92)';
    ctx.fillRect(mx - tw / 2, my - 9, tw, 18);
    ctx.strokeStyle = '#4ade80';
    ctx.strokeRect(mx - tw / 2, my - 9, tw, 18);
    ctx.fillStyle = '#86efac';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, mx, my);
    ctx.restore();
  }

  _drawScaleBar(ctx, w, h) {
    // Barra de escala gráfica no canto inferior direito
    const cubitsBar = this.zoom < 2 ? 50 : this.zoom < 5 ? 20 : 10;
    const pxLen = cubitsBar * this.zoom;
    const meters = cubitsBar * CUBIT_STANDARDS[this.cubitStandard].meters;

    const x2 = w - 20;
    const x1 = x2 - pxLen;
    const y = h - 22;

    ctx.save();
    ctx.fillStyle = 'rgba(11, 15, 24, 0.85)';
    ctx.fillRect(x1 - 12, y - 22, pxLen + 24, 34);

    ctx.strokeStyle = '#f6c95b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y - 5);
    ctx.lineTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.lineTo(x2, y - 5);
    ctx.stroke();

    ctx.fillStyle = '#f6e8c8';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${cubitsBar} côvados = ${meters.toFixed(2)} m`, (x1 + x2) / 2, y - 12);
    ctx.restore();
  }
}
