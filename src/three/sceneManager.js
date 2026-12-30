import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createTempleMaterials } from './textures.js';
import { buildTempleComplex } from './templeGeometry.js';
import { buildEnvironment3D } from './environment3D.js';
import { computeMoonPosition, computeSunPosition, SOLAR_PRESETS } from '../data/astronomy.js';
import { STRUCTURE_MAP } from '../data/scriptureData.js';

const CAMERA_PRESETS = {
  overview: { pos: [148, 72, 112], target: [26, 10, 0] },
  east_facade: { pos: [92, 24, 34], target: [35, 16, 0] },
  holy_place: { pos: [25, 14.5, 0], target: [-18, 12, 0] },
  holy_of_holies: { pos: [-5, 14.5, 9], target: [-21, 12, 0] },
  molten_sea: { pos: [69, 13, 35], target: [52, 4.5, 18] },
  side_chambers: { pos: [16, 22, 38], target: [5, 14, 15] },
};

const LABEL_ANCHORS = [
  { id: 'holy_of_holies', text: 'Santo dos Santos (Dvir)', pos: new THREE.Vector3(-20, 29, 0) },
  { id: 'holy_place', text: 'Lugar Santo (Hekhal)', pos: new THREE.Vector3(10, 38, 0) },
  { id: 'porch_ulam', text: 'Pórtico (Ulam)', pos: new THREE.Vector3(35, 39, 0) },
  { id: 'pillar_jachin', text: 'Jaquim (Sul)', pos: new THREE.Vector3(42.5, 31, 6.2) },
  { id: 'pillar_boaz', text: 'Boaz (Norte)', pos: new THREE.Vector3(42.5, 31, -6.2) },
  { id: 'molten_sea', text: 'Mar de Fundição', pos: new THREE.Vector3(52, 11, 18) },
  { id: 'bronze_altar', text: 'Altar de Holocausto', pos: new THREE.Vector3(68, 15, 0) },
];

export const DEFAULT_LABEL_TEXTS = Object.fromEntries(LABEL_ANCHORS.map((a) => [a.id, a.text]));

