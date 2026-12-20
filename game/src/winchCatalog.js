// Winch rig catalog: V1 ships 2 winch rigs; schema expands to 5 rows without code changes.
export const WINCH_SCHEMA_SLOTS = 5;
export const WINCH_CATALOG = [
 {
  id: 'spool-light', name: 'SPOOL-LIGHT', tag: 'FAST WHIP',
  summary: 'High-speed electric reel for rapid ice-skater whip contraction; tighter snap limit.',
  minLengthM: 10, maxLengthM: 58, defaultLengthM: 28, reelSpeedMs: 16.5, torqueCapNm: 420,
  cableStiffnessN: 26500, cableDampingNs: 340, snapLimitN: 13800, cableLinearMassKgM: 0.34, spoolInertia: 0.65,
 },
 {
  id: 'capstan-hd', name: 'CAPSTAN-HD', tag: 'HIGH SNAP',
  summary: 'Heavy hydraulic capstan with high elasticity damping and 22 kN pylon anchor ceiling.',
  minLengthM: 12, maxLengthM: 72, defaultLengthM: 34, reelSpeedMs: 11.2, torqueCapNm: 780,
  cableStiffnessN: 36000, cableDampingNs: 540, snapLimitN: 22000, cableLinearMassKgM: 0.52, spoolInertia: 1.15,
 },
];
