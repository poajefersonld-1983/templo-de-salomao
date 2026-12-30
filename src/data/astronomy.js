/**
 * Cálculos astronômicos reais para o Monte Moriá, Jerusalém.
 *
 * Convenção de coordenadas do projeto (3D, 2D e astronomia):
 *  +X = Leste (Oriente, Azimute 90°)
 *  -X = Oeste (Ocidente, Azimute 270°)
 *  -Z = Norte (Setentrião, Azimute 0°)
 *  +Z = Sul (Meridião, Azimute 180°)
 *  +Y = Altura em côvados
 */

export const JERUSALEM_COORDS = {
  latDeg: 31.7780, // 31°46'41" N
  lonDeg: 35.2354, // 35°14'07" E
  elevationMeters: 743, // Monte Moriá ~743 m acima do nível do mar
  tropicOfCancerDeg: 23.4368, // 23°26'12" N (inclinação axial terrestre)
  tropicOfCapricornDeg: -23.4368,
  get distToTropicDeg() {
    return this.latDeg - this.tropicOfCancerDeg; // +8,3412° ao norte do Trópico
  },
  get distToTropicKm() {
    return Math.round(this.distToTropicDeg * 111.132); // ~927 km
  },
};

export const SOLAR_PRESETS = {
  equinox_autumn: {
    id: 'equinox_autumn',
    name: 'Equinócio de Outono (Dedicação · 15 Etanim · 1 Rs 8:2)',
    shortName: 'Equinócio Outono',
    declinationDeg: 0.0,
    eclipticLonDeg: 180.0,
    defaultHour: 6.45,
    lockedLunarPhase: 'full_moon',
    lunarSynergyNote: '🔒 Fase travada à data: 15 de Etanim (Dedicação / Sucot, 1 Rs 8:2) ocorre na Lua Cheia (100%, oposição 180° ao Sol).',
    note: 'No 7º mês (Etanim), o Sol nasce exatamente a Leste (Az 90,0°), alinhado ao eixo do Altar, Pórtico e Santo dos Santos.',
  },
  equinox_spring: {
    id: 'equinox_spring',
    name: 'Equinócio de Primavera (Páscoa · 15 Nisã)',
    shortName: 'Equinócio Primavera',
    declinationDeg: 0.0,
    eclipticLonDeg: 0.0,
    defaultHour: 6.45,
    lockedLunarPhase: 'full_moon',
    lunarSynergyNote: '🔒 Fase travada à data: a Páscoa bíblica (Êx 12:6; Lv 23:5) ocorre na Lua Cheia (100%) após o equinócio de primavera.',
    note: 'Na abertura do ano sagrado (Nisã), o nascer do sol a 90,0° Leste penetra diretamente pelo portão oriental e pelas portas abertas do Templo.',
  },
  rosh_chodesh_tishri: {
    id: 'rosh_chodesh_tishri',
    name: 'Rosh Chodesh — 1º Tishri / Trombetas (Lua Nova)',
    shortName: 'Rosh Chodesh',
    declinationDeg: 0.0,
    eclipticLonDeg: 180.0,
    defaultHour: 18.1,
    lockedLunarPhase: 'new_moon',
    lunarSynergyNote: '🔒 Fase travada à data: o 1º dia do 7º mês (Festa das Trombetas, Lv 23:24) marca a Lua Nova (conjunção com o Sol).',
    note: 'No início do mês lunar (Rosh Chodesh), o fino crescente nasce próximo ao Sol poente no horizonte ocidental.',
  },
  solstice_summer: {
    id: 'solstice_summer',
    name: 'Solstício de Verão (Sol no Trópico de Câncer · 21 Jun)',
    shortName: 'Solstício Verão',
    declinationDeg: JERUSALEM_COORDS.tropicOfCancerDeg,
    eclipticLonDeg: 90.0,
    defaultHour: 12.0,
    lockedLunarPhase: 'first_quarter',
    lunarSynergyNote: '🔒 Fase travada à data: Sol no ápice Norte (+23,4° Trópico de Câncer) e Lua em Quarto Crescente (50%, quadratura 90°).',
    note: 'O Sol atinge o zênite exatamente sobre o Trópico de Câncer (23°26\' N). Em Jerusalém (31°47\' N), ele culmina a 81,7° de altura ao Sul (sombra curta para o Norte) e nasce a 62,1° ENE.',
  },
  solstice_winter: {
    id: 'solstice_winter',
    name: 'Solstício de Inverno (Sol no Trópico de Capricórnio · 21 Dez)',
    shortName: 'Solstício Inverno',
    declinationDeg: JERUSALEM_COORDS.tropicOfCapricornDeg,
    eclipticLonDeg: 270.0,
    defaultHour: 12.0,
    lockedLunarPhase: 'last_quarter',
    lunarSynergyNote: '🔒 Fase travada à data: Sol no extremo Sul (-23,4° Trópico de Capricórnio) e Lua em Quarto Minguante (50%, quadratura 270°).',
    note: 'O Sol atinge sua declinação mínima (-23°26\' S), nascendo a 117,9° ESE e culminando baixo ao Sul (34,8°), projetando longas sombras para o Norte.',
  },
};