export class TempleSceneManager {
  constructor(canvas, labelsOverlay, hoverTooltip, { onSelectStructure, onCompassUpdate } = {}) {
    this.canvas = canvas;
    this.labelsOverlay = labelsOverlay;
    this.hoverTooltip = hoverTooltip;
    this.onSelectStructure = onSelectStructure;
    this.onCompassUpdate = onCompassUpdate;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x131926);
    this.scene.fog = new THREE.FogExp2(0x131926, 0.00085);

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 2200);
    this.camera.position.set(...CAMERA_PRESETS.overview.pos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.localClippingEnabled = true;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.target.set(...CAMERA_PRESETS.overview.target);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxDistance = 520;
    this.controls.minDistance = 4;
    this.controls.maxPolarAngle = Math.PI * 0.495;

    // Plano de corte horizontal (-Y <= constant)
    this.heightClipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 200);

    // Iluminação
    this.hemiLight = new THREE.HemisphereLight(0xd9e8ff, 0x5c4732, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 650;
    const d = 155;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.target.position.set(25, 8, 0);
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Luz direcional do luar para iluminação e sombras noturnas
    this.moonLight = new THREE.DirectionalLight(0xa6c8ff, 0.0);
    this.moonLight.castShadow = false;
    this.moonLight.shadow.mapSize.set(1024, 1024);
    this.moonLight.shadow.camera.near = 20;
    this.moonLight.shadow.camera.far = 650;
    this.moonLight.shadow.camera.left = -d;
    this.moonLight.shadow.camera.right = d;
    this.moonLight.shadow.camera.top = d;
    this.moonLight.shadow.camera.bottom = -d;
    this.moonLight.shadow.bias = -0.0005;
    this.moonLight.target.position.set(25, 8, 0);
    this.scene.add(this.moonLight);
    this.scene.add(this.moonLight.target);

    // Materiais e geometria
    this.materials = createTempleMaterials();
    this.temple = buildTempleComplex(this.materials);
    this.scene.add(this.temple.root);

    // Localiza o piso do Átrio Interno para torná-lo translúcido no modo 3D no Satélite
    this.innerFloorMesh = null;
    this.temple.root.traverse((obj) => {
      if (obj.isMesh && obj.userData?.structureId === 'inner_court' && obj.geometry?.parameters?.width === 200) {
        obj.material = obj.material.clone();
        this.innerFloorMesh = obj;
      }
    });

    this.env = buildEnvironment3D(this.materials);
    this.scene.add(this.env.root);

    // Estado interno
    this.showLabels = true;
    this.showChambers = true;
    this.showOuterCourt = true;
    this.satellite3DMode = false;
    this.showMoon = true;
    this.inspectMode = 'complete';
    this.porchHeight = 30;
    this.customNames = {};
    this.cameraAnim = null;
    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };

    this._initLabelsDOM();
    this._bindEvents();
    this.resize();
    this._animate();
  }

  _initLabelsDOM() {
    this.labelElements = LABEL_ANCHORS.map((anchor) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'label-3d-tag';
      btn.textContent = anchor.text;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.onSelectStructure?.(anchor.id);
      });
      this.labelsOverlay.appendChild(btn);
      return { anchor, el: btn };
    });
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      const hit = this._pickStructure();
      if (hit && STRUCTURE_MAP[hit]) {
        this.canvas.style.cursor = 'pointer';
        this.hoverTooltip.textContent = this.customNames[hit] || STRUCTURE_MAP[hit].name;
        this.hoverTooltip.style.left = `${e.clientX - rect.left + 12}px`;
        this.hoverTooltip.style.top = `${e.clientY - rect.top - 10}px`;
        this.hoverTooltip.classList.remove('hidden');
      } else {
        this.canvas.style.cursor = 'grab';
        this.hoverTooltip.classList.add('hidden');
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverTooltip.classList.add('hidden');
    });

    this.canvas.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return; // foi um arraste de órbita, não clique
      const rect = this.canvas.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      const hit = this._pickStructure();
      if (hit && STRUCTURE_MAP[hit]) {
        this.onSelectStructure?.(hit);
      }
    });
  }

  _pickStructure() {
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.temple.root.children, true);
    for (const h of hits) {
      let obj = h.object;
      let visible = true;
      while (obj) {
        if (!obj.visible) {
          visible = false;
          break;
        }
        obj = obj.parent;
      }
      if (!visible) continue;
      if (h.object.userData?.structureId) {
        return h.object.userData.structureId;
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
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setCustomNames(customNames = {}) {
    this.customNames = { ...customNames };
    for (const { anchor, el } of this.labelElements) {
      el.textContent = this.customNames[anchor.id] || anchor.text;
    }
  }

  setPorchHeight(heightCubits) {
    this.porchHeight = heightCubits;
    this.temple.porch30Group.visible = heightCubits === 30;
    this.temple.porch120Group.visible = heightCubits === 120;
    // Ajusta altura da tag 3D do Pórtico
    const porchAnchor = LABEL_ANCHORS.find((a) => a.id === 'porch_ulam');
    if (porchAnchor) {
      porchAnchor.pos.y = heightCubits === 120 ? 130 : 39;
    }
  }

  setInspectMode(mode) {
    this.inspectMode = mode;

    // Reset padrão
    this.temple.roofGroup.visible = true;
    this.temple.southWallGroup.visible = true;
    this.temple.chambersSouthGroup.visible = this.showChambers;

    this.temple.root.traverse((obj) => {
      if (obj.userData?.isRoofPiece) obj.visible = true;
    });

    for (const mat of this.materials.shellMaterials) {
      mat.transparent = false;
      mat.opacity = 1.0;
      mat.depthWrite = true;
      mat.needsUpdate = true;
    }

    if (mode === 'no_roof') {
      this.temple.roofGroup.visible = false;
      this.temple.root.traverse((obj) => {
        if (obj.userData?.isRoofPiece) obj.visible = false;
      });
    } else if (mode === 'cutaway_ns') {
      this.temple.southWallGroup.visible = false;
      this.temple.roofGroup.visible = false;
      this.temple.root.traverse((obj) => {
        if (obj.userData?.isRoofPiece) obj.visible = false;
      });
    } else if (mode === 'xray') {
      for (const mat of this.materials.shellMaterials) {
        mat.transparent = true;
        mat.opacity = 0.2;
        mat.depthWrite = false;
        mat.needsUpdate = true;
      }
    } else if (mode === 'interior') {
      this.flyToPreset('holy_place');
    }
  }

  setHeightSlice(cubitsAbovePodium) {
    // Slider 40 = desligado; < 40 corta paredes externas a y = cubitsAbovePodium
    const active = cubitsAbovePodium < 40;
    this.heightClipPlane.constant = active ? cubitsAbovePodium : 500;
    for (const mat of this.materials.shellMaterials) {
      mat.clippingPlanes = active ? [this.heightClipPlane] : [];
      mat.needsUpdate = true;
    }
  }

  setSatellite3DMode(enabled, cubitMeters = 0.45) {
    this.satellite3DMode = enabled;
    this.env.satelliteGroundGroup.visible = enabled;
    this.env.outerCourtGroup.visible = enabled ? false : this.showOuterCourt;
    this.env.updateSatelliteGroundScale(cubitMeters);

    if (this.innerFloorMesh) {
      this.innerFloorMesh.material.transparent = enabled;
      this.innerFloorMesh.material.opacity = enabled ? 0.25 : 1.0;
      this.innerFloorMesh.material.needsUpdate = true;
    }

    if (enabled) {
      this.materials.bronze.metalness = 0.46;
      this.materials.bronze.roughness = 0.46;
      this.materials.darkBronze.metalness = 0.42;
      this.materials.darkBronze.roughness = 0.50;
      this.flyTo([215, 138, 228], [22, 8, -4]);
    } else {
      this.materials.bronze.metalness = 0.82;
      this.materials.bronze.roughness = 0.36;
      this.materials.darkBronze.metalness = 0.78;
      this.materials.darkBronze.roughness = 0.45;
    }
  }

  updateSatelliteScale(cubitMeters) {
    this.env.updateSatelliteGroundScale(cubitMeters);
  }

  setLayers({ geo, moon, labels, outerCourt, chambers }) {
    if (geo !== undefined) this.env.geoOverlayGroup.visible = geo;
    if (moon !== undefined) {
      this.showMoon = moon;
      this.env.lunarGroup.visible = moon;
      if (!moon) {
        this.moonLight.intensity = 0;
        this.moonLight.castShadow = false;
      }
    }
    if (labels !== undefined) {
      this.showLabels = labels;
      this.labelsOverlay.style.display = labels ? 'block' : 'none';
    }
    if (outerCourt !== undefined) {
      this.showOuterCourt = outerCourt;
      if (!this.satellite3DMode) this.env.outerCourtGroup.visible = outerCourt;
    }
    if (chambers !== undefined) {
      this.showChambers = chambers;
      this.temple.chambersGroup.visible = chambers;
      this.temple.chambersSouthGroup.visible = chambers && this.inspectMode !== 'cutaway_ns';
    }
  }

  updateSolar(presetId, solarHour, lunarPhaseId = 'full_moon') {
    const preset = SOLAR_PRESETS[presetId] || SOLAR_PRESETS.equinox_autumn;
    const summary = this.env.updateSolarArc(presetId);
    const sunPos = computeSunPosition(preset.declinationDeg, solarHour);
    this.env.updateSunVisual(sunPos);

    const moonSummary = this.env.updateLunarArc(presetId, lunarPhaseId);
    const moonPos = computeMoonPosition(presetId, lunarPhaseId, solarHour);
    this.env.updateMoonVisual(moonPos, sunPos);

    // Atualiza luz direcional solar
    const dist = 240;
    const az = (sunPos.azDeg * Math.PI) / 180;
    const el = (Math.max(2, sunPos.elDeg) * Math.PI) / 180;
    this.sunLight.position.set(
      25 + dist * Math.cos(el) * Math.sin(az),
      dist * Math.sin(el),
      -dist * Math.cos(el) * Math.cos(az)
    );

    // Atualiza posição da luz direcional lunar
    const mDist = 228;
    const mAz = (moonPos.azDeg * Math.PI) / 180;
    const mEl = (Math.max(2, moonPos.elDeg) * Math.PI) / 180;
    this.moonLight.position.set(
      25 + mDist * Math.cos(mEl) * Math.sin(mAz),
      mDist * Math.sin(mEl),
      -mDist * Math.cos(mEl) * Math.cos(mAz)
    );

    const moonElFactor = Math.max(0, Math.min(1, moonPos.elDeg / 30));
    const illumFactor = 0.18 + 0.82 * moonPos.illumination;
    const nightBlend = Math.max(0, Math.min(1, (4 - sunPos.elDeg) / 10));

    if (this.showMoon && moonPos.elDeg > 0) {
      this.moonLight.intensity = moonElFactor * illumFactor * (0.08 + 0.82 * nightBlend);
      this.moonLight.castShadow = moonPos.elDeg > 1.5 && sunPos.elDeg <= 0.5;
    } else {
      this.moonLight.intensity = 0;
      this.moonLight.castShadow = false;
    }
    this.sunLight.castShadow = sunPos.elDeg > 0.5;

    // Atmosfera / cor solar e crepúsculo conforme elevação do Sol
    const dayFactor = Math.max(0, Math.min(1, sunPos.elDeg / 35));
    const goldenFactor = Math.max(0, 1 - Math.abs(sunPos.elDeg - 8) / 18);

    if (sunPos.elDeg <= 0) {
      const twilight = Math.max(0, Math.min(1, (sunPos.elDeg + 10) / 10));
      this.sunLight.intensity = Math.max(0, (sunPos.elDeg + 6) / 6) * 0.25;
      this.hemiLight.intensity =
        0.24 + twilight * 0.11 + (this.showMoon && moonPos.elDeg > 0 ? moonElFactor * illumFactor * 0.18 : 0);

      const nightSky = new THREE.Color(0x060a14);
      const duskSky = new THREE.Color(0x11192c);
      this.scene.background.copy(nightSky).lerp(duskSky, twilight);
    } else {
      this.sunLight.intensity = 1.25 + dayFactor * 1.65;
      this.hemiLight.intensity = 0.45 + dayFactor * 0.45;
      const sunCol = new THREE.Color().setRGB(
        1.0,
        0.74 + dayFactor * 0.22 - goldenFactor * 0.08,
        0.48 + dayFactor * 0.46 - goldenFactor * 0.14
      );
      this.sunLight.color.copy(sunCol);

      const skyCol = new THREE.Color().setRGB(
        0.08 + dayFactor * 0.18 + goldenFactor * 0.08,
        0.11 + dayFactor * 0.26,
        0.18 + dayFactor * 0.34
      );
      this.scene.background.copy(skyCol);
    }
    this.scene.fog.color.copy(this.scene.background);

    return { sunPos, summary, moonPos, moonSummary };
  }

  flyToPreset(presetName) {
    const preset = CAMERA_PRESETS[presetName];
    if (!preset) return;
    this.flyTo(preset.pos, preset.target);
  }

  flyTo(pos, target) {
    this.cameraAnim = {
      startPos: this.camera.position.clone(),
      startTarget: this.controls.target.clone(),
      endPos: new THREE.Vector3(...pos),
      endTarget: new THREE.Vector3(...target),
      progress: 0,
    };
  }

  _updateLabelsProjection() {
    if (!this.showLabels) return;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (w < 10 || h < 10) return;

    const proj = new THREE.Vector3();
    for (const { anchor, el } of this.labelElements) {
      proj.copy(anchor.pos).project(this.camera);
      if (proj.z > 1 || proj.z < -1) {
        el.style.display = 'none';
        continue;
      }
      const x = (proj.x * 0.5 + 0.5) * w;
      const y = (-proj.y * 0.5 + 0.5) * h;
      if (x < 20 || x > w - 20 || y < 20 || y > h - 20) {
        el.style.display = 'none';
        continue;
      }
      el.style.display = 'block';
      el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    // Interpolação suave da câmera
    if (this.cameraAnim) {
      this.cameraAnim.progress = Math.min(1, this.cameraAnim.progress + dt * 2.2);
      const k = 1 - Math.pow(1 - this.cameraAnim.progress, 3);
      this.camera.position.lerpVectors(this.cameraAnim.startPos, this.cameraAnim.endPos, k);
      this.controls.target.lerpVectors(this.cameraAnim.startTarget, this.cameraAnim.endTarget, k);
      if (this.cameraAnim.progress >= 1) this.cameraAnim = null;
    }

    this.controls.update();

    // Tremeluzir suave das chamas do Altar e luzes dos Candelabros
    if (this.temple.animatedItems.altarFlames) {
      const children = this.temple.animatedItems.altarFlames.children;
      for (let i = 0; i < children.length; i++) {
        children[i].scale.y = 0.85 + Math.sin(t * 7.5 + i * 1.7) * 0.22;
      }
    }
    for (let i = 0; i < this.temple.animatedItems.flameLights.length; i++) {
      const item = this.temple.animatedItems.flameLights[i];
      item.light.intensity = item.base + Math.sin(t * 5.2 + i * 2.1) * 0.14;
    }

    // Atualiza bússola HUD baseada no ângulo de visão da câmera
    if (this.onCompassUpdate) {
      const dir = new THREE.Vector3();
      this.camera.getWorldDirection(dir);
      // Norte é -Z, Leste é +X. Ângulo da frente da câmera em relação ao Norte:
      const yawRad = Math.atan2(dir.x, -dir.z);
      this.onCompassUpdate((yawRad * 180) / Math.PI);
    }

    this._updateLabelsProjection();
    this.renderer.render(this.scene, this.camera);
  }
}
