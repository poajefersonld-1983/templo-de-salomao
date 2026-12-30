import './style.css';
import { TempleSceneManager } from './three/sceneManager.js';
import { Plan2DRenderer } from './map2d/plan2DRenderer.js';
import { SatelliteRenderer } from './satellite/satelliteRenderer.js';
import { UIController } from './ui/uiController.js';
import { computeDaySummary, computeMoonSummary, SOLAR_PRESETS } from './data/astronomy.js';
import { CUBIT_STANDARDS, STRUCTURE_MAP } from './data/scriptureData.js';

const CUSTOM_NAMES_KEY = 'templo_salomao_custom_names_v1';

function loadCustomNames() {
  try {
    const raw = localStorage.getItem(CUSTOM_NAMES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveCustomNames(map) {
  try {
    localStorage.setItem(CUSTOM_NAMES_KEY, JSON.stringify(map));
  } catch {
    // Ignora se localStorage estiver indisponível
  }
}

const state = {
  viewMode: '3d', // '3d' | '2d' | 'split'
  cubitStandard: 'standard', // 'standard' | 'royal'
  porchHeight: 30, // 30 | 120
  inspectMode: 'complete',
  solarPreset: 'equinox_autumn',
  lunarLocked: true,
  lunarPhase: SOLAR_PRESETS.equinox_autumn.lockedLunarPhase,
  solarHour: 7.25,
  solarPlaying: false,
  showMoon: true,
  selectedStructureId: 'holy_of_holies',
  customNames: loadCustomNames(),
};

const stageEl = document.getElementById('stage-area');
const canvas3D = document.getElementById('canvas-3d');
const labelsOverlay = document.getElementById('labels-3d-overlay');
const hoverTooltip = document.getElementById('hover-tooltip-3d');
const canvas2D = document.getElementById('canvas-2d');
const hud2DCoords = document.getElementById('hud-2d-coords');
const canvasSat = document.getElementById('canvas-sat');
const hudSatCoords = document.getElementById('hud-sat-coords');

let ui;
let scene3D;
let plan2D;
let satView;

function selectStructure(id, flyCamera = false) {
  if (!STRUCTURE_MAP[id]) return;
  state.selectedStructureId = id;
  plan2D.selectedId = id;
  plan2D.render();
  ui.renderInspector();
  ui.renderCatalog();
  ui.activateRightTab('inspector');

  if (flyCamera && STRUCTURE_MAP[id].cameraPreset) {
    const { pos, target } = STRUCTURE_MAP[id].cameraPreset;
    scene3D.flyTo(pos, target);
  }
}

scene3D = new TempleSceneManager(canvas3D, labelsOverlay, hoverTooltip, {
  onSelectStructure: (id) => selectStructure(id, false),
  onCompassUpdate: (yawDeg) => ui?.updateCompass(yawDeg),
});

plan2D = new Plan2DRenderer(canvas2D, hud2DCoords, {
  onSelectStructure: (id) => selectStructure(id, false),
});

satView = new SatelliteRenderer(canvasSat, hudSatCoords, {
  onSelectStructure: (id) => selectStructure(id, false),
});

function applySolarUpdate() {
  if (state.lunarLocked) {
    const preset = SOLAR_PRESETS[state.solarPreset] || SOLAR_PRESETS.equinox_autumn;
    if (preset.lockedLunarPhase) {
      state.lunarPhase = preset.lockedLunarPhase;
    }
  }
  const { sunPos, summary, moonPos, moonSummary } = scene3D.updateSolar(
    state.solarPreset,
    state.solarHour,
    state.lunarPhase
  );
  plan2D.solarPreset = state.solarPreset;
  plan2D.lunarPhase = state.lunarPhase;
  plan2D.solarHour = state.solarHour;
  plan2D.showMoon = state.showMoon;
  plan2D.render();

  satView.solarPreset = state.solarPreset;
  satView.lunarPhase = state.lunarPhase;
  satView.solarHour = state.solarHour;
  satView.showMoon = state.showMoon;
  satView.render();

  ui.syncLunarLockUI(state.solarPreset, state.lunarPhase, state.lunarLocked);
  ui.updateSolarTelemetry(sunPos, summary, state.solarHour, state.solarPlaying, moonPos, moonSummary);
}

ui = new UIController(state, {
  setViewMode: (mode) => {
    state.viewMode = mode;
    stageEl.dataset.mode = mode;
    const isSat = mode.startsWith('sat_');
    const is3DSat = mode === '3d_sat';
    const badge3D = document.getElementById('badge-3d-status');

    if (mode === '3d' || mode === 'split' || is3DSat) {
      scene3D.setSatellite3DMode(is3DSat, CUBIT_STANDARDS[state.cubitStandard].meters);
      if (badge3D) {
        badge3D.textContent = is3DSat
          ? '3D no Satélite Didático (Jerusalém · Zoom 19) · Arraste para girar 360° · Scroll para zoom'
          : 'Vista 3D · Arraste para girar 360° · Scroll para zoom · Clique para inspecionar';
      }
    }
    if (isSat) {
      satView.setMode(mode);
      ui.syncSatelliteToolbar(mode, satView.showLandmarks);
    }
    requestAnimationFrame(() => {
      scene3D.resize();
      plan2D.resize();
      satView.resize();
      if (mode === '2d' || mode === 'split') {
        plan2D.resetCamera();
      }
    });
  },
  setCubitStandard: (std) => {
    state.cubitStandard = std;
    plan2D.cubitStandard = std;
    plan2D.render();
    satView.cubitStandard = std;
    satView.render();
    scene3D.updateSatelliteScale(CUBIT_STANDARDS[std].meters);
    ui.renderInspector();
  },
  setPorchHeight: (heightCubits) => {
    state.porchHeight = heightCubits;
    scene3D.setPorchHeight(heightCubits);
    plan2D.porchHeight = heightCubits;
    if (plan2D.viewType === 'section') {
      plan2D.resetCamera();
    } else {
      plan2D.render();
    }
    ui.renderInspector();
  },
  setInspectMode: (mode) => {
    state.inspectMode = mode;
    scene3D.setInspectMode(mode);
  },
  setHeightSlice: (val) => {
    scene3D.setHeightSlice(val);
  },
  flyToPreset: (presetName) => {
    scene3D.flyToPreset(presetName);
  },
  flyTo: (pos, target) => {
    if (state.viewMode === '2d' || state.viewMode.startsWith('sat_')) {
      state.viewMode = '3d';
      stageEl.dataset.mode = '3d';
      document.querySelectorAll('#view-mode-group .seg-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.view === '3d');
      });
      requestAnimationFrame(() => {
        scene3D.resize();
        scene3D.flyTo(pos, target);
      });
    } else {
      scene3D.flyTo(pos, target);
    }
  },
  setSolar: (presetId, hour) => {
    state.solarPreset = presetId;
    state.solarHour = hour;
    if (state.lunarLocked) {
      const preset = SOLAR_PRESETS[presetId] || SOLAR_PRESETS.equinox_autumn;
      if (preset.lockedLunarPhase) state.lunarPhase = preset.lockedLunarPhase;
    }
    applySolarUpdate();
  },
  setLunarPhase: (lunarPhase) => {
    if (state.lunarLocked) return;
    state.lunarPhase = lunarPhase;
    applySolarUpdate();
  },
  toggleLunarLock: () => {
    state.lunarLocked = !state.lunarLocked;
    if (state.lunarLocked) {
      const preset = SOLAR_PRESETS[state.solarPreset] || SOLAR_PRESETS.equinox_autumn;
      if (preset.lockedLunarPhase) state.lunarPhase = preset.lockedLunarPhase;
    }
    applySolarUpdate();
  },
  jumpSolar: (phase) => {
    const preset = SOLAR_PRESETS[state.solarPreset] || SOLAR_PRESETS.equinox_autumn;
    const summary = computeDaySummary(preset.declinationDeg, 32);
    if (phase === 'sunrise') state.solarHour = summary.sunriseHour + 0.25;
    if (phase === 'noon') state.solarHour = 12.0;
    if (phase === 'sunset') state.solarHour = summary.sunsetHour - 0.25;
    if (phase === 'night') state.solarHour = 0.0;
    if (phase === 'lunar_rise' || phase === 'lunar_high') {
      const moonSummary = computeMoonSummary(state.solarPreset, state.lunarPhase, 32);
      state.solarHour =
        phase === 'lunar_rise'
          ? (moonSummary.moonriseHour + 0.45) % 24
          : moonSummary.culminationHour;
    }
    applySolarUpdate();
  },
  toggleSolarPlay: () => {
    state.solarPlaying = !state.solarPlaying;
    applySolarUpdate();
  },
  setLayers: (layers) => {
    scene3D.setLayers(layers);
    if (layers.moon !== undefined) {
      state.showMoon = layers.moon;
      plan2D.showMoon = layers.moon;
      plan2D.render();
      applySolarUpdate();
    }
  },
  setMap2DView: (viewType) => {
    plan2D.setViewType(viewType);
  },
  toggle2DRuler: () => {
    plan2D.rulerMode = !plan2D.rulerMode;
    if (!plan2D.rulerMode) {
      plan2D.rulerStart = null;
      plan2D.rulerEnd = null;
      plan2D.render();
    }
    canvas2D.style.cursor = plan2D.rulerMode ? 'crosshair' : 'grab';
    return plan2D.rulerMode;
  },
  toggle2DGrid: () => {
    plan2D.showGrid = !plan2D.showGrid;
    plan2D.render();
    return plan2D.showGrid;
  },
  toggle2DDims: () => {
    plan2D.showDims = !plan2D.showDims;
    plan2D.render();
    return plan2D.showDims;
  },
  zoom2D: (factor) => plan2D.zoomBy(factor),
  reset2D: () => plan2D.resetCamera(),
  setSatHypothesis: (hyp) => {
    satView.hypothesis = hyp;
    satView.render();
  },
  setSatOpacity: (val) => {
    satView.overlayOpacity = val;
    satView.render();
  },
  toggleSatLandmarks: () => {
    satView.showLandmarks = !satView.showLandmarks;
    satView.render();
    return satView.showLandmarks;
  },
  toggleSatAstro: () => {
    satView.showAstro = !satView.showAstro;
    satView.render();
    return satView.showAstro;
  },
  zoomSat: (factor) => satView.zoomBy(factor),
  resetSat: () => satView.resetCamera(),
  selectStructure,
  setCustomName: (id, rawName) => {
    if (!STRUCTURE_MAP[id]) return;
    const trimmed = String(rawName ?? '').trim();
    if (!trimmed || trimmed === STRUCTURE_MAP[id].name) {
      delete state.customNames[id];
    } else {
      state.customNames[id] = trimmed;
    }
    saveCustomNames(state.customNames);
    scene3D.setCustomNames(state.customNames);
    plan2D.setCustomNames(state.customNames);
    satView.setCustomNames(state.customNames);
    ui.renderInspector();
    ui.renderCatalog();
  },
  onLayoutChange: () => {
    setTimeout(() => {
      scene3D.resize();
      plan2D.resize();
      satView.resize();
    }, 220);
  },
});

// Aplica nomes personalizados salvos e inicializa telemetria solar
scene3D.setCustomNames(state.customNames);
plan2D.setCustomNames(state.customNames);
satView.setCustomNames(state.customNames);
applySolarUpdate();

const ro = new ResizeObserver(() => {
  scene3D.resize();
  plan2D.resize();
  satView.resize();
});
ro.observe(stageEl);

// Loop contínuo de animação 24h (Sol e Lua) quando o usuário clica em "Animar Ciclo 24h"
let lastTick = performance.now();
function tickSolar(now) {
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  if (state.solarPlaying) {
    state.solarHour = (state.solarHour + dt * 1.45) % 24;
    applySolarUpdate();
  }
  requestAnimationFrame(tickSolar);
}
requestAnimationFrame(tickSolar);
