// Gyro-drogue head catalog: V1 ships 2 drogue heads; schema expands to 6 rows without code changes.
export const DROGUE_SCHEMA_SLOTS = 6;
export const DROGUE_CATALOG = [
 {
  id: 'gyro-dart', name: 'GYRO-DART', tag: 'HIGH WHIP',
  summary: 'Dense tungsten-core spinner: huge centrifugal whip impulse, lower weathervane drag.',
  massKg: 145, dragCoeff: 0.58, refAreaM2: 0.85, gyroStability: 0.78, angularDamping: 0.36,
  liftCoupling: 0.24, radiusM: 1.35, glowColor: '#ffae2b', coreColor: '#fff4d2',
 },
 {
  id: 'pendulum-bell', name: 'PENDULUM-BELL', tag: 'STABLE VANE',
  summary: 'Flared aero-bell drogue: strong weathervane pull, deep catenary sag, slower sway.',
  massKg: 215, dragCoeff: 1.12, refAreaM2: 1.42, gyroStability: 1.15, angularDamping: 0.62,
  liftCoupling: 0.38, radiusM: 1.65, glowColor: '#38e8ff', coreColor: '#dffbff',
 },
];
