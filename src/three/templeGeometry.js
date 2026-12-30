import * as THREE from 'three';

function tagStructure(obj, structureId) {
  obj.userData.structureId = structureId;
  obj.traverse((child) => {
    child.userData.structureId = structureId;
  });
  return obj;
}

function makeBox(w, h, d, mat, { castShadow = true, receiveShadow = true } = {}) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  return mesh;
}

/**
 * Constrói uma coluna monumental (Jaquim ou Boaz) segundo 1 Reis 7:15-22.
 * Base no y=0 local, altura total ~24 côvados (base + fuste 18 + capitel 5).
 */
function buildSacredPillar(mat, darkMat, structureId) {
  const group = new THREE.Group();
  const radius = 12 / (2 * Math.PI); // Circunferência = 12 côv => r ≈ 1.9099 côv

  // Plinto / base
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.18, radius * 1.25, 0.8, 24), darkMat);
  plinth.position.y = 0.4;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Fuste de 18 côvados (y = 0.8 .. 18.8)
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.03, 18, 28), mat);
  shaft.position.y = 9.8;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // Anel de transição
  const collar = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.05, 0.16, 10, 24), darkMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 18.8;
  group.add(collar);

  // Capitel de 5 côvados (18.8 .. 23.8)
  // Corpo bojudo + rede trançada
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.32, radius * 1.02, 3.0, 24), mat);
  bowl.position.y = 20.3;
  bowl.castShadow = true;
  group.add(bowl);

  // Anéis de rede (7 ordens estilizadas)
  for (let i = 0; i < 4; i++) {
    const netRing = new THREE.Mesh(new THREE.TorusGeometry(radius * (1.06 + i * 0.07), 0.08, 8, 24), darkMat);
    netRing.rotation.x = Math.PI / 2;
    netRing.position.y = 19.2 + i * 0.65;
    group.add(netRing);
  }

  // Duas fileiras de romãs ao redor do capitel
  const pomeGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const rowsY = [19.4, 21.3];
  for (const ry of rowsY) {
    const count = 20;
    const rr = ry < 20 ? radius * 1.12 : radius * 1.34;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const pome = new THREE.Mesh(pomeGeo, darkMat);
      pome.position.set(Math.cos(ang) * rr, ry, Math.sin(ang) * rr);
      group.add(pome);
    }
  }

  // Coroa superior em forma de lírio (4 côvados estilizados em pétalas abertas)
  const lilyCup = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.65, radius * 1.15, 2.2, 20, 1, true), mat);
  lilyCup.material = mat.clone();
  lilyCup.material.side = THREE.DoubleSide;
  lilyCup.position.y = 22.9;
  lilyCup.castShadow = true;
  group.add(lilyCup);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const petal = makeBox(0.65, 1.9, 0.22, mat);
    petal.position.set(Math.cos(ang) * radius * 1.45, 23.0, Math.sin(ang) * radius * 1.45);
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = 0.35;
    group.add(petal);
  }

  return tagStructure(group, structureId);
}

/**
 * Constrói um querubim de 10 côvados de altura e 10 côvados de envergadura total.
 * Voltado para +X (Leste). Asas estendidas ao longo de Z (-5 .. +5).
 */
function buildCherub(goldMat, pureGoldMat) {
  const group = new THREE.Group();

  // Pedestal baixo
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.5, 16), goldMat);
  base.position.y = 0.25;
  group.add(base);

  // Manto / corpo ereto (y = 0.5 .. 7.8)
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.15, 7.3, 16), goldMat);
  robe.position.y = 4.15;
  robe.castShadow = true;
  group.add(robe);

  // Peitoral / ombros
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.78, 2.0, 16), pureGoldMat);
  chest.position.y = 6.9;
  group.add(chest);

  // Cabeça (y ~ 8.7) e coroa/halo estilizado até 10 côv
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 16), pureGoldMat);
  head.position.set(0.05, 8.75, 0);
  head.castShadow = true;
  group.add(head);

  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 12), pureGoldMat);
  crest.position.set(0.05, 9.55, 0);
  group.add(crest);

  // Rosto voltado para Leste (+X): pequeno nariz/perfil
  const brow = makeBox(0.35, 0.22, 0.85, pureGoldMat, { castShadow: false });
  brow.position.set(0.55, 8.85, 0);
  group.add(brow);

  // Duas asas horizontais: cada asa mede exatos 5 côvados do eixo central até a ponta
  for (const side of [-1, 1]) {
    const wing = new THREE.Group();
    // Parte principal da asa
    const mainSpan = makeBox(0.35, 2.1, 4.9, pureGoldMat);
    mainSpan.position.set(-0.35, 7.0, side * 2.55);
    wing.add(mainSpan);

    // Penas escalonadas na borda inferior
    for (let f = 0; f < 5; f++) {
      const feather = makeBox(0.28, 1.5 - f * 0.14, 0.85, goldMat);
      feather.position.set(-0.38, 5.75 + f * 0.08, side * (0.65 + f * 0.98));
      wing.add(feather);
    }
    group.add(wing);
  }

  return group;
}

/**
 * Constrói a Arca da Aliança (2.5 × 1.5 × 1.5 côv) com propiciatório e varais visíveis do Lugar Santo.
 */