export const LUNAR_PHASES = {
  full_moon: {
    id: 'full_moon',
    name: 'Lua Cheia (15 Nisã / Sucot · 100%)',
    shortName: 'Cheia',
    elongationDeg: 180,
    illumination: 1.0,
    ageDays: 14.8,
    eclipticLatDeg: 3.4,
  },
  waxing_crescent: {
    id: 'waxing_crescent',
    name: 'Lua Crescente (Rosh Chodesh · 25%)',
    shortName: 'Crescente',
    elongationDeg: 60,
    illumination: 0.25,
    ageDays: 4.9,
    eclipticLatDeg: 4.1,
  },
  first_quarter: {
    id: 'first_quarter',
    name: 'Quarto Crescente (50%)',
    shortName: 'Q. Cresc.',
    elongationDeg: 90,
    illumination: 0.5,
    ageDays: 7.4,
    eclipticLatDeg: 4.8,
  },
  waning_gibbous: {
    id: 'waning_gibbous',
    name: 'Minguante Gibosa (78%)',
    shortName: 'Gibosa Ming.',
    elongationDeg: 235,
    illumination: 0.78,
    ageDays: 19.2,
    eclipticLatDeg: -3.2,
  },
  last_quarter: {
    id: 'last_quarter',
    name: 'Quarto Minguante (50%)',
    shortName: 'Q. Ming.',
    elongationDeg: 270,
    illumination: 0.5,
    ageDays: 22.1,
    eclipticLatDeg: -4.8,
  },
  new_moon: {
    id: 'new_moon',
    name: 'Lua Nova (Rosh Chodesh · 2%)',
    shortName: 'Nova',
    elongationDeg: 14,
    illumination: 0.02,
    ageDays: 1.1,
    eclipticLatDeg: 2.8,
  },
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Converte Azimute (graus a partir do Norte no sentido horário: 0=N, 90=L, 180=S, 270=O)
 * e Elevação (graus acima do horizonte) para vetor 3D de raio `radius`.
 */
export function sunAnglesToVec3(azDeg, elDeg, radius = 260) {
  const az = azDeg * DEG2RAD;
  const el = elDeg * DEG2RAD;
  const cosEl = Math.cos(el);
  return {
    x: radius * cosEl * Math.sin(az),
    y: radius * Math.sin(el),
    z: -radius * cosEl * Math.cos(az),
  };
}

function normalizeSignedDeg(deg) {
  let d = ((deg % 360) + 360) % 360;
  if (d > 180) d -= 360;
  return d;
}

function eclipticToEquatorial(lonDeg, latDeg = 0) {
  const eps = JERUSALEM_COORDS.tropicOfCancerDeg * DEG2RAD;
  const lam = lonDeg * DEG2RAD;
  const beta = latDeg * DEG2RAD;

  const sinDec = Math.sin(beta) * Math.cos(eps) + Math.cos(beta) * Math.sin(eps) * Math.sin(lam);
  const decRad = Math.asin(Math.max(-1, Math.min(1, sinDec)));

  const y = Math.sin(lam) * Math.cos(eps) - Math.tan(beta) * Math.sin(eps);
  const x = Math.cos(lam);
  const raDeg = ((Math.atan2(y, x) * RAD2DEG) % 360 + 360) % 360;

  return { raDeg, decDeg: decRad * RAD2DEG };
}

export function computeHorizontalCoords(decDeg, hourAngleDeg, radius = 260) {
  const lat = JERUSALEM_COORDS.latDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const signedH = normalizeSignedDeg(hourAngleDeg);
  const H = signedH * DEG2RAD;

  const sinEl = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H);
  const elRad = Math.asin(Math.max(-1, Math.min(1, sinEl)));
  const cosEl = Math.cos(elRad);

  let azDeg;
  if (cosEl < 1e-6) {
    azDeg = 180;
  } else {
    // Fórmula padrão medida do Norte para Leste (ou Oeste à tarde)
    const cosAzFromNorth = (Math.sin(dec) - Math.sin(lat) * sinEl) / (Math.cos(lat) * cosEl);
    const clamped = Math.max(-1, Math.min(1, cosAzFromNorth));
    const baseAz = Math.acos(clamped) * RAD2DEG; // 0..180
    azDeg = signedH <= 0 ? baseAz : 360 - baseAz;
  }

  const elDeg = elRad * RAD2DEG;
  return {
    azDeg,
    elDeg,
    aboveHorizon: elDeg > -0.5,
    vec3: sunAnglesToVec3(azDeg, Math.max(elDeg, -2), radius),
    unitVec: sunAnglesToVec3(azDeg, elDeg, 1),
  };
}

