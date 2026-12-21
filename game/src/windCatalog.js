// 8 distinct wind regimes: 3D drift vector, altitude shear, harmonic gusts, and ridge thermals.
const ROWS = [
 ['ridge-breeze', 'RIDGE-BREEZE', 'LAMINAR', 'Crisp valley cross-breeze with gentle ridge lift.', 4.2, 0.3, -2.4, 0.018, 2.2, 0.28, 2.6, 0],
 ['canyon-shear', 'CANYON-SHEAR', 'CROSSWIND', 'Brisk cross-canyon shear that excites sway resonance.', -9.5, 0.6, -4.8, 0.042, 5.4, 0.52, 4.5, 6],
 ['thermal-pulse', 'THERMAL-PULSE', 'UPDRAFTS', 'Boisterous sunlit canyon thermals lifting the drogue.', 2.5, 1.6, -1.8, 0.022, 3.1, 0.36, 7.4, 2],
 ['gale-cross', 'GALE-CROSS', 'GALE 14m/s', 'Roaring 14 m/s beam gale demanding gyro precession control.', 13.8, 0.8, -5.2, 0.056, 6.8, 0.64, 5.2, 10],
 ['valley-calm', 'VALLEY-CALM', 'GLASS AIR', 'Near-zero laminar dawn air for pure pendulum precision.', 1.1, 0.1, -0.6, 0.008, 0.8, 0.18, 1.2, -4],
 ['jet-stream', 'JET-STREAM', 'HIGH SHEAR', 'Strong upper-altitude headwind shear above 110m.', -4.8, 0.2, -11.4, 0.068, 4.2, 0.44, 3.0, 8],
 ['katabatic', 'KATABATIC', 'DOWNDRAFT', 'Cold mountain sink drafts testing slack-to-taut recovery.', 6.6, -2.1, 4.2, 0.036, 4.6, 0.48, 1.8, 5],
 ['rotor-gust', 'ROTOR-GUST', 'TURBULENT', 'Rapid oscillating ridge rotors that test sway damping.', -7.8, 0.5, 3.4, 0.048, 7.6, 0.82, 5.8, 9],
];
export const WIND_CATALOG = ROWS.map(([id, name, tag, summary, wx, wy, wz, shearGradient, gustAmp, gustFreq, thermalStrength, parDeltaSec]) => ({
 id, name, tag, summary, baseWindVec: { x: wx, y: wy, z: wz }, shearGradient, gustAmp, gustFreq, thermalStrength, parDeltaSec,
}));