function buildArk(pureGoldMat, goldMat) {
  const group = new THREE.Group();

  // Estrado sutil de 0.25 côv
  const dais = makeBox(3.4, 0.25, 2.4, goldMat);
  dais.position.y = 0.125;
  group.add(dais);

  // Caixa da Arca: comprimento 2.5 (eixo Z ou X — orientamos largura ao longo de Z=2.5 e prof X=1.5 para os varais em X!)
  const chest = makeBox(1.5, 1.5, 2.5, pureGoldMat);
  chest.position.y = 0.25 + 0.75;
  group.add(chest);

  // Moldura superior (coroa de ouro ao redor)
  const rim = makeBox(1.68, 0.22, 2.68, goldMat);
  rim.position.y = 1.78;
  group.add(rim);

  // Dois pequenos querubins sobre o Propiciatório
  for (const s of [-1, 1]) {
    const miniBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.65, 10), pureGoldMat);
    miniBody.position.set(0, 2.18, s * 0.72);
    group.add(miniBody);
    const miniHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), pureGoldMat);
    miniHead.position.set(0, 2.58, s * 0.72);
    group.add(miniHead);
    const miniWing = makeBox(0.08, 0.35, 0.72, pureGoldMat, { castShadow: false });
    miniWing.position.set(0, 2.45, s * 0.36);
    miniWing.rotation.x = s * -0.35;
    group.add(miniWing);
  }

  // Varais longos no eixo Leste–Oeste (1 Rs 8:8 — visíveis defronte do oráculo)
  for (const s of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 13.5, 10), pureGoldMat);
    pole.rotation.z = Math.PI / 2;
    pole.position.set(4.5, 0.75, s * 0.88);
    group.add(pole);
  }

  return tagStructure(group, 'ark_of_covenant');
}

/**
 * Constrói um Candelabro (Menorá) de 7 lâmpadas.
 */
function buildMenorah(pureGoldMat, flameMat) {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 0.3, 12), pureGoldMat);
  base.position.y = 0.15;
  group.add(base);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.3, 10), pureGoldMat);
  stem.position.y = 1.3;
  group.add(stem);

  const flameGeo = new THREE.SphereGeometry(0.09, 8, 8);
  const cupGeo = new THREE.CylinderGeometry(0.1, 0.05, 0.15, 8);

  // Haste central
  const centerCup = new THREE.Mesh(cupGeo, pureGoldMat);
  centerCup.position.y = 2.48;
  group.add(centerCup);
  const centerFlame = new THREE.Mesh(flameGeo, flameMat);
  centerFlame.position.y = 2.62;
  group.add(centerFlame);

  // 3 pares de braços curvos
  const spans = [0.32, 0.58, 0.84];
  const starts = [1.0, 1.32, 1.64];
  spans.forEach((span, idx) => {
    const y0 = starts[idx];
    for (const s of [-1, 1]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, y0, 0),
        new THREE.Vector3(s * span * 0.85, y0 + 0.15, 0),
        new THREE.Vector3(s * span, 2.42, 0)
      );
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.038, 6, false), pureGoldMat);
      group.add(tube);

      const cup = new THREE.Mesh(cupGeo, pureGoldMat);
      cup.position.set(s * span, 2.46, 0);
      group.add(cup);

      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(s * span, 2.6, 0);
      group.add(flame);
    }
  });

  return group;
}

/**
 * Constrói uma Mesa dos Pães da Proposição (2 × 1 × 1.5 côv).
 */
function buildShowbreadTable(pureGoldMat, breadMat) {
  const group = new THREE.Group();
  const top = makeBox(2.0, 0.16, 1.0, pureGoldMat);
  top.position.y = 1.42;
  group.add(top);

  const apron = makeBox(1.86, 0.22, 0.86, pureGoldMat);
  apron.position.y = 1.24;
  group.add(apron);

  for (const sx of [-0.82, 0.82]) {
    for (const sz of [-0.36, 0.36]) {
      const leg = makeBox(0.12, 1.22, 0.12, pureGoldMat);
      leg.position.set(sx, 0.61, sz);
      group.add(leg);
    }
  }

  // Duas pilhas de 6 pães (12 pães)
  const loafGeo = new THREE.CylinderGeometry(0.24, 0.26, 0.08, 10);
  for (const sx of [-0.45, 0.45]) {
    for (let i = 0; i < 6; i++) {
      const loaf = new THREE.Mesh(loafGeo, breadMat);
      loaf.position.set(sx, 1.54 + i * 0.09, 0);
      group.add(loaf);
    }
  }
  return group;
}

/**
 * Constrói um boi estilizado de bronze olhando para +X local.
 */
function buildBronzeOx(bronzeMat, darkBronzeMat) {
  const ox = new THREE.Group();
  // Corpo
  const torso = makeBox(2.2, 1.05, 0.9, bronzeMat);
  torso.position.set(-0.2, 1.35, 0);
  ox.add(torso);

  // Peito / pescoço
  const neck = makeBox(0.7, 0.95, 0.72, bronzeMat);
  neck.position.set(0.85, 1.55, 0);
  neck.rotation.z = -0.25;
  ox.add(neck);

  // Cabeça
  const head = makeBox(0.68, 0.56, 0.56, darkBronzeMat);
  head.position.set(1.28, 1.72, 0);
  ox.add(head);

  // Chifres
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 8), darkBronzeMat);
    horn.position.set(1.38, 2.08, s * 0.32);
    horn.rotation.x = s * -0.45;
    horn.rotation.z = -0.35;
    ox.add(horn);
  }

  // 4 Patas
  for (const lx of [-0.95, 0.55]) {
    for (const lz of [-0.3, 0.3]) {
      const leg = makeBox(0.22, 0.95, 0.22, darkBronzeMat);
      leg.position.set(lx, 0.475, lz);
      ox.add(leg);
    }
  }
  return ox;
}

/**
 * Constrói o Mar de Fundição + 12 Bois (1 Rs 7:23-26).
 */