/**
 * Calcula posição solar instantânea em Jerusalém para uma declinação e hora solar (0..24).
 */
export function computeSunPosition(declinationDeg, solarHour) {
  const hourAngleDeg = (solarHour - 12.0) * 15.0; // H < 0 manhã, H > 0 tarde
  return computeHorizontalCoords(declinationDeg, hourAngleDeg, 260);
}

/**
 * Calcula posição lunar instantânea em Jerusalém a partir da estação solar, fase e hora local.
 */
export function computeMoonPosition(solarPresetId, lunarPhaseId, solarHour) {
  const solarPreset = SOLAR_PRESETS[solarPresetId] || SOLAR_PRESETS.equinox_autumn;
  const phase = LUNAR_PHASES[lunarPhaseId] || LUNAR_PHASES.full_moon;

  const sunEq = eclipticToEquatorial(solarPreset.eclipticLonDeg, 0);
  const moonEq = eclipticToEquatorial(
    (solarPreset.eclipticLonDeg + phase.elongationDeg) % 360,
    phase.eclipticLatDeg
  );

  const deltaRaDeg = normalizeSignedDeg(moonEq.raDeg - sunEq.raDeg);
  const moonHourAngleDeg = normalizeSignedDeg((solarHour - 12.0) * 15.0 - deltaRaDeg);
  const horiz = computeHorizontalCoords(moonEq.decDeg, moonHourAngleDeg, 228);

  return {
    ...horiz,
    decDeg: moonEq.decDeg,
    raDeg: moonEq.raDeg,
    deltaRaDeg,
    illumination: phase.illumination,
    elongationDeg: phase.elongationDeg,
    phase,
  };
}

/**
 * Calcula métricas lunares do ciclo: nascer, culminação, ocaso e arco celeste completo.
 */
