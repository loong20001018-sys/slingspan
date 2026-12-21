// 8 distinct wind regimes: 3D drift vector, altitude shear, harmonic gusts, and ridge thermals.
const ROWS = [
 ['ridge-breeze','RIDGE-BREEZE','LAMINAR','Crisp valley cross-breeze with gentle ridge lift.',4.2,.3,-2.4,.018,2.2,.28,2.6,0],
 ['canyon-shear','CANYON-SHEAR','CROSSWIND','Brisk cross-canyon shear that excites sway resonance.',-9.5,.6,-4.8,.042,5.4,.52,4.5,6],
 ['thermal-pulse','THERMAL-PULSE','UPDRAFTS','Boisterous sunlit canyon thermals lifting the drogue.',2.5,1.6,-1.8,.022,3.1,.36,7.4,2],
 ['gale-cross','GALE-CROSS','GALE 14m/s','Roaring 14 m/s beam gale demanding precession control.',13.8,.8,-5.2,.056,6.8,.64,5.2,10],
 ['valley-calm','VALLEY-CALM','GLASS AIR','Near-zero laminar dawn air for pendulum precision.',1.1,.1,-.6,.008,.8,.18,1.2,-4],
 ['jet-stream','JET-STREAM','HIGH SHEAR','Strong upper-altitude headwind shear above 110m.',-4.8,.2,-11.4,.068,4.2,.44,3,8],
 ['katabatic','KATABATIC','DOWNDRAFT','Cold mountain sink drafts testing snap recovery.',6.6,-2.1,4.2,.036,4.6,.48,1.8,5],
 ['rotor-gust','ROTOR-GUST','TURBULENT','Rapid oscillating ridge rotors testing sway damping.',-7.8,.5,3.4,.048,7.6,.82,5.8,9],
];
export const WIND_CATALOG = ROWS.map(([id,name,tag,summary,wx,wy,wz,shearGradient,gustAmp,gustFreq,thermalStrength,parDeltaSec])=>({
 id,name,tag,summary,baseWindVec:{x:wx,y:wy,z:wz},shearGradient,gustAmp,gustFreq,thermalStrength,parDeltaSec,
}));
