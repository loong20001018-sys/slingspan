// 6 distinct flight airframes: real ODE constants + 3D livery, wing span/chord, and tail geometry.
const ROWS = [
 ['kestrel-2','KESTREL-2','AGILE WHIP','Nimble aerobatic frame with sharp roll authority and aft CG feedback.',760,12.6,4.95,.24,.032,.048,5600,2.9,1.98,1.2,4.9,.3,17.5,57,'#f7f9fc','#ff6a18','#3f5166',10.6,1,'conv'],
 ['valkyrie-h','VALKYRIE-H','HEAVY TOW','Twin-fin canyon hauler built for high-G pylon pivots and damped sway.',1180,16.4,4.55,.28,.038,.055,8200,2.1,1.54,.98,5.7,.27,19,62,'#eaf1f8','#169ef0','#35485c',12.6,1.15,'twin'],
 ['swift-v','SWIFT-V','V-TAIL RACER','Low-drag V-tail sprinter with blistering speed and twitchy slack dives.',680,10.4,5.15,.21,.025,.044,5900,3.15,2.1,1.08,4.5,.31,16,66,'#fff6e0','#e6334c','#4a3d49',9.6,.9,'vtail'],
 ['condor-l','CONDOR-L','HIGH ASPECT','Long-span T-tail glider-tug: effortless thermal lift and wide whip arcs.',890,17.8,5.45,.33,.028,.034,5200,1.92,1.65,1.12,6.1,.28,20.5,52,'#f2fbf5','#12b878','#2f4e45',14.2,.86,'ttail'],
 ['apex-delta','APEX-DELTA','CLIPPED STUNT','Ultra-light clipped-wing tumbler with extreme roll rate and whip snap.',620,9.8,4.65,.2,.035,.058,5500,3.45,2.25,1.35,4.2,.32,18,60,'#f6f2ff','#8d48ff','#3a3454',9,1.22,'conv'],
 ['bison-x','BISON-X','SUPER HAULER','Armored twin-boom workhorse that tames tungsten drogues and cross-gales.',1420,19.6,4.35,.31,.044,.062,9800,1.78,1.38,.92,6.4,.25,21,58,'#fbf3e8','#d97a16','#4c3f34',13.4,1.28,'twin'],
];
export const AIRFRAME_CATALOG = ROWS.map(([id,name,tag,summary,massKg,wingAreaM2,liftSlope,zeroLiftCl,dragBase,inducedDragK,maxThrustN,rollAuthority,pitchAuthority,yawAuthority,hitchOffsetM,baseCgRatio,stallAlphaDeg,cruiseSpeedMs,primaryColor,accentColor,bellyColor,wingSpanM,chordScale,tailType])=>({
 id,name,tag,summary,massKg,wingAreaM2,liftSlope,zeroLiftCl,dragBase,inducedDragK,maxThrustN,rollAuthority,pitchAuthority,yawAuthority,hitchOffsetM,baseCgRatio,stallAlphaDeg,cruiseSpeedMs,primaryColor,accentColor,bellyColor,wingSpanM,chordScale,tailType,
}));
