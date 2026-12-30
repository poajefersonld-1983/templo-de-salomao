import * as THREE from 'three';
import { computeDaySummary, computeMoonSummary, formatHour, SOLAR_PRESETS } from '../data/astronomy.js';

function createMoonSurfaceTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Base do regolito lunar
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#cfd6e2');
  grad.addColorStop(0.5, '#dde3ec');
  grad.addColorStop(1, '#c7cfdc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Mares lunares suaves
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 18; i++) {
    const x = rand() * 512;
    const y = 32 + rand() * 192;
    const rx = 24 + rand() * 54;
    const ry = 16 + rand() * 34;
    const g = ctx.createRadialGradient(x, y, rx * 0.15, x, y, rx);
    g.addColorStop(0, 'rgba(92, 102, 122, 0.36)');
    g.addColorStop(1, 'rgba(92, 102, 122, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crateras e bordas iluminadas
  for (let i = 0; i < 95; i++) {
    const x = rand() * 512;
    const y = 12 + rand() * 232;
    const r = 2 + rand() * 11;
    ctx.fillStyle = 'rgba(110, 120, 138, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(245, 248, 255, 0.28)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(x - 0.6, y - 0.6, r * 0.9, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSpriteLabel(text, { color = '#f6d478', bg = 'rgba(11, 15, 22, 0.86)', fontSize = 26, scale = 16 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(10, 14, canvas.width - 20, canvas.height - 28, 14);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 2.6, scale * 0.48, 1);
  sprite.renderOrder = 20;
  return sprite;
}

/**
 * Constrói o Átrio Grande (esplanada do Monte Moriá), relevo de Jerusalém (Cedrom, Oliveiras, Ofel)
 * e a sobreposição geográfica/astronômica (Rosa dos Ventos, Equinócio, Solstícios, Trópico e Arco Solar).
 */
export function buildEnvironment3D(materials) {
  const root = new THREE.Group();

  // =========================================================================
  // 1. ÁTRIO GRANDE / ESPLANADA DO MONTE MORIÁ (320 × 210 côvados)
  // =========================================================================
  const outerCourtGroup = new THREE.Group();

  const platform = new THREE.Mesh(new THREE.BoxGeometry(320, 12, 210), materials.courtFloor);
  platform.position.set(40, -6.2, 0); // x = -120..+200, z = -105..+105
  platform.receiveShadow = true;
  platform.userData.structureId = 'outer_court';
  outerCourtGroup.add(platform);

  // Muralha perimetral do Átrio Grande (3 pedra + 1 cedro estilo muralha baixa com portões de bronze)
  const wallMat = materials.limestoneSolid;
  const cedarMat = materials.cedar;
  const bronzeMat = materials.darkBronze;

  function addOuterWallSegment(cx, cz, w, d, h = 6) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1, d), wallMat);
    stone.position.set(cx, (h - 1) / 2 - 0.2, cz);
    stone.castShadow = true;
    stone.receiveShadow = true;
    stone.userData.structureId = 'outer_court';
    outerCourtGroup.add(stone);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 1.0, d + 0.1), cedarMat);
    beam.position.set(cx, h - 0.7, cz);
    beam.userData.structureId = 'outer_court';
    outerCourtGroup.add(beam);
  }

  // Oeste (x = -120)
  addOuterWallSegment(-120, 0, 3, 212);
  // Norte (z = -105) e Sul (z = +105) com portões centrais em x = 40
  addOuterWallSegment(-46, -105, 148, 3);
  addOuterWallSegment(126, -105, 148, 3);
  addOuterWallSegment(-46, 105, 148, 3);
  addOuterWallSegment(126, 105, 148, 3);
  // Leste (x = +200) com grande portão oriental aberto (z = -10..+10)
  addOuterWallSegment(200, -57.5, 3, 95);
  addOuterWallSegment(200, 57.5, 3, 95);

  for (const s of [-1, 1]) {
    const gate = new THREE.Mesh(new THREE.BoxGeometry(3.6, 8, 2), bronzeMat);
    gate.position.set(200, 3.8, s * 10.5);
    gate.userData.structureId = 'outer_court';
    outerCourtGroup.add(gate);
  }

  // Topografia contextual de Jerusalém ao redor do Monte Moriá
  const terrainGeo = new THREE.PlaneGeometry(1400, 1400, 96, 96);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  const colors = [];

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);

    let y = -14;

    // Vale do Cedrom a Leste (+X entre 210 e 380)
    const kidronDip = Math.exp(-Math.pow((x - 290) / 75, 2)) * 42;
    // Monte das Oliveiras além do Cedrom (+X > 360)
    const olivesHill = x > 320 ? Math.min(72, (x - 320) * 0.24) * Math.exp(-Math.pow(z / 420, 2)) : 0;
    // Declive do Ofel / Cidade de Davi ao Sul (+Z > 110)
    const ophelSlope = z > 110 ? -Math.min(28, (z - 110) * 0.11) : 0;
    // Colinas ocidentais / norte de Jerusalém
    const westHill = x < -140 ? Math.min(26, (-140 - x) * 0.08) : 0;
    const northRidge = z < -120 ? Math.min(24, (-120 - z) * 0.07) : 0;
    // Ondulação natural de calcário
    const noise = Math.sin(x * 0.018) * Math.cos(z * 0.021) * 3.5 + Math.sin((x + z) * 0.008) * 2.5;

    y = y - kidronDip + olivesHill + ophelSlope + westHill + northRidge + noise;

    // Suaviza sob a plataforma do Moriá
    if (x > -132 && x < 212 && z > -117 && z < 117) {
      y = Math.min(y, -11.5);
    }

    posAttr.setY(i, y);

    // Cor sutil por altitude (mais quente/rochoso nos montes, mais profundo no vale)
    const t = Math.max(0, Math.min(1, (y + 55) / 110));
    const r = 0.26 + t * 0.22;
    const g = 0.22 + t * 0.17;
    const b = 0.17 + t * 0.11;
    colors.push(r, g, b);
  }
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.02,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  outerCourtGroup.add(terrain);

  // Etiquetas topográficas sutis de Jerusalém
  const lblKidron = makeSpriteLabel('Vale do Cedrom', { color: '#9fc5d8', fontSize: 22, scale: 14 });
  lblKidron.position.set(285, -18, 0);
  outerCourtGroup.add(lblKidron);

  const lblOlives = makeSpriteLabel('Monte das Oliveiras (Leste)', { color: '#a8cf93', fontSize: 22, scale: 16 });
  lblOlives.position.set(445, 36, 0);
  outerCourtGroup.add(lblOlives);

  const lblOphel = makeSpriteLabel('Cidade de Davi / Ofel (Sul)', { color: '#d7c39f', fontSize: 22, scale: 15 });
  lblOphel.position.set(40, -10, 175);
  outerCourtGroup.add(lblOphel);

  root.add(outerCourtGroup);

  // =========================================================================
  // 2. SOBREPOSIÇÃO GEOGRÁFICA, CARDEAL, EQUINÓCIO, SOLSTÍCIOS E TRÓPICO
  // =========================================================================
  const geoOverlayGroup = new THREE.Group();
  const center = new THREE.Vector3(35, 0.2, 0); // centro simbólico do complexo (entre Pórtico e Altar)

  // Anel da Rosa dos Ventos em volta do Monte Moriá (raio 215 côvados)
  const ringPts = [];
  const ringR = 218;
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(center.x + Math.cos(a) * ringR, 0.6, center.z + Math.sin(a) * ringR));
  }
  const compassRingGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const compassRingLine = new THREE.Line(
    compassRingGeo,
    new THREE.LineBasicMaterial({ color: 0xd4a84b, transparent: true, opacity: 0.45 })
  );
  geoOverlayGroup.add(compassRingLine);

  // Linha Principal do Eixo Equinocial Leste–Oeste (90°–270°) passando direto pelo Templo
  const equinoxAxisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-240, 0.8, 0),
    new THREE.Vector3(310, 0.8, 0),
  ]);
  const equinoxAxis = new THREE.Line(
    equinoxAxisGeo,
    new THREE.LineBasicMaterial({ color: 0xf6c95b, transparent: true, opacity: 0.78 })
  );
  geoOverlayGroup.add(equinoxAxis);

  // Linha Norte–Sul (Meridiano de Jerusalém 0°–180°)
  const nsAxisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(35, 0.8, -235),
    new THREE.Vector3(35, 0.8, 250),
  ]);
  const nsAxis = new THREE.Line(
    nsAxisGeo,
    new THREE.LineBasicMaterial({ color: 0x7cb4e8, transparent: true, opacity: 0.45 })
  );
  geoOverlayGroup.add(nsAxis);

  // Linhas de Azimute dos Solstícios em Jerusalém (Verão 62.1° / Inverno 117.9°)
  function addAzimuthRay(azDeg, colorHex, len = 230) {
    const rad = (azDeg * Math.PI) / 180;
    const dx = Math.sin(rad) * len;
    const dz = -Math.cos(rad) * len;
    const g = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(center.x, 0.8, center.z),
      new THREE.Vector3(center.x + dx, 0.8, center.z + dz),
    ]);
    geoOverlayGroup.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.52 })));
  }
  addAzimuthRay(62.1, 0xf59e0b); // Nascer Solstício Verão (ENE)
  addAzimuthRay(297.9, 0xf59e0b); // Pôr Solstício Verão (ONO)
  addAzimuthRay(117.9, 0x38bdf8); // Nascer Solstício Inverno (ESE)
  addAzimuthRay(242.1, 0x38bdf8); // Pôr Solstício Inverno (OSO)

  // Rótulos cardeais + referência ao Trópico de Câncer ao Sul
  const lblN = makeSpriteLabel('NORTE (0°) · Esquerda', { color: '#9ecbff', fontSize: 24, scale: 15 });
  lblN.position.set(35, 7, -232);
  geoOverlayGroup.add(lblN);

  const lblE = makeSpriteLabel('LESTE / ORIENTE (90°) · Equinócio', { color: '#ffd977', fontSize: 24, scale: 18 });
  lblE.position.set(272, 7, 0);
  geoOverlayGroup.add(lblE);

  const lblW = makeSpriteLabel('OESTE (270°) · Santo dos Santos', { color: '#ffd977', fontSize: 24, scale: 17 });
  lblW.position.set(-205, 7, 0);
  geoOverlayGroup.add(lblW);

  const lblS = makeSpriteLabel('SUL (180°) · Dir. Trópico de Câncer (23°26\'N, -8,34°)', {
    color: '#ffae5c',
    fontSize: 22,
    scale: 21,
  });
  lblS.position.set(35, 7, 238);
  geoOverlayGroup.add(lblS);

  // Arco Solar Dinâmico no Céu + Esfera Solar + Raio Solar até o Templo
  const solarArcLine = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xffd363, transparent: true, opacity: 0.65 })
  );
  geoOverlayGroup.add(solarArcLine);

  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe484 })
  );
  geoOverlayGroup.add(sunOrb);

  // Halo solar suave
  const sunGlow = new THREE.Mesh(
    new THREE.SphereGeometry(12.5, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xffb733, transparent: true, opacity: 0.25 })
  );
  sunOrb.add(sunGlow);

  // Linha do raio solar ligando o Sol ao eixo da fachada do Templo
  const sunRayLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(35, 10, 0)]),
    new THREE.LineBasicMaterial({ color: 0xffe07d, transparent: true, opacity: 0.55 })
  );
  geoOverlayGroup.add(sunRayLine);

  root.add(geoOverlayGroup);

  // =========================================================================
  // 2B. PLANO DE SATÉLITE GEORREFERENCIADO (MODO "3D NO SATÉLITE")
  // =========================================================================
  const satelliteGroundGroup = new THREE.Group();
  satelliteGroundGroup.visible = false;

  const satGeo = new THREE.PlaneGeometry(1, 1);
  satGeo.rotateX(-Math.PI / 2);
  const satTexLoader = new THREE.TextureLoader();
  const satGroundTex = satTexLoader.load('./satellite/satelite-esplanada-limpa.jpg');
  satGroundTex.colorSpace = THREE.SRGBColorSpace;
  satGroundTex.anisotropy = 8;

  const satGroundMesh = new THREE.Mesh(
    satGeo,
    new THREE.MeshStandardMaterial({
      map: satGroundTex,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  satGroundMesh.receiveShadow = true;
  satelliteGroundGroup.add(satGroundMesh);

  const satSurroundGeo = new THREE.PlaneGeometry(2600, 2600);
  satSurroundGeo.rotateX(-Math.PI / 2);
  const satSurround = new THREE.Mesh(
    satSurroundGeo,
    new THREE.MeshStandardMaterial({ color: 0x9b9282, roughness: 1.0, metalness: 0.0 })
  );
  satSurround.position.y = -0.35;
  satSurround.receiveShadow = true;
  satelliteGroundGroup.add(satSurround);

  function updateSatelliteGroundScale(cubitMeters = 0.45) {
    const DOME_LAT = 31.77808;
    const mPerPx = (156543.03392 * Math.cos((DOME_LAT * Math.PI) / 180)) / Math.pow(2, 19);
    const pxPerCubit = cubitMeters / mPerPx;
    const imgW = 1536;
    const imgH = 1280;
    const domeX = 584.99;
    const domeY = 643.55;

    satGroundMesh.scale.set(imgW / pxPerCubit, 1, imgH / pxPerCubit);
    satGroundMesh.position.set(
      -20 + (imgW / 2 - domeX) / pxPerCubit,
      -0.18,
      (imgH / 2 - domeY) / pxPerCubit
    );
  }
  updateSatelliteGroundScale(0.45);
  root.add(satelliteGroundGroup);

  // =========================================================================
  // 3. LUA (ESFERA COM FASE REAL, CAMINHO CELESTE 3D, PROJEÇÃO NO SOLO E ESTRELAS)
  // =========================================================================
  const lunarGroup = new THREE.Group();

  // Arco celeste da Lua em tubo luminoso 3D (muito mais nítido que linha 1px)
  const lunarArcMat = new THREE.MeshBasicMaterial({
    color: 0x7cc4ff,
    transparent: true,
    opacity: 0.82,
    fog: false,
  });
  const lunarArcMesh = new THREE.Mesh(new THREE.BufferGeometry(), lunarArcMat);
  lunarGroup.add(lunarArcMesh);

  // Marcadores pontuais ao longo do caminho celeste lunar
  const lunarArcDotsGroup = new THREE.Group();
  lunarGroup.add(lunarArcDotsGroup);

  // Projeção do caminho da Lua no plano horizontal do Monte Moriá (y = 1.2)
  const lunarGroundTrack = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.75, fog: false })
  );
  lunarGroup.add(lunarGroundTrack);

  // Raios de azimute no chão: Nascer e Pôr da Lua
  const lunarRiseRay = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.62, fog: false })
  );
  lunarGroup.add(lunarRiseRay);

  const lunarSetRay = new THREE.Line(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.62, fog: false })
  );
  lunarGroup.add(lunarSetRay);

  // Rótulos dinâmicos de Nascer e Pôr da Lua (recriados apenas quando o texto mudar)
  let lunarRiseLabel = null;
  let lunarSetLabel = null;
  let lastLunarRiseText = '';
  let lastLunarSetText = '';

  function setSpriteText(currentSprite, text, pos, opts) {
    if (currentSprite) {
      lunarGroup.remove(currentSprite);
      currentSprite.material.map?.dispose();
      currentSprite.material.dispose();
    }
    const next = makeSpriteLabel(text, opts);
    next.position.copy(pos);
    lunarGroup.add(next);
    return next;
  }

  const moonTex = createMoonSurfaceTexture();
  const moonMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: moonTex },
      uSunDir: { value: new THREE.Vector3(1, 0, 0) },
    },
    fog: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vec3 tex = texture2D(uMap, vUv).rgb;
        float ndl = dot(normalize(vWorldNormal), normalize(uSunDir));
        float lit = smoothstep(-0.08, 0.16, ndl);
        vec3 earthshine = tex * vec3(0.14, 0.19, 0.30);
        vec3 sunlit = tex * vec3(1.12, 1.15, 1.20) * (0.68 + 0.32 * max(ndl, 0.0));
        gl_FragColor = vec4(mix(earthshine, sunlit, lit), 1.0);
      }
    `,
  });

  const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(6.8, 32, 32), moonMaterial);
  lunarGroup.add(moonOrb);

  const moonGlow = new THREE.Mesh(
    new THREE.SphereGeometry(11.6, 20, 20),
    new THREE.MeshBasicMaterial({
      color: 0xa8d4ff,
      transparent: true,
      opacity: 0.24,
      fog: false,
      depthWrite: false,
    })
  );
  moonOrb.add(moonGlow);

  // Rótulo flutuante acompanhando a Lua quando acima do horizonte
  let moonOrbLabel = null;
  let lastMoonOrbText = '';

  // Raio de projeção lunar até o Templo (10, 12, 0)
  const moonRayLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(10, 12, 0)]),
    new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72, fog: false })
  );
  lunarGroup.add(moonRayLine);

  // Linha de prumo vertical da Lua (mx, my, mz) -> solo (mx, 1.2, mz)
  const moonPlumbLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.2, 0)]),
    new THREE.LineBasicMaterial({ color: 0x7cc4ff, transparent: true, opacity: 0.65, fog: false })
  );
  lunarGroup.add(moonPlumbLine);

  // Marcador anelar luminoso no ponto de projeção horizontal da Lua no solo
  const moonGroundMarker = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 4.2, 24),
    new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      fog: false,
    })
  );
  moonGroundMarker.rotation.x = -Math.PI / 2;
  moonGroundMarker.position.y = 1.25;
  lunarGroup.add(moonGroundMarker);

  // Campo de estrelas determinístico no hemisfério celeste
  const starCount = 450;
  const starPositions = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  let starSeed = 918273;
  const starRand = () => {
    starSeed = (starSeed * 1664525 + 1013904223) >>> 0;
    return starSeed / 4294967296;
  };
  for (let i = 0; i < starCount; i++) {
    const theta = starRand() * Math.PI * 2;
    const phi = Math.acos(0.06 + starRand() * 0.94); // acima do horizonte
    const sr = 820;
    starPositions[i * 3] = 35 + sr * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = sr * Math.cos(phi);
    starPositions[i * 3 + 2] = sr * Math.sin(phi) * Math.sin(theta);

    const tint = starRand();
    starColors[i * 3] = tint < 0.25 ? 0.78 : 0.96;
    starColors[i * 3 + 1] = tint < 0.25 ? 0.88 : 0.95;
    starColors[i * 3 + 2] = tint > 0.75 ? 0.82 : 1.0;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = new THREE.PointsMaterial({
    size: 2.6,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const starField = new THREE.Points(starGeo, starMat);
  starField.visible = false;
  lunarGroup.add(starField);

  root.add(lunarGroup);

  function updateSolarArc(presetId) {
    const preset = SOLAR_PRESETS[presetId] || SOLAR_PRESETS.equinox_autumn;
    const summary = computeDaySummary(preset.declinationDeg, 64);
    const pts = summary.arc.map((p) => {
      const r = 240;
      const az = (p.azDeg * Math.PI) / 180;
      const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
      return new THREE.Vector3(
        35 + r * Math.cos(el) * Math.sin(az),
        r * Math.sin(el),
        -r * Math.cos(el) * Math.cos(az)
      );
    });
    solarArcLine.geometry.dispose();
    solarArcLine.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    return summary;
  }

  function updateSunVisual(sunPos) {
    const r = 240;
    const az = (sunPos.azDeg * Math.PI) / 180;
    const el = (sunPos.elDeg * Math.PI) / 180;
    const sx = 35 + r * Math.cos(el) * Math.sin(az);
    const sy = r * Math.sin(el);
    const sz = -r * Math.cos(el) * Math.cos(az);

    sunOrb.position.set(sx, sy, sz);
    sunOrb.visible = sunPos.elDeg > -3;
    sunRayLine.visible = sunPos.elDeg > 0.2;

    if (sunRayLine.visible) {
      sunRayLine.geometry.dispose();
      sunRayLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(sx, sy, sz),
        new THREE.Vector3(10, 12, 0), // aponta atravessando Pórtico -> Lugar Santo
      ]);
    }
  }

  let lastLunarArcKey = '';
  let cachedLunarSummary = null;
  const lunarDotGeo = new THREE.SphereGeometry(1.5, 10, 10);
  const lunarDotMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, fog: false });

  function updateLunarArc(solarPresetId, lunarPhaseId) {
    const key = `${solarPresetId}|${lunarPhaseId}`;
    if (key === lastLunarArcKey && cachedLunarSummary) {
      return cachedLunarSummary;
    }
    lastLunarArcKey = key;

    const summary = computeMoonSummary(solarPresetId, lunarPhaseId, 64);
    cachedLunarSummary = summary;

    const r = 228;
    const skyPts = [];
    const groundPts = [];
    for (const p of summary.arc) {
      const az = (p.azDeg * Math.PI) / 180;
      const el = (Math.max(0, p.elDeg) * Math.PI) / 180;
      const gx = 35 + r * Math.cos(el) * Math.sin(az);
      const gy = r * Math.sin(el);
      const gz = -r * Math.cos(el) * Math.cos(az);
      skyPts.push(new THREE.Vector3(gx, gy, gz));
      groundPts.push(new THREE.Vector3(gx, 1.2, gz));
    }

    // Tubo luminoso do caminho celeste lunar
    lunarArcMesh.geometry.dispose();
    if (skyPts.length >= 2) {
      const curve = new THREE.CatmullRomCurve3(skyPts);
      lunarArcMesh.geometry = new THREE.TubeGeometry(curve, 72, 0.85, 8, false);
    }

    // Marcadores pontuais ao longo do arco celeste
    while (lunarArcDotsGroup.children.length > 0) {
      lunarArcDotsGroup.remove(lunarArcDotsGroup.children[0]);
    }
    for (let i = 0; i < skyPts.length; i += 8) {
      const dot = new THREE.Mesh(lunarDotGeo, lunarDotMat);
      dot.position.copy(skyPts[i]);
      lunarArcDotsGroup.add(dot);
    }

    // Projeção do caminho da Lua no chão (y = 1.2)
    lunarGroundTrack.geometry.dispose();
    lunarGroundTrack.geometry = new THREE.BufferGeometry().setFromPoints(groundPts);

    // Raios radiais no solo para Nascer e Pôr da Lua
    const riseRad = (summary.moonriseAzDeg * Math.PI) / 180;
    const setRad = (summary.moonsetAzDeg * Math.PI) / 180;
    const risePos = new THREE.Vector3(35 + Math.sin(riseRad) * r, 1.2, -Math.cos(riseRad) * r);
    const setPos = new THREE.Vector3(35 + Math.sin(setRad) * r, 1.2, -Math.cos(setRad) * r);

    lunarRiseRay.geometry.dispose();
    lunarRiseRay.geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(35, 1.2, 0), risePos]);

    lunarSetRay.geometry.dispose();
    lunarSetRay.geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(35, 1.2, 0), setPos]);

    const riseText = `Nascer Lua ${formatHour(summary.moonriseHour)} (${summary.moonriseAzDeg.toFixed(0)}°)`;
    if (riseText !== lastLunarRiseText) {
      lastLunarRiseText = riseText;
      lunarRiseLabel = setSpriteText(
        lunarRiseLabel,
        riseText,
        new THREE.Vector3(risePos.x, 12, risePos.z),
        { color: '#93c5fd', fontSize: 22, scale: 15 }
      );
    }

    const setText = `Pôr Lua ${formatHour(summary.moonsetHour)} (${summary.moonsetAzDeg.toFixed(0)}°)`;
    if (setText !== lastLunarSetText) {
      lastLunarSetText = setText;
      lunarSetLabel = setSpriteText(
        lunarSetLabel,
        setText,
        new THREE.Vector3(setPos.x, 12, setPos.z),
        { color: '#93c5fd', fontSize: 22, scale: 15 }
      );
    }

    return summary;
  }

  function updateMoonVisual(moonPos, sunPos) {
    const r = 228;
    const az = (moonPos.azDeg * Math.PI) / 180;
    const el = (moonPos.elDeg * Math.PI) / 180;
    const mx = 35 + r * Math.cos(el) * Math.sin(az);
    const my = r * Math.sin(el);
    const mz = -r * Math.cos(el) * Math.cos(az);

    moonOrb.position.set(mx, my, mz);
    moonOrb.lookAt(35, 10, 0);
    moonMaterial.uniforms.uSunDir.value
      .set(sunPos.unitVec.x, sunPos.unitVec.y, sunPos.unitVec.z)
      .normalize();
    moonGlow.material.opacity = 0.08 + 0.2 * moonPos.illumination;
    const above = moonPos.elDeg > 0.2;
    moonOrb.visible = moonPos.elDeg > -3;
    moonRayLine.visible = above;
    moonPlumbLine.visible = above;
    moonGroundMarker.visible = above;

    if (above) {
      moonRayLine.geometry.dispose();
      moonRayLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(mx, my, mz),
        new THREE.Vector3(10, 12, 0),
      ]);

      moonPlumbLine.geometry.dispose();
      moonPlumbLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(mx, my, mz),
        new THREE.Vector3(mx, 1.25, mz),
      ]);
      moonGroundMarker.position.set(mx, 1.25, mz);

      const orbText = `Lua · ${moonPos.phase.shortName} (${Math.round(moonPos.illumination * 100)}%)`;
      if (orbText !== lastMoonOrbText) {
        lastMoonOrbText = orbText;
        moonOrbLabel = setSpriteText(
          moonOrbLabel,
          orbText,
          new THREE.Vector3(mx, my + 14, mz),
          { color: '#dbeafe', fontSize: 22, scale: 13 }
        );
      } else if (moonOrbLabel) {
        moonOrbLabel.position.set(mx, my + 14, mz);
      }
      if (moonOrbLabel) moonOrbLabel.visible = true;
    } else if (moonOrbLabel) {
      moonOrbLabel.visible = false;
    }

    const nightStars = Math.max(0, Math.min(1, (6 - sunPos.elDeg) / 11));
    starMat.opacity = nightStars * 0.85;
    starField.visible = starMat.opacity > 0.01;
  }

  return {
    root,
    outerCourtGroup,
    geoOverlayGroup,
    satelliteGroundGroup,
    lunarGroup,
    updateSolarArc,
    updateSunVisual,
    updateLunarArc,
    updateMoonVisual,
    updateSatelliteGroundScale,
  };
}