function buildMoltenSea(bronzeMat, darkBronzeMat, waterMat) {
  const group = new THREE.Group();
  const oxenGroup = new THREE.Group();

  // 12 bois: 3 para cada ponto cardeal (N=-Z, L=+X, S=+Z, O=-X)
  // No plano local, o raio do grupo de bois é ~3.4 côvados, traseiras para o centro.
  const cardinals = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
  for (const baseAng of cardinals) {
    for (const offsetDeg of [-16, 0, 16]) {
      const ang = baseAng + (offsetDeg * Math.PI) / 180;
      const ox = buildBronzeOx(bronzeMat, darkBronzeMat);
      const r = 3.1;
      ox.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      ox.rotation.y = -ang; // +X local aponta radialmente para fora
      oxenGroup.add(ox);
    }
  }
  tagStructure(oxenGroup, 'twelve_oxen');
  group.add(oxenGroup);

  // Bacia do Mar: Ø 10 côvados (r = 5), altura 5 côvados (y = 2.0 .. 7.0)
  const seaGroup = new THREE.Group();
  const points = [
    new THREE.Vector2(0.0, 2.05),
    new THREE.Vector2(3.5, 2.15),
    new THREE.Vector2(4.4, 3.0),
    new THREE.Vector2(4.75, 4.5),
    new THREE.Vector2(4.85, 6.4),
    new THREE.Vector2(5.15, 7.05), // borda em cálice de lírio
    new THREE.Vector2(4.75, 7.1),
    new THREE.Vector2(4.55, 6.4),
    new THREE.Vector2(4.35, 3.3),
    new THREE.Vector2(3.3, 2.45),
    new THREE.Vector2(0.0, 2.35),
  ];
  const basinGeo = new THREE.LatheGeometry(points, 40);
  const basin = new THREE.Mesh(basinGeo, bronzeMat);
  basin.castShadow = true;
  basin.receiveShadow = true;
  seaGroup.add(basin);

  // Duas fileiras externas de coloquíntidas (1 Rs 7:24)
  const gourdGeo = new THREE.SphereGeometry(0.14, 8, 8);
  for (const gy of [5.4, 5.95]) {
    const count = 36;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = new THREE.Mesh(gourdGeo, darkBronzeMat);
      g.position.set(Math.cos(a) * 4.86, gy, Math.sin(a) * 4.86);
      seaGroup.add(g);
    }
  }

  // Superfície da água
  const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(4.62, 36), waterMat);
  waterDisc.rotation.x = -Math.PI / 2;
  waterDisc.position.y = 6.55;
  seaGroup.add(waterDisc);

  tagStructure(seaGroup, 'molten_sea');
  group.add(seaGroup);

  return { group, waterDisc };
}

/**
 * Constrói uma Base Móvel (4×4×3 côv) com 4 rodas (Ø 1.5 côv) e Pia (Ø 4 côv) - 1 Rs 7:27-39.
 */
function buildLaverUnit(bronzeMat, darkBronzeMat, waterMat) {
  const group = new THREE.Group();

  // 4 Rodas (Ø 1.5 => r = 0.75)
  for (const sx of [-1.6, 1.6]) {
    for (const sz of [-2.05, 2.05]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.13, 8, 20), darkBronzeMat);
      wheel.position.set(sx, 0.75, sz);
      wheel.castShadow = true;
      group.add(wheel);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 10), bronzeMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(sx, 0.75, sz);
      group.add(hub);

      // Raios cruzados
      for (let sp = 0; sp < 3; sp++) {
        const spoke = makeBox(1.18, 0.08, 0.08, bronzeMat, { castShadow: false });
        spoke.position.set(sx, 0.75, sz);
        spoke.rotation.z = (sp * Math.PI) / 3;
        group.add(spoke);
      }
    }
  }

  // Caixa da base (4×4×3 côv, apoiada nos eixos em y = 0.75 .. 3.75)
  const frame = makeBox(4.0, 2.8, 3.8, bronzeMat);
  frame.position.y = 2.15;
  group.add(frame);

  // Painéis ornamentais em relevo
  const panel = makeBox(4.12, 1.8, 2.8, darkBronzeMat, { castShadow: false });
  panel.position.y = 2.15;
  group.add(panel);

  // Colarinho cilíndrico superior (boca de 1.5 côv)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.55, 0.75, 20), darkBronzeMat);
  collar.position.y = 3.9;
  group.add(collar);

  // Pia de Ø 4 côvados (r = 2.0)
  const laverPts = [
    new THREE.Vector2(0, 4.15),
    new THREE.Vector2(1.45, 4.25),
    new THREE.Vector2(2.0, 5.25),
    new THREE.Vector2(1.85, 5.28),
    new THREE.Vector2(1.3, 4.4),
    new THREE.Vector2(0, 4.35),
  ];
  const laver = new THREE.Mesh(new THREE.LatheGeometry(laverPts, 24), bronzeMat);
  laver.castShadow = true;
  group.add(laver);

  const water = new THREE.Mesh(new THREE.CircleGeometry(1.78, 22), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 5.08;
  group.add(water);

  return tagStructure(group, 'ten_lavers');
}

/**
 * Constrói o Altar de Holocausto de Bronze (20×20×10 côvados) - 2 Cr 4:1.
 */
function buildBronzeAltar(bronzeMat, darkBronzeMat, emberMat, flameMat) {
  const group = new THREE.Group();

  // Base inferior (20×20×2)
  const tier1 = makeBox(20, 2.0, 20, darkBronzeMat);
  tier1.position.y = 1.0;
  group.add(tier1);

  // Corpo principal (18×6.5×18)
  const tier2 = makeBox(18, 6.5, 18, bronzeMat);
  tier2.position.y = 5.25;
  group.add(tier2);

  // Patamar (sovev / karkov) em y = 6
  const ledge = makeBox(19.2, 0.6, 19.2, darkBronzeMat);
  ledge.position.y = 6.0;
  group.add(ledge);

  // Coroamento superior até y = 10 (16×1.5×16)
  const topRim = makeBox(16.6, 1.5, 16.6, bronzeMat);
  topRim.position.y = 9.25;
  group.add(topRim);

  // 4 Pontas / Chifres nos cantos (10..11.2)
  for (const sx of [-7.8, 7.8]) {
    for (const sz of [-7.8, 7.8]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 8), darkBronzeMat);
      horn.position.set(sx, 10.65, sz);
      horn.castShadow = true;
      group.add(horn);
    }
  }

  // Leito de brasas e chamas sagradas
  const embers = makeBox(13.5, 0.4, 13.5, emberMat, { castShadow: false });
  embers.position.y = 9.92;
  group.add(embers);

  const flamesGroup = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.55 + (i % 3) * 0.25, 1.8 + (i % 4) * 0.6, 7), flameMat);
    const angle = (i / 14) * Math.PI * 2;
    const rad = 1.5 + (i % 3) * 1.4;
    f.position.set(Math.cos(angle) * rad, 10.8, Math.sin(angle) * rad);
    flamesGroup.add(f);
  }
  group.add(flamesGroup);

  // Rampa de acesso ao Sul (+Z) sem degraus (Êx 20:26), preservando o eixo visual L-O livre
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(14, 0);
  rampShape.lineTo(0, 8.6);
  rampShape.closePath();
  const rampGeo = new THREE.ExtrudeGeometry(rampShape, { depth: 4.5, bevelEnabled: false });
  const ramp = new THREE.Mesh(rampGeo, bronzeMat);
  // Alinhar extrusão para que desça para +Z
  ramp.rotation.y = -Math.PI / 2;
  ramp.position.set(2.25, 0, 10);
  ramp.castShadow = true;
  ramp.receiveShadow = true;
  group.add(ramp);

  return { group: tagStructure(group, 'bronze_altar'), flamesGroup };
}

