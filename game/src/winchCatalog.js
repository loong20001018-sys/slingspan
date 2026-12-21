// 5 distinct winch rigs: reel speed, motor torque cap, stiffness, damping, and snap limit.
const ROWS = [
 ['spool-light', 'SPOOL-LIGHT', 'FAST WHIP', 'High-speed electric drum for rapid ice-skater whip contraction; 13.8 kN cap.', 10, 58, 28, 16.5, 420, 26500, 340, 13800, 0.34, 0.65],
 ['capstan-hd', 'CAPSTAN-HD', 'HIGH SNAP', 'Heavy hydraulic capstan with strong damping and 22 kN pylon anchor ceiling.', 12, 72, 34, 11.2, 780, 36000, 540, 22000, 0.52, 1.15],
 ['servo-snap', 'SERVO-SNAP', 'ULTRA REEL', 'Direct-drive brushless servo: 21 m/s snap-in and fierce precession kick.', 8, 50, 25, 21.0, 540, 31000, 280, 15800, 0.30, 0.45],
 ['bungee-arc', 'BUNGEE-ARC', 'ELASTIC', 'Compliant braided elastomer line that cushions dive-to-pullup snaps smoothly.', 11, 66, 32, 13.4, 510, 17500, 680, 17200, 0.40, 0.85],
 ['titan-drum', 'TITAN-DRUM', 'MAX LOAD', 'Long-reach 84m steel cable with 27.5 kN overload limit for full-orbit flings.', 14, 84, 38, 9.4, 960, 42000, 620, 27500, 0.64, 1.45],
];
export const WINCH_CATALOG = ROWS.map(([id, name, tag, summary, minLengthM, maxLengthM, defaultLengthM, reelSpeedMs, torqueCapNm, cableStiffnessN, cableDampingNs, snapLimitN, cableLinearMassKgM, spoolInertia]) => ({
 id, name, tag, summary, minLengthM, maxLengthM, defaultLengthM, reelSpeedMs, torqueCapNm, cableStiffnessN, cableDampingNs, snapLimitN, cableLinearMassKgM, spoolInertia,
}));
