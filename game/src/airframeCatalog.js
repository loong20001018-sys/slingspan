// Airframe catalog: V1 ships 2 flight-tested airframes; schema expands to 6 rows without code changes.
export const AIRFRAME_SCHEMA_SLOTS = 6;
export const AIRFRAME_CATALOG = [
 {
  id: 'kestrel-2', name: 'KESTREL-2', tag: 'AGILE WHIP',
  summary: 'Light aerobatic frame with quick roll authority and sensitive aft CG shift.',
  massKg: 760, wingAreaM2: 12.6, liftSlope: 4.95, zeroLiftCl: 0.24, dragBase: 0.032, inducedDragK: 0.048,
  maxThrustN: 5400, rollAuthority: 2.85, pitchAuthority: 1.95, yawAuthority: 1.18,
  hitchOffsetM: 4.9, baseCgRatio: 0.30, stallAlphaDeg: 17.5, cruiseSpeedMs: 56,
  primaryColor: '#e8eef5', accentColor: '#ff7a18', wingSpanM: 10.6,
 },
 {
  id: 'valkyrie-h', name: 'VALKYRIE-H', tag: 'HEAVY TOW',
  summary: 'Twin-spar canyon hauler built for high-load pylon orbits and damped sway.',
  massKg: 1180, wingAreaM2: 16.4, liftSlope: 4.55, zeroLiftCl: 0.28, dragBase: 0.038, inducedDragK: 0.055,
  maxThrustN: 7900, rollAuthority: 2.10, pitchAuthority: 1.52, yawAuthority: 0.96,
  hitchOffsetM: 5.7, baseCgRatio: 0.27, stallAlphaDeg: 19.0, cruiseSpeedMs: 62,
  primaryColor: '#d9e3ec', accentColor: '#1fb6ff', wingSpanM: 12.2,
 },
];
