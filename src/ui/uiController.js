import {
  CATEGORY_LABELS,
  CUBIT_STANDARDS,
  FIDELITY_LABELS,
  FIDELITY_MATRIX,
  STRUCTURE_MAP,
  STRUCTURES,
} from '../data/scriptureData.js';
import { cardinalLabel, formatHour, SOLAR_PRESETS } from '../data/astronomy.js';
import { DEFAULT_LABEL_TEXTS } from '../three/sceneManager.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export class UIController {
  constructor(state, callbacks) {
    this.state = state;
    this.cb = callbacks;

    this.tabInspector = document.getElementById('tab-inspector');
    this.tabCatalog = document.getElementById('tab-catalog');
    this.tabFidelity = document.getElementById('tab-fidelity');
    this.catalogSearch = '';

    this._bindControls();
    this.renderInspector();
    this.renderCatalog();
    this.renderFidelity();
  }

  _setSegmentedActive(groupId, attrName, value) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll('.seg-btn, .chip-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset[attrName] === String(value));
    });
  }

  _bindControls() {
    // Modo de visualização: 3D / 2D / Dividido
    document.getElementById('view-mode-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-view]');
      if (!btn) return;
      this.cb.setViewMode(btn.dataset.view);
      this._setSegmentedActive('view-mode-group', 'view', btn.dataset.view);
    });

    // Padrão de côvado
    document.getElementById('cubit-standard-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cubit]');
      if (!btn) return;
      this.cb.setCubitStandard(btn.dataset.cubit);
      this._setSegmentedActive('cubit-standard-group', 'cubit', btn.dataset.cubit);
    });

    // Altura do Pórtico (30 vs 120 côv)
    document.getElementById('porch-height-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-porch]');
      if (!btn) return;
      const h = Number(btn.dataset.porch);
      this.cb.setPorchHeight(h);
      this._setSegmentedActive('porch-height-group', 'porch', h);
    });

    // Inspeção 3D
    document.getElementById('inspect-mode-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-inspect]');
      if (!btn) return;
      this.cb.setInspectMode(btn.dataset.inspect);
      this._setSegmentedActive('inspect-mode-group', 'inspect', btn.dataset.inspect);
    });

    // Slider de corte vertical
    const sliceSlider = document.getElementById('height-slice-slider');
    const sliceVal = document.getElementById('height-slice-val');
    sliceSlider.addEventListener('input', () => {
      const val = Number(sliceSlider.value);
      sliceVal.textContent = val >= 40 ? 'Desligado (40+ côv)' : `Até ${val} côvados`;
      this.cb.setHeightSlice(val);
    });

    // Câmeras rápidas
    document.getElementById('camera-presets-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cam]');
      if (!btn) return;
      this.cb.flyToPreset(btn.dataset.cam);
    });

    // Simulador solar e lunar
    const solarSelect = document.getElementById('solar-preset-select');
    const lunarSelect = document.getElementById('lunar-phase-select');
    const solarHourSlider = document.getElementById('solar-hour-slider');
    solarSelect.addEventListener('change', () => {
      const presetId = solarSelect.value;
      const preset = SOLAR_PRESETS[presetId];
      if (preset) {
        solarHourSlider.value = preset.defaultHour;
        this.cb.setSolar(presetId, preset.defaultHour);
      }
    });

    lunarSelect.addEventListener('change', () => {
      this.cb.setLunarPhase(lunarSelect.value);
    });

    document.getElementById('btn-lunar-lock').addEventListener('click', () => {
      this.cb.toggleLunarLock();
    });

    solarHourSlider.addEventListener('input', () => {
      this.cb.setSolar(solarSelect.value, Number(solarHourSlider.value));
    });

    document.getElementById('btn-solar-sunrise').addEventListener('click', () => this.cb.jumpSolar('sunrise'));
    document.getElementById('btn-solar-noon').addEventListener('click', () => this.cb.jumpSolar('noon'));
    document.getElementById('btn-solar-sunset').addEventListener('click', () => this.cb.jumpSolar('sunset'));
    document.getElementById('btn-solar-night').addEventListener('click', () => this.cb.jumpSolar('night'));
    document.getElementById('btn-lunar-rise').addEventListener('click', () => this.cb.jumpSolar('lunar_rise'));
    document.getElementById('btn-lunar-high').addEventListener('click', () => this.cb.jumpSolar('lunar_high'));
    document.getElementById('btn-solar-play').addEventListener('click', () => this.cb.toggleSolarPlay());

    // Camadas visíveis
    document.getElementById('layer-geo').addEventListener('change', (e) => {
      this.cb.setLayers({ geo: e.target.checked });
    });
    document.getElementById('layer-moon').addEventListener('change', (e) => {
      this.cb.setLayers({ moon: e.target.checked });
    });
    document.getElementById('layer-labels').addEventListener('change', (e) => {
      this.cb.setLayers({ labels: e.target.checked });
    });
    document.getElementById('layer-outer-court').addEventListener('change', (e) => {
      this.cb.setLayers({ outerCourt: e.target.checked });
    });
    document.getElementById('layer-chambers').addEventListener('change', (e) => {
      this.cb.setLayers({ chambers: e.target.checked });
    });

    // Sub-vistas do Mapa 2D
    document.getElementById('map2d-view-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mapview]');
      if (!btn) return;
      this.cb.setMap2DView(btn.dataset.mapview);
      this._setSegmentedActive('map2d-view-group', 'mapview', btn.dataset.mapview);
    });

    document.getElementById('btn-2d-ruler').addEventListener('click', (e) => {
      const active = this.cb.toggle2DRuler();
      e.currentTarget.classList.toggle('active', active);
    });
    document.getElementById('btn-2d-grid').addEventListener('click', (e) => {
      const active = this.cb.toggle2DGrid();
      e.currentTarget.classList.toggle('active', active);
    });
    document.getElementById('btn-2d-dims').addEventListener('click', (e) => {
      const active = this.cb.toggle2DDims();
      e.currentTarget.classList.toggle('active', active);
    });
    document.getElementById('btn-2d-zoom-in').addEventListener('click', () => this.cb.zoom2D(1.25));
    document.getElementById('btn-2d-zoom-out').addEventListener('click', () => this.cb.zoom2D(0.8));
    document.getElementById('btn-2d-reset').addEventListener('click', () => this.cb.reset2D());

    // Controles das 3 abas de Satélite
    document.getElementById('sat-hypothesis-group').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-hyp]');
      if (!btn) return;
      this.cb.setSatHypothesis(btn.dataset.hyp);
      this._setSegmentedActive('sat-hypothesis-group', 'hyp', btn.dataset.hyp);
    });

    const satOpacitySlider = document.getElementById('sat-opacity-slider');
    const satOpacityVal = document.getElementById('sat-opacity-val');
    satOpacitySlider.addEventListener('input', () => {
      const pct = Number(satOpacitySlider.value);
      satOpacityVal.textContent = `${pct}%`;
      this.cb.setSatOpacity(pct / 100);
    });

    document.getElementById('btn-sat-landmarks').addEventListener('click', (e) => {
      const active = this.cb.toggleSatLandmarks();
      e.currentTarget.classList.toggle('active', active);
    });
    document.getElementById('btn-sat-astro').addEventListener('click', (e) => {
      const active = this.cb.toggleSatAstro();
      e.currentTarget.classList.toggle('active', active);
    });
    document.getElementById('btn-sat-zoom-in').addEventListener('click', () => this.cb.zoomSat(1.25));
    document.getElementById('btn-sat-zoom-out').addEventListener('click', () => this.cb.zoomSat(0.8));
    document.getElementById('btn-sat-reset').addEventListener('click', () => this.cb.resetSat());

    // Abas do painel direito
    document.getElementById('right-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      this.activateRightTab(btn.dataset.tab);
    });

    // Recolher/reabrir painéis
    document.querySelectorAll('[data-collapse]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const panelId = btn.dataset.collapse;
        document.getElementById(panelId).classList.add('collapsed');
        const reopenId = panelId === 'left-panel' ? 'reopen-left' : 'reopen-right';
        document.getElementById(reopenId).classList.remove('hidden');
        this.cb.onLayoutChange();
      });
    });

    document.getElementById('reopen-left').addEventListener('click', () => {
      document.getElementById('left-panel').classList.remove('collapsed');
      document.getElementById('reopen-left').classList.add('hidden');
      this.cb.onLayoutChange();
    });

    document.getElementById('reopen-right').addEventListener('click', () => {
      document.getElementById('right-panel').classList.remove('collapsed');
      document.getElementById('reopen-right').classList.add('hidden');
      this.cb.onLayoutChange();
    });

    document.getElementById('btn-toggle-panels').addEventListener('click', () => {
      const left = document.getElementById('left-panel');
      const right = document.getElementById('right-panel');
      const anyOpen = !left.classList.contains('collapsed') || !right.classList.contains('collapsed');
      left.classList.toggle('collapsed', anyOpen);
      right.classList.toggle('collapsed', anyOpen);
      document.getElementById('reopen-left').classList.toggle('hidden', !anyOpen);
      document.getElementById('reopen-right').classList.toggle('hidden', !anyOpen);
      this.cb.onLayoutChange();
    });
  }

  activateRightTab(tabId) {
    document.querySelectorAll('#right-tabs .tab-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-content').forEach((c) => {
      c.classList.toggle('active', c.id === `tab-${tabId}`);
    });
  }

  syncSatelliteToolbar(mode, showLandmarks) {
    const pill = document.getElementById('sat-mode-pill');
    const hypGroup = document.getElementById('sat-hypothesis-group');
    const opWrap = document.getElementById('sat-opacity-wrap');
    const lmBtn = document.getElementById('btn-sat-landmarks');

    const titles = {
      sat_original: 'Satélite Atual · Monte do Templo (Jerusalém)',
      sat_overlay: 'Satélite + Templo · Sobreposição sobre o Domo da Rocha',
      sat_didactic: 'Satélite Didático · Templo de Salomão sem o Domo',
    };
    if (pill && titles[mode]) pill.textContent = titles[mode];
    const isOverlay = mode === 'sat_overlay';
    hypGroup?.classList.toggle('hidden', !isOverlay);
    opWrap?.classList.toggle('hidden', !isOverlay);
    lmBtn?.classList.toggle('active', Boolean(showLandmarks));
  }

  syncLunarLockUI(solarPresetId, lunarPhaseId, lunarLocked) {
    const lunarSelect = document.getElementById('lunar-phase-select');
    const lockBtn = document.getElementById('btn-lunar-lock');
    const noteEl = document.getElementById('lunar-sync-note');
    const preset = SOLAR_PRESETS[solarPresetId] || SOLAR_PRESETS.equinox_autumn;

    if (lunarSelect) {
      lunarSelect.value = lunarPhaseId;
      lunarSelect.disabled = lunarLocked;
    }
    if (lockBtn) {
      lockBtn.classList.toggle('active', lunarLocked);
      lockBtn.textContent = lunarLocked ? '🔒 Travada à data' : '🔓 Livre (travar)';
    }
    if (noteEl) {
      noteEl.textContent = lunarLocked
        ? preset.lunarSynergyNote || '🔒 Fase lunar sincronizada à data astronômica.'
        : '🔓 Modo manual livre: você pode testar qualquer fase lunar. Clique em "Livre (travar)" para voltar à sinergia da data.';
    }
  }

  updateSolarTelemetry(sunPos, summary, solarHour, isPlaying, moonPos, moonSummary) {
    document.getElementById('solar-hour-val').textContent = formatHour(solarHour);
    document.getElementById('solar-hour-slider').value = solarHour;
    document.getElementById('tel-azimuth').textContent = `${sunPos.azDeg.toFixed(1)}° (${cardinalLabel(sunPos.azDeg)})`;
    document.getElementById('tel-elevation').textContent =
      sunPos.elDeg > 0 ? `${sunPos.elDeg.toFixed(1)}°` : 'Abaixo do horiz.';
    document.getElementById('tel-sunrise').textContent = `${summary.sunriseAzDeg.toFixed(1)}° (${cardinalLabel(summary.sunriseAzDeg)})`;
    document.getElementById('tel-noon').textContent = `${summary.noonElDeg.toFixed(1)}° (${cardinalLabel(summary.noonAzDeg)})`;

    if (moonPos && moonSummary) {
      document.getElementById('tel-moon-azimuth').textContent = `${moonPos.azDeg.toFixed(1)}° (${cardinalLabel(moonPos.azDeg)})`;
      document.getElementById('tel-moon-elevation').textContent =
        moonPos.elDeg > 0 ? `${moonPos.elDeg.toFixed(1)}°` : 'Abaixo do horiz.';
      document.getElementById('tel-moon-phase').textContent = `${moonPos.phase.shortName} (${Math.round(moonPos.illumination * 100)}%)`;
      document.getElementById('tel-moon-rise').textContent = `${formatHour(moonSummary.moonriseHour)} (${cardinalLabel(moonSummary.moonriseAzDeg)})`;
    }

    document.getElementById('btn-solar-play').textContent = isPlaying
      ? '❚❚ Pausar Ciclo 24h'
      : '▶ Animar Ciclo 24h (Sol & Lua)';
  }

  updateCompass(yawDeg) {
    const ring = document.getElementById('compass-ring');
    if (ring) {
      ring.style.transform = `rotate(${-yawDeg.toFixed(1)}deg)`;
    }
  }

  renderInspector() {
    const item = STRUCTURE_MAP[this.state.selectedStructureId] || STRUCTURES[0];
    const cubit = CUBIT_STANDARDS[this.state.cubitStandard];
    const customName = this.state.customNames?.[item.id] || '';
    const displayName = customName || item.name;
    const inputDefaultVal = customName || DEFAULT_LABEL_TEXTS[item.id] || item.name;

    const dimsHtml = item.dimensionsCubits
      .map((d) => {
        let valText = '';
        if (d.value !== null && d.value !== undefined) {
          const val = item.id === 'porch_ulam' && d.label.includes('Altura')
            ? this.state.porchHeight
            : d.value;
          const meters = (val * cubit.meters).toFixed(2);
          valText = `${val} côv (${meters} m)`;
        } else {
          valText = d.note || '—';
        }
        return `<li><span>${d.label}</span><span class="dim-val">${valText}</span></li>`;
      })
      .join('');

    const refsHtml = item.references
      .map(
        (r) => `
        <div class="verse-item">
          <span class="verse-ref">${r.verse}</span>
          <span>"${r.text}"</span>
        </div>`
      )
      .join('');

    this.tabInspector.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-header">
          <h3>${escapeHtml(displayName)}</h3>
          <span class="hebrew-sub">${item.hebrew}</span>
          <div class="badge-row">
            <span class="fidelity-badge fidelity-${item.fidelity}">${FIDELITY_LABELS[item.fidelity]}</span>
            <span class="cat-badge">${CATEGORY_LABELS[item.category]}</span>
          </div>

          <div class="rename-box">
            <label for="input-custom-name">Renomear elemento / etiqueta</label>
            <div class="rename-row">
              <input
                type="text"
                id="input-custom-name"
                class="rename-input"
                maxlength="60"
                value="${escapeHtml(inputDefaultVal)}"
                placeholder="Digite o novo nome..."
              />
              <button type="button" id="btn-save-custom-name" class="mini-btn primary">Salvar</button>
              <button type="button" id="btn-reset-custom-name" class="mini-btn" ${customName ? '' : 'disabled'} title="Voltar ao nome padrão">Restaurar</button>
            </div>
          </div>
        </div>

        <button type="button" class="focus-btn" id="btn-focus-selected">Focar Câmera 3D neste Elemento</button>

        <div class="block-card">
          <h4>Dimensões (${cubit.shortLabel} / côvado)</h4>
          <ul class="dim-list">${dimsHtml}</ul>
        </div>

        <div class="block-card">
          <h4>Referências Bíblicas</h4>
          ${refsHtml}
        </div>

        <div class="block-card">
          <h4>Descrição &amp; Materiais</h4>
          <p class="prose-text">${item.description}</p>
          <p class="prose-text" style="margin-top:6px;color:#b8c2d3;"><strong>Materiais:</strong> ${item.materials}</p>
        </div>

        <div class="inference-box">
          <strong>O que foi completado por reconstrução:</strong><br />
          ${item.inferencesNote}
        </div>
      </div>
    `;

    const renameInput = document.getElementById('input-custom-name');
    const saveRename = () => {
      this.cb.setCustomName(item.id, renameInput.value);
    };
    document.getElementById('btn-save-custom-name').addEventListener('click', saveRename);
    renameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveRename();
    });
    document.getElementById('btn-reset-custom-name').addEventListener('click', () => {
      this.cb.setCustomName(item.id, '');
    });

    document.getElementById('btn-focus-selected').addEventListener('click', () => {
      if (item.cameraPreset) {
        this.cb.flyTo(item.cameraPreset.pos, item.cameraPreset.target);
      }
    });
  }

  renderCatalog() {
    const q = this.catalogSearch.trim().toLowerCase();
    const filtered = STRUCTURES.filter((s) => {
      const effectiveName = this.state.customNames?.[s.id] || s.name;
      return (
        !q ||
        effectiveName.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.hebrew.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });

    const listHtml = filtered
      .map((s) => {
        const effectiveName = this.state.customNames?.[s.id] || s.name;
        const customTag = this.state.customNames?.[s.id] ? ' · Renomeado' : '';
        return `
        <button type="button" class="catalog-item ${s.id === this.state.selectedStructureId ? 'active' : ''}" data-select-id="${s.id}">
          <span class="catalog-item-title">${escapeHtml(effectiveName)}</span>
          <span class="catalog-item-meta">${CATEGORY_LABELS[s.category]} · ${FIDELITY_LABELS[s.fidelity]}${customTag}</span>
        </button>`;
      })
      .join('');

    this.tabCatalog.innerHTML = `
      <input type="search" id="catalog-search-input" class="search-input" placeholder="Buscar cômodo, móvel ou versículo..." value="${this.catalogSearch}" />
      <div>${listHtml}</div>
    `;

    const input = document.getElementById('catalog-search-input');
    input.addEventListener('input', (e) => {
      this.catalogSearch = e.target.value;
      this.renderCatalog();
      document.getElementById('catalog-search-input')?.focus();
    });

    this.tabCatalog.querySelectorAll('[data-select-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.selectId;
        this.cb.selectStructure(id, true);
        this.activateRightTab('inspector');
      });
    });
  }

  renderFidelity() {
    const rows = FIDELITY_MATRIX.map(
      (row) => `
      <div class="matrix-item">
        <h4>${row.element}</h4>
        <span class="matrix-ref">${row.scripture} · ${FIDELITY_LABELS[row.status]}</span>
        <p class="prose-text">${row.detail}</p>
      </div>`
    ).join('');

    this.tabFidelity.innerHTML = `
      <div class="block-card" style="margin-bottom:9px;">
        <h4>Critério de Fidelidade Bíblica</h4>
        <p class="prose-text">Todas as medidas explícitas de <strong>1 Reis 6–8</strong>, <strong>2 Crônicas 3–5</strong> e <strong>Êxodo 25–30</strong> foram modeladas em escala exata <code>1:1</code> em côvados. Onde o texto sagrado silencia (espessura do pódio, posição exata da rampa, janelas exatas ou uso da câmara superior), completamos com reconstrução arquitetônica israelita-fenícia claramente documentada abaixo.</p>
      </div>
      ${rows}
    `;
  }
}
