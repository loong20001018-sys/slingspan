// 6 distinct weighted gyro-drogue heads: mass, drag, gyroInertia, spinGain, and silhouettes.
const ROWS = [
 ['gyro-dart','GYRO-DART','HIGH WHIP','Dense tungsten spinner: crisp centrifugal whip and precession steer.',145,.58,.85,.84,1.45,1.15,.36,.24,1.35,'#ffae2b','#fff4d2','#f2f7fc','fins'],
 ['pendulum-bell','PENDULUM-BELL','STABLE VANE','Flared aero-bell drogue: strong weathervane tracking and catenary sag.',215,1.12,1.42,1.15,.95,.82,.62,.38,1.65,'#2ce0ff','#e2fbff','#88f0ff','bell'],
 ['flywheel-s','FLYWHEEL-S','PRECESSION','Dual-rim flywheel: high gyro inertia precesses the whip plane.',175,.66,.96,1.32,2.35,1.48,.3,.28,1.5,'#8aff47','#f0ffd9','#c9ff8c','dual'],
 ['tungsten-orb','TUNGSTEN-ORB','HEAVY ANCHOR','275 kg heavy core: massive aft CG pull and pylon-pivot momentum.',275,.48,.78,1.05,1.85,.96,.44,.16,1.45,'#ff4258','#ffe0e5','#ff8e9c','hex'],
 ['aero-kite','AERO-KITE','GLIDE SHROUD','Light lifting shroud: floats high wide arcs on low tension.',105,.92,1.58,.76,.72,1.05,.54,.56,1.55,'#ffd43b','#fff9db','#ffe885','tri'],
 ['turbo-spinner','TURBO-SPINNER','RPM MAX','6-blade turbine rotor hitting 6000+ RPM for razor precession steer.',160,.74,1.02,1.42,2.65,1.85,.26,.32,1.48,'#e056ff','#fbe6ff','#f2a6ff','turb'],
];
export const DROGUE_CATALOG = ROWS.map(([id,name,tag,summary,massKg,dragCoeff,refAreaM2,gyroStability,gyroInertia,spinGain,angularDamping,liftCoupling,radiusM,glowColor,coreColor,finColor,ringStyle])=>({
 id,name,tag,summary,massKg,dragCoeff,refAreaM2,gyroStability,gyroInertia,spinGain,angularDamping,liftCoupling,radiusM,glowColor,coreColor,finColor,ringStyle,
}));
