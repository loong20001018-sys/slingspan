// 6 distinct weighted gyro-drogue heads: mass, drag, gyroInertia, spinGain, and silhouettes.
const ROWS = [
 ['gyro-dart', 'GYRO-DART', 'HIGH WHIP', 'Dense tungsten spinner: crisp centrifugal whip and steady precession steer.', 145, 0.58, 0.85, 0.84, 1.45, 1.15, 0.36, 0.24, 1.35, '#ffae2b', '#fff4d2', '#f2f7fc', 'fins'],
 ['pendulum-bell', 'PENDULUM-BELL', 'STABLE VANE', 'Flared aero-bell drogue: strong weathervane tracking and deep catenary sag.', 215, 1.12, 1.42, 1.15, 0.95, 0.82, 0.62, 0.38, 1.65, '#2ce0ff', '#e2fbff', '#88f0ff', 'bell'],
 ['flywheel-s', 'FLYWHEEL-S', 'PRECESSION', 'Dual-rim flywheel: high gyro inertia lets reel-in precess the swing plane.', 175, 0.66, 0.96, 1.32, 2.35, 1.48, 0.30, 0.28, 1.50, '#8aff47', '#f0ffd9', '#c9ff8c', 'dual'],
 ['tungsten-orb', 'TUNGSTEN-ORB', 'HEAVY ANCHOR', '275 kg heavy core: massive aft CG pull and thunderous pylon-pivot momentum.', 275, 0.48, 0.78, 1.05, 1.85, 0.96, 0.44, 0.16, 1.45, '#ff4258', '#ffe0e5', '#ff8e9c', 'hex'],
 ['aero-kite', 'AERO-KITE', 'GLIDE SHROUD', 'Light lifting shroud: floats high wide arcs on low tension with agile climb.', 105, 0.92, 1.58, 0.76, 0.72, 1.05, 0.54, 0.56, 1.55, '#ffd43b', '#fff9db', '#ffe885', 'tri'],
 ['turbo-spinner', 'TURBO-SPINNER', 'RPM MAX', '6-blade air-turbine rotor hitting 6000+ RPM for razor-sharp precession steer.', 160, 0.74, 1.02, 1.42, 2.65, 1.85, 0.26, 0.32, 1.48, '#e056ff', '#fbe6ff', '#f2a6ff', 'turb'],
];
export const DROGUE_CATALOG = ROWS.map(([id, name, tag, summary, massKg, dragCoeff, refAreaM2, gyroStability, gyroInertia, spinGain, angularDamping, liftCoupling, radiusM, glowColor, coreColor, finColor, ringStyle]) => ({
 id, name, tag, summary, massKg, dragCoeff, refAreaM2, gyroStability, gyroInertia, spinGain, angularDamping, liftCoupling, radiusM, glowColor, coreColor, finColor, ringStyle,
}));