export function computeMoonSummary(solarPresetId, lunarPhaseId, steps = 64) {
  const solarPreset = SOLAR_PRESETS[solarPresetId] || SOLAR_PRESETS.equinox_autumn;
  const phase = LUNAR_PHASES[lunarPhaseId] || LUNAR_PHASES.full_moon;

  const sunEq = eclipticToEquatorial(solarPreset.eclipticLonDeg, 0);
  const moonEq = eclipticToEquatorial(
    (solarPreset.eclipticLonDeg + phase.elongationDeg) % 360,
    phase.eclipticLatDeg
  );
  const deltaRaDeg = normalizeSignedDeg(moonEq.raDeg - sunEq.raDeg);

  const lat = JERUSALEM_COORDS.latDeg * DEG2RAD;
  const dec = moonEq.decDeg * DEG2RAD;
  const cosH0 = Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec)));
  const H0Deg = Math.acos(cosH0) * RAD2DEG;

  const culminationHour = (((12 + deltaRaDeg / 15) % 24) + 24) % 24;
  const moonriseHour = (culminationHour - H0Deg / 15 + 24) % 24;
  const moonsetHour = (culminationHour + H0Deg / 15 + 24) % 24;

  const moonrise = computeHorizontalCoords(moonEq.decDeg, -H0Deg + 0.3, 228);
  const moonset = computeHorizontalCoords(moonEq.decDeg, H0Deg - 0.3, 228);
  const culmination = computeHorizontalCoords(moonEq.decDeg, 0, 228);

  const arc = [];
  for (let i = 0; i <= steps; i++) {
    const hDeg = -H0Deg + 2 * H0Deg * (i / steps);
    const pos = computeHorizontalCoords(moonEq.decDeg, hDeg, 228);
    arc.push({ hour: (culminationHour + hDeg / 15 + 24) % 24, ...pos });
  }

  return {
    moonriseHour,
    moonsetHour,
    culminationHour,
    moonriseAzDeg: moonrise.azDeg,
    moonsetAzDeg: moonset.azDeg,
    culminationElDeg: culmination.elDeg,
    culminationAzDeg: culmination.azDeg,
    decDeg: moonEq.decDeg,
    phase,
    arc,
  };
}

/**
 * Calcula métricas-chave do dia: nascer, pôr, elevação ao meio-dia e arco solar.
 */
export function computeDaySummary(declinationDeg, steps = 64) {
  const lat = JERUSALEM_COORDS.latDeg * DEG2RAD;
  const dec = declinationDeg * DEG2RAD;

  // Ângulo horário do nascer/pôr (el = 0)
  const cosH0 = Math.max(-1, Math.min(1, -Math.tan(lat) * Math.tan(dec)));
  const H0Deg = Math.acos(cosH0) * RAD2DEG;
  const sunriseHour = 12 - H0Deg / 15;
  const sunsetHour = 12 + H0Deg / 15;

  const sunrise = computeSunPosition(declinationDeg, sunriseHour + 0.02);
  const sunset = computeSunPosition(declinationDeg, sunsetHour - 0.02);
  const noon = computeSunPosition(declinationDeg, 12.0);

  const arc = [];
  for (let i = 0; i <= steps; i++) {
    const h = sunriseHour + (sunsetHour - sunriseHour) * (i / steps);
    const pos = computeSunPosition(declinationDeg, h);
    arc.push({ hour: h, ...pos });
  }

  return {
    sunriseHour,
    sunsetHour,
    sunriseAzDeg: sunrise.azDeg,
    sunsetAzDeg: sunset.azDeg,
    noonElDeg: noon.elDeg,
    noonAzDeg: noon.azDeg,
    arc,
  };
}

export function formatHour(hourFloat) {
  const wrapped = ((hourFloat % 24) + 24) % 24;
  const totalMin = Math.round(wrapped * 60) % (24 * 60);
  const h = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function cardinalLabel(azDeg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'L', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  const idx = Math.round(((azDeg % 360) + 360) % 360 / 22.5) % 16;
  return dirs[idx];
}
