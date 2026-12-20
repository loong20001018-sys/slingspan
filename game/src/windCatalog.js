// Wind regime & pylon-course catalog: V1 ships 2 regimes; schema expands to 8 rows without code changes.
export const WIND_SCHEMA_SLOTS = 8;
export const WIND_CATALOG = [
 {
  id: 'ridge-breeze', name: 'RIDGE-BREEZE', tag: 'LAMINAR',
  summary: 'Crisp valley cross-breeze with gentle canyon thermals and sweeping pylon spacing.',
  baseWindVec: { x: 4.2, y: 0.3, z: -2.4 }, shearGradient: 0.018, gustAmp: 2.2, gustFreq: 0.28, thermalStrength: 2.6,
  pylonLayoutId: 'valley-chain', parTimeSec: 78,
  skyTop: '#0b1e3b', skyMid: '#245b92', skyHorizon: '#f2b880', fogColor: '#d9b597', sunColor: '#fff1c1',
  sunDir: { x: 0.42, y: 0.34, z: 0.84 },
 },
 {
  id: 'canyon-shear', name: 'CANYON-SHEAR', tag: 'TURBULENT',
  summary: 'Strong golden-hour crosswind shear that excites pendulum resonance around tight pylons.',
  baseWindVec: { x: -9.5, y: 0.6, z: -4.8 }, shearGradient: 0.042, gustAmp: 5.4, gustFreq: 0.52, thermalStrength: 4.5,
  pylonLayoutId: 'canyon-slingshot', parTimeSec: 86,
  skyTop: '#161734', skyMid: '#4c3e75', skyHorizon: '#ff9955', fogColor: '#d99375', sunColor: '#ffd996',
  sunDir: { x: -0.36, y: 0.27, z: 0.89 },
 },
];