/**
 * Constrói escada em caracol (lulim) no interior das câmaras laterais Sul (1 Rs 6:8).
 */
function buildSpiralStair(cedarMat) {
  const stair = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 17, 10), cedarMat);
  pole.position.y = 8.5;
  stair.add(pole);

  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const step = makeBox(1.5, 0.18, 0.52, cedarMat, { castShadow: false });
    const ang = (i / 10) * Math.PI * 2;
    step.position.set(Math.cos(ang) * 0.82, 0.4 + (i / steps) * 16.2, Math.sin(ang) * 0.82);
    step.rotation.y = -ang;
    stair.add(step);
  }
  return stair;
}

/**
 * Constrói todo o Templo de Salomão + Átrio Interno em escala 1 unit = 1 côvado.
 */
export function buildTempleComplex(materials) {
  const root = new THREE.Group();
  root.name = 'TempleComplex';

  const roofGroup = new THREE.Group();
  const southWallGroup = new THREE.Group();
  const chambersGroup = new THREE.Group();
  const chambersSouthGroup = new THREE.Group(); // para acompanhar tanto o toggle de câmaras quanto o corte Sul!
  const porch30Group = new THREE.Group();
  const porch120Group = new THREE.Group();
  porch120Group.visible = false;

  const animatedItems = {
    waterDiscs: [],
    altarFlames: null,
    flameLights: [],
  };

  // =========================================================================
  // 1. PÓDIO DE PEDRA E ESCADARIA MONUMENTAL LESTE (y = 0 .. 6)
  // =========================================================================
  const podiumGroup = new THREE.Group();
  const podiumBody = makeBox(87.5, 6, 46, materials.limestoneSolid);
  podiumBody.position.set(0.75, 3, 0);
  podiumGroup.add(podiumBody);

  // Escadaria Leste (x = 44.5 .. 50.5, z = -10 .. +10, 10 degraus)
  for (let s = 0; s < 10; s++) {
    const stepH = 0.6;
    const stepD = 0.6;
    const stepW = 20;
    const step = makeBox(stepD * (10 - s), stepH, stepW, materials.limestoneSolid);
    step.position.set(44.5 + (stepD * (10 - s)) / 2, stepH * (s + 0.5), 0);
    podiumGroup.add(step);
  }
  tagStructure(podiumGroup, 'stone_walls_podium');
  root.add(podiumGroup);

  // =========================================================================
  // 2. PISOS INTERNOS DO TEMPLO (y = 6)
  // =========================================================================
  // Piso do Pórtico (x = 30..40, z = -10..+10)
  const porchFloor = makeBox(10, 0.16, 20, materials.courtFloor);
  porchFloor.position.set(35, 6.08, 0);
  root.add(tagStructure(porchFloor, 'porch_ulam'));

  // Piso do Lugar Santo (x = -10..+30, z = -10..+10) - cipreste revestido de ouro
  const hekhalFloor = makeBox(40, 0.16, 20, materials.gold);
  hekhalFloor.position.set(10, 6.08, 0);
  root.add(tagStructure(hekhalFloor, 'holy_place'));

  // Piso do Santo dos Santos (x = -30..-10, z = -10..+10) - ouro puro
  const dvirFloor = makeBox(20, 0.18, 20, materials.pureGold);
  dvirFloor.position.set(-20, 6.09, 0);
  root.add(tagStructure(dvirFloor, 'holy_of_holies'));

  // =========================================================================
  // 3. PAREDES DE PEDRA COM RESSALTOS + REVESTIMENTO INTERNO DE CEDRO/OURO
  // =========================================================================
  const wallsGroup = new THREE.Group();

  // Parede Oeste (atrás do Santo dos Santos, x = -30 .. -36/-35/-34)
  const westLower = makeBox(6, 6, 32, materials.limestone);
  westLower.position.set(-33, 9, 0);
  wallsGroup.add(westLower);

  const westMid = makeBox(5, 6, 30, materials.limestone);
  westMid.position.set(-32.5, 15, 0);
  wallsGroup.add(westMid);

  const westUpper = makeBox(4, 18, 28, materials.limestone);
  westUpper.position.set(-32, 27, 0);
  wallsGroup.add(westUpper);

  // Revestimento interno Oeste (ouro entalhado no Dvir e câmara superior)
  const westGoldDvir = makeBox(0.3, 20, 20, materials.carvedGoldShell);
  westGoldDvir.position.set(-29.85, 16, 0);
  wallsGroup.add(tagStructure(westGoldDvir, 'holy_of_holies'));

  const westUpperGold = makeBox(0.3, 10, 20, materials.carvedGoldShell);
  westUpperGold.position.set(-29.85, 31, 0);
  wallsGroup.add(tagStructure(westUpperGold, 'holy_of_holies'));

  // Helper para construir parede lateral (Norte z < 0 ou Sul z > 0) com ressaltos + janelas de clerestório
  function buildSideWall(signZ, targetGroup) {
    // 1º andar (espessura 6: z = 10..16)
    const w1 = makeBox(60, 6, 6, materials.limestone);
    w1.position.set(0, 9, signZ * 13);
    targetGroup.add(tagStructure(w1, 'stone_walls_podium'));

    // 2º andar (espessura 5: z = 10..15)
    const w2 = makeBox(60, 6, 5, materials.limestone);
    w2.position.set(0, 15, signZ * 12.5);
    targetGroup.add(tagStructure(w2, 'stone_walls_podium'));

    // 3º andar (espessura 4: z = 10..14) de y = 18..26
    const w3 = makeBox(60, 8, 4, materials.limestone);
    w3.position.set(0, 22, signZ * 12);
    targetGroup.add(tagStructure(w3, 'stone_walls_podium'));

    // Faixa superior de clerestório (y = 26..36): fechada no Dvir (x=-30..-10) e com 6 janelas no Hekhal (x=-10..+30)
    const wTopDvir = makeBox(20, 10, 4, materials.limestone);
    wTopDvir.position.set(-20, 31, signZ * 12);
    targetGroup.add(tagStructure(wTopDvir, 'stone_walls_podium'));

    // Acima e abaixo das janelas no Hekhal (y=26..27.5 e y=31.5..36)
    const wSill = makeBox(40, 1.5, 4, materials.limestone);
    wSill.position.set(10, 26.75, signZ * 12);
    targetGroup.add(tagStructure(wSill, 'stone_walls_podium'));

    const wHeader = makeBox(40, 4.5, 4, materials.limestone);
    wHeader.position.set(10, 33.75, signZ * 12);
    targetGroup.add(tagStructure(wHeader, 'stone_walls_podium'));

    // Pilares entre as 6 janelas de fresta (1 Rs 6:4) em y = 27.5..31.5
    const winCenters = [-5.5, 0.5, 6.5, 12.5, 18.5, 24.5];
    let prevX = -10;
    for (const wx of winCenters) {
      const pierW = wx - 0.9 - prevX;
      if (pierW > 0.1) {
        const pier = makeBox(pierW, 4, 4, materials.limestone);
        pier.position.set(prevX + pierW / 2, 29.5, signZ * 12);
        targetGroup.add(tagStructure(pier, 'holy_place'));
      }
      prevX = wx + 0.9;
    }
    const lastPierW = 30 - prevX;
    const lastPier = makeBox(lastPierW, 4, 4, materials.limestone);
    lastPier.position.set(prevX + lastPierW / 2, 29.5, signZ * 12);
    targetGroup.add(tagStructure(lastPier, 'holy_place'));

    // Revestimento interno de cedro/ouro entalhado
    const innerDvir = makeBox(20, 20, 0.3, materials.carvedGoldShell);
    innerDvir.position.set(-20, 16, signZ * 9.85);
    targetGroup.add(tagStructure(innerDvir, 'holy_of_holies'));

    const innerUpper = makeBox(20, 10, 0.3, materials.carvedGoldShell);
    innerUpper.position.set(-20, 31, signZ * 9.85);
    targetGroup.add(tagStructure(innerUpper, 'holy_of_holies'));

    // No Lugar Santo, revestimento até y=27.5 e y=31.5..36 (deixando janelas abertas!)
    const innerHekhalLow = makeBox(40, 21.5, 0.3, materials.carvedGoldShell);
    innerHekhalLow.position.set(10, 16.75, signZ * 9.85);
    targetGroup.add(tagStructure(innerHekhalLow, 'holy_place'));

    const innerHekhalTop = makeBox(40, 4.5, 0.3, materials.carvedGoldShell);
    innerHekhalTop.position.set(10, 33.75, signZ * 9.85);
    targetGroup.add(tagStructure(innerHekhalTop, 'holy_place'));
  }

  buildSideWall(-1, wallsGroup); // Parede Norte (-Z)
  buildSideWall(1, southWallGroup); // Parede Sul (+Z) no grupo de corte!

  tagStructure(westLower, 'stone_walls_podium');
  tagStructure(westMid, 'stone_walls_podium');
  tagStructure(westUpper, 'stone_walls_podium');
  root.add(wallsGroup);
  root.add(southWallGroup);

  // =========================================================================
  // 4. DIVISÓRIA DO SANTO DOS SANTOS (x = -10) + VÉU + PORTAS DE OLIVEIRA
  // =========================================================================
  const dvirWallGroup = new THREE.Group();
  // Lados da divisória (z = -10..-2 e z = +2..+10)
  for (const s of [-1, 1]) {
    const sidePanel = makeBox(0.7, 20, 8, materials.carvedGoldShell);
    sidePanel.position.set(-10, 16, s * 6);
    dvirWallGroup.add(sidePanel);
  }
  // Bandeira acima da porta (y = 16..26, z = -2..+2)
  const dvirLintel = makeBox(0.7, 10, 4, materials.carvedGoldShell);
  dvirLintel.position.set(-10, 21, 0);
  dvirWallGroup.add(dvirLintel);

  // Teto plano do Santo dos Santos (y = 26) — cria a câmara superior de 10 côvados (2 Cr 3:9)
  const dvirCeiling = makeBox(20, 0.6, 20, materials.carvedGoldShell);
  dvirCeiling.position.set(-20, 26.3, 0);
  roofGroup.add(tagStructure(dvirCeiling, 'holy_of_holies'));

  // Portas de oliveira (4 côvados de vão, folhas entreabertas para inspeção interna)
  for (const s of [-1, 1]) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-10, 6, s * 2);
    const leaf = makeBox(0.28, 9.8, 1.95, materials.gold);
    leaf.position.set(0, 4.9, -s * 0.98);
    doorPivot.add(leaf);
    doorPivot.rotation.y = s * -0.95; // abertas para o interior permitindo ver os varais e querubins
    dvirWallGroup.add(doorPivot);
  }

  // Véu (Parokhet) com dobra elegante e leve fenda central para enxergar o Santo dos Santos
  for (const s of [-1, 1]) {
    const curtain = makeBox(0.12, 9.8, 1.7, materials.veil);
    curtain.position.set(-9.45, 10.9, s * 1.15);
    dvirWallGroup.add(curtain);
  }
  // Bando superior do véu
  const veilValance = makeBox(0.16, 1.4, 4.2, materials.veil);
  veilValance.position.set(-9.42, 15.2, 0);
  dvirWallGroup.add(veilValance);

  // Correntes de ouro diante do oráculo (1 Rs 6:21)
  for (const cy of [9.5, 12.0]) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.4, 8), materials.pureGold);
    chain.rotation.x = Math.PI / 2;
    chain.position.set(-9.2, cy, 0);
    dvirWallGroup.add(chain);
  }

  root.add(tagStructure(dvirWallGroup, 'veil_and_doors_dvir'));

  // =========================================================================
  // 5. FACHADA LESTE DO LUGAR SANTO (x = +30) E PORTAS DE CIPRESTE (5 côv)
  // =========================================================================
  const hekhalFront = new THREE.Group();
  for (const s of [-1, 1]) {
    const flank = makeBox(2.2, 30, 7.5, materials.limestone);
    flank.position.set(30, 21, s * 6.25);
    hekhalFront.add(tagStructure(flank, 'stone_walls_podium'));
  }
  const frontOverdoor = makeBox(2.2, 18, 5, materials.limestone);
  frontOverdoor.position.set(30, 27, 0);
  hekhalFront.add(tagStructure(frontOverdoor, 'stone_walls_podium'));

  // Ombreiras de oliveira e portas duplas bi-articuladas de cipreste dourado (abertas para luz e visão)
  const jambTop = makeBox(2.4, 0.8, 5.4, materials.gold);
  jambTop.position.set(30, 18.2, 0);
  hekhalFront.add(tagStructure(jambTop, 'hekhal_doors'));

  for (const s of [-1, 1]) {
    const jambSide = makeBox(2.4, 12, 0.45, materials.gold);
    jambSide.position.set(30, 12, s * 2.5);
    hekhalFront.add(tagStructure(jambSide, 'hekhal_doors'));

    const doorPivot = new THREE.Group();
    doorPivot.position.set(29.2, 6, s * 2.3);
    const doorLeaf = makeBox(0.32, 11.8, 2.3, materials.gold);
    doorLeaf.position.set(0, 5.9, -s * 1.15);
    doorPivot.add(doorLeaf);
    doorPivot.rotation.y = s * -1.18; // abertas ~68° para dentro
    hekhalFront.add(tagStructure(doorPivot, 'hekhal_doors'));
  }
  root.add(hekhalFront);

  // =========================================================================
  // 6. TETO DO EDIFÍCIO PRINCIPAL (y = 36)
  // =========================================================================
  // Vigas de cedro internas visíveis por baixo + cobertura de pedra
  for (let bx = -28; bx <= 28; bx += 4) {
    const beam = makeBox(0.9, 0.8, 20, materials.cedar);
    beam.position.set(bx, 35.6, 0);
    roofGroup.add(tagStructure(beam, 'holy_place'));
  }
  // Laje norte e sul do teto (dividida no meio para que o Corte L-O mostre o interior com o teto Norte preservado!)
  const roofNorth = makeBox(64, 1.0, 14, materials.limestoneSolid);
  roofNorth.position.set(0, 36.5, -7);
  roofGroup.add(tagStructure(roofNorth, 'stone_walls_podium'));

  const roofSouth = makeBox(64, 1.0, 14, materials.limestoneSolid);
  roofSouth.position.set(0, 36.5, 7);
  southWallGroup.add(tagStructure(roofSouth, 'stone_walls_podium'));

  root.add(roofGroup);

  // =========================================================================
  // 7. PÓRTICO (ULAM) — VERSÃO 30 CÔVADOS (1 Rs 6) E 120 CÔVADOS (2 Cr 3:4)
  // =========================================================================
  function populatePorch(group, heightCubits) {
    // Paredes laterais Norte (-Z) e Sul (+Z) do Pórtico (x = 30..40)
    const wallN = makeBox(10, heightCubits, 2.2, materials.limestone);
    wallN.position.set(35, 6 + heightCubits / 2, -11.1);
    group.add(wallN);

    const wallS = makeBox(10, heightCubits, 2.2, materials.limestone);
    wallS.position.set(35, 6 + heightCubits / 2, 11.1);
    group.add(wallS);

    // Revestimento interno de ouro puro (2 Cr 3:4)
    const goldN = makeBox(9.8, heightCubits - 1, 0.25, materials.carvedGoldShell);
    goldN.position.set(35, 6 + heightCubits / 2, -9.88);
    group.add(goldN);

    const goldS = makeBox(9.8, heightCubits - 1, 0.25, materials.carvedGoldShell);
    goldS.position.set(35, 6 + heightCubits / 2, 9.88);
    group.add(goldS);

    // Pilastras frontais Leste formando o grande portal do Ulam (vão central de 12 côvados)
    for (const s of [-1, 1]) {
      const pier = makeBox(2.2, heightCubits, 4.2, materials.limestone);
      pier.position.set(39.1, 6 + heightCubits / 2, s * 8.1);
      group.add(pier);
    }

    // Dintel monumental acima do vão frontal (vão aberto de y = 6 até 26 para 30 côv, ou até 34 para 120 côv)
    const portalH = heightCubits > 40 ? 28 : 20;
    const lintelH = heightCubits - portalH;
    if (lintelH > 0.5) {
      const lintel = makeBox(2.2, lintelH, 12.2, materials.limestone);
      lintel.position.set(39.1, 6 + portalH + lintelH / 2, 0);
      group.add(lintel);
    }

    // Cornija / parapeito superior estilizado
    const cornice = makeBox(11.4, 1.4, 25.4, materials.limestoneSolid);
    cornice.position.set(35, 6 + heightCubits + 0.7, 0);
    group.add(cornice);

    // Teto do Pórtico (dentro de roof-check visual via nome)
    const pRoof = makeBox(10.5, 0.9, 22.5, materials.limestoneSolid);
    pRoof.position.set(35, 6 + heightCubits - 0.45, 0);
    pRoof.userData.isRoofPiece = true;
    group.add(pRoof);

    tagStructure(group, 'porch_ulam');
  }

  populatePorch(porch30Group, 30);
  populatePorch(porch120Group, 120);
  root.add(porch30Group);
  root.add(porch120Group);

  // =========================================================================
  // 8. COLUNAS JAQUIM (SUL +Z) E BOAZ (NORTE -Z)
  // =========================================================================
  const jachin = buildSacredPillar(materials.bronze, materials.darkBronze, 'pillar_jachin');
  jachin.position.set(42.5, 6, 5.5); // Direita / Sul
  root.add(jachin);

  const boaz = buildSacredPillar(materials.bronze, materials.darkBronze, 'pillar_boaz');
  boaz.position.set(42.5, 6, -5.5); // Esquerda / Norte
  root.add(boaz);

  // =========================================================================
  // 9. CÂMARAS LATERAIS DE 3 ANDARES (YATSIA) — 5, 6 E 7 CÔVADOS
  // =========================================================================
  // Lado Norte (-Z) e Oeste (-X) em chambersGroup; lado Sul (+Z) em chambersSouthGroup
  function buildChambersFlank(signZ, targetGroup) {
    // Parede externa das câmaras em z = signZ * 22 (espessura 2: 21..23), altura 18 côv (y = 6..24)
    // Deixa uma porta no térreo Sul (signZ > 0) para acesso às câmaras e escada em caracol!
    if (signZ > 0) {
      const extW = makeBox(40, 18, 2, materials.limestone);
      extW.position.set(-16, 15, 22);
      targetGroup.add(extW);
      const extE = makeBox(21, 18, 2, materials.limestone);
      extE.position.set(19.5, 15, 22);
      targetGroup.add(extE);
      const overDoor = makeBox(5, 12, 2, materials.limestone);
      overDoor.position.set(6.5, 18, 22);
      targetGroup.add(overDoor);

      // Escada em caracol (1 Rs 6:8) perto da entrada Sul
      const spiral = buildSpiralStair(materials.cedar);
      spiral.position.set(6.5, 6, 18.5);
      targetGroup.add(spiral);
    } else {
      const extWall = makeBox(66, 18, 2, materials.limestone);
      extWall.position.set(-3, 15, -22);
      targetGroup.add(extWall);
    }

    // Pisos e vigas de cedro dos 3 andares apoiados nos ressaltos (sem furar a parede sagrada!)
    const floors = [
      { y: 11.7, innerZ: 15, width: 6 }, // teto do 1º / piso do 2º (largura livre 6 côv)
      { y: 17.7, innerZ: 14, width: 7 }, // teto do 2º / piso do 3º (largura livre 7 côv)
      { y: 23.7, innerZ: 14, width: 7 }, // cobertura das câmaras
    ];
    floors.forEach((fl, idx) => {
      const slab = makeBox(64, 0.5, fl.width, materials.cedar);
      slab.position.set(-2, fl.y, signZ * (fl.innerZ + fl.width / 2));
      if (idx === 2) slab.userData.isRoofPiece = true;
      targetGroup.add(slab);
    });

    // Divisórias internas em compartimentos modulares (de 10 em 10 côv)
    for (let dx = -24; dx <= 24; dx += 12) {
      const part = makeBox(0.35, 17, 5, materials.cedar, { castShadow: false });
      part.position.set(dx, 14.5, signZ * 18.5);
      targetGroup.add(part);
    }
    tagStructure(targetGroup, 'side_chambers');
  }

  buildChambersFlank(-1, chambersGroup); // Norte
  buildChambersFlank(1, chambersSouthGroup); // Sul

  // Flanco Oeste das câmaras (x = -43..-41 externa, fechando a volta em U)
  const westExt = makeBox(2, 18, 46, materials.limestone);
  westExt.position.set(-42, 15, 0);
  chambersGroup.add(westExt);

  const westFloor2 = makeBox(6, 0.5, 42, materials.cedar);
  westFloor2.position.set(-38, 11.7, 0);
  chambersGroup.add(westFloor2);

  const westFloor3 = makeBox(7, 0.5, 42, materials.cedar);
  westFloor3.position.set(-37.5, 17.7, 0);
  chambersGroup.add(westFloor3);

  const westRoof = makeBox(7, 0.5, 42, materials.cedar);
  westRoof.position.set(-37.5, 23.7, 0);
  westRoof.userData.isRoofPiece = true;
  chambersGroup.add(westRoof);

  tagStructure(chambersGroup, 'side_chambers');
  root.add(chambersGroup);
  southWallGroup.add(chambersSouthGroup);

  // =========================================================================
  // 10. MOBILIÁRIO INTERNO SAGRADO (y = 6.18)
  // =========================================================================
  const interiorFurniture = new THREE.Group();

  // Arca da Aliança no centro do Santo dos Santos
  const ark = buildArk(materials.pureGold, materials.gold);
  ark.position.set(-21, 6.18, 0);
  interiorFurniture.add(ark);

  // 2 Grandes Querubins (10 côv altura × 10 côv envergadura cada = 20 côv total)
  const cherubN = buildCherub(materials.gold, materials.pureGold);
  cherubN.position.set(-21, 6.18, -5);
  tagStructure(cherubN, 'cherubim');
  interiorFurniture.add(cherubN);

  const cherubS = buildCherub(materials.gold, materials.pureGold);
  cherubS.position.set(-21, 6.18, 5);
  tagStructure(cherubS, 'cherubim');
  interiorFurniture.add(cherubS);

  // Altar de Incenso (1×1×2 côv) diante do véu
  const incenseGroup = new THREE.Group();
  const incBody = makeBox(1.0, 1.9, 1.0, materials.pureGold);
  incBody.position.y = 0.95;
  incenseGroup.add(incBody);
  const incCrown = makeBox(1.14, 0.16, 1.14, materials.gold);
  incCrown.position.y = 1.95;
  incenseGroup.add(incCrown);
  for (const sx of [-0.45, 0.45]) {
    for (const sz of [-0.45, 0.45]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.25, 6), materials.pureGold);
      horn.position.set(sx, 2.1, sz);
      incenseGroup.add(horn);
    }
  }
  const incEmber = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.12, 12), materials.ember);
  incEmber.position.y = 2.02;
  incenseGroup.add(incEmber);
  incenseGroup.position.set(-6.5, 6.18, 0);
  interiorFurniture.add(tagStructure(incenseGroup, 'incense_altar'));

  // 10 Candelabros (5 ao Sul +Z, 5 ao Norte -Z) e 10 Mesas dos Pães (5 Sul, 5 Norte)
  const xsFurniture = [-1, 4.5, 10, 15.5, 21];
  const lampGroup = new THREE.Group();
  const tableGroup = new THREE.Group();

  for (const fx of xsFurniture) {
    for (const side of [-1, 1]) {
      const menorah = buildMenorah(materials.pureGold, materials.flame);
      menorah.position.set(fx, 6.18, side * 5.2);
      lampGroup.add(menorah);

      const table = buildShowbreadTable(materials.pureGold, materials.bread);
      table.position.set(fx, 6.18, side * 7.8);
      tableGroup.add(table);
    }
  }
  interiorFurniture.add(tagStructure(lampGroup, 'lampstands'));
  interiorFurniture.add(tagStructure(tableGroup, 'showbread_tables'));

  // Luzes cálidas internas otimizadas (sem exagerar na contagem de PointLights para manter 60fps)
  const lightPositions = [
    [-20, 14, 0, 1.1, 28],
    [-4, 13, 0, 1.4, 34],
    [10, 13, 0, 1.5, 36],
    [22, 13, 0, 1.2, 30],
  ];
  for (const [lx, ly, lz, intensity, dist] of lightPositions) {
    const pLight = new THREE.PointLight(0xffbe5c, intensity, dist, 1.4);
    pLight.position.set(lx, ly, lz);
    interiorFurniture.add(pLight);
    animatedItems.flameLights.push({ light: pLight, base: intensity });
  }

  root.add(interiorFurniture);

  // =========================================================================
  // 11. ÁTRIO INTERNO: ALTAR DE HOLOCAUSTO, MAR DE FUNDIÇÃO E 10 PIAS (y = 0)
  // =========================================================================
  const courtyardGroup = new THREE.Group();

  // Piso do Átrio Interno (200×100 côv: x = -65..+135, z = -50..+50)
  const innerFloor = makeBox(200, 0.2, 100, materials.courtFloor, { castShadow: false });
  innerFloor.position.set(35, -0.1, 0);
  courtyardGroup.add(tagStructure(innerFloor, 'inner_court'));

  // Altar de Holocausto (20×20×10 côv) alinhado no eixo L–O em x = +68
  const { group: altarObj, flamesGroup } = buildBronzeAltar(
    materials.bronze,
    materials.darkBronze,
    materials.ember,
    materials.flame
  );
  altarObj.position.set(68, 0, 0);
  animatedItems.altarFlames = flamesGroup;
  courtyardGroup.add(altarObj);

  // Mar de Fundição + 12 Bois em x = +52, z = +18 (Sudeste!)
  const { group: seaObj, waterDisc: seaWater } = buildMoltenSea(
    materials.bronze,
    materials.darkBronze,
    materials.water
  );
  seaObj.position.set(52, 0, 18);
  animatedItems.waterDiscs.push(seaWater);
  courtyardGroup.add(seaObj);

  // 10 Bases Móveis com Pias de Bronze (5 ao Sul z = +29, 5 ao Norte z = -29)
  const laverXs = [2, 11, 20, 29, 38];
  for (const lx of laverXs) {
    for (const sz of [-29, 29]) {
      const laver = buildLaverUnit(materials.bronze, materials.darkBronze, materials.water);
      laver.position.set(lx, 0, sz);
      courtyardGroup.add(laver);
    }
  }

  // Muro do Átrio Interno: 3 fiadas de pedras lavradas + 1 fiada de vigas de cedro (1 Rs 6:36)
  // Limites: x = -65..+135 (200 côv), z = -50..+50 (100 côv)
  const innerWallGroup = new THREE.Group();
  function addThreeStoneOneCedarWall(cx, cz, lenX, lenZ) {
    const stone = makeBox(lenX, 3.0, lenZ, materials.limestoneSolid);
    stone.position.set(cx, 1.5, cz);
    innerWallGroup.add(stone);

    const cedarBeam = makeBox(lenX + 0.08, 0.9, lenZ + 0.08, materials.cedar);
    cedarBeam.position.set(cx, 3.45, cz);
    innerWallGroup.add(cedarBeam);
  }

  // Oeste (-65)
  addThreeStoneOneCedarWall(-65, 0, 2.2, 102);
  // Norte (-50) e Sul (+50) com portões centrais em x = 35 (vão de 10 côv)
  addThreeStoneOneCedarWall(-17.5, -50, 95, 2.2);
  addThreeStoneOneCedarWall(87.5, -50, 95, 2.2);
  addThreeStoneOneCedarWall(-17.5, 50, 95, 2.2);
  addThreeStoneOneCedarWall(87.5, 50, 95, 2.2);

  // Leste (+135) com grande portão central aberto (z = -7..+7) no eixo do Templo
  addThreeStoneOneCedarWall(135, -28.5, 2.2, 43);
  addThreeStoneOneCedarWall(135, 28.5, 2.2, 43);

  // Batentes de bronze do portão Leste do Átrio Interno
  for (const s of [-1, 1]) {
    const gatePost = makeBox(2.8, 5.2, 1.4, materials.darkBronze);
    gatePost.position.set(135, 2.6, s * 7);
    innerWallGroup.add(gatePost);
  }

  tagStructure(innerWallGroup, 'inner_court');
  courtyardGroup.add(innerWallGroup);
  root.add(courtyardGroup);

  return {
    root,
    roofGroup,
    southWallGroup,
    chambersGroup,
    chambersSouthGroup,
    porch30Group,
    porch120Group,
    animatedItems,
  };
}
