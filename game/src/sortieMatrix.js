// Sortie content matrix: 6 Airframes x 5 Winches x 6 Drogues x 8 Winds = 1440 Rigs x 8 Courses.
import { AIRFRAME_CATALOG } from './airframeCatalog.js';
import { COURSE_CATALOG } from './courseCatalog.js';
import { DROGUE_CATALOG } from './drogueCatalog.js';
import { clamp } from './vec3.js';
import { WINCH_CATALOG } from './winchCatalog.js';
import { WIND_CATALOG } from './windCatalog.js';
export const MATRIX_META = {
 rigAxes: [
  { key: 'airframe', label: 'AIRFRAME', count: AIRFRAME_CATALOG.length },
  { key: 'winch', label: 'WINCH RIG', count: WINCH_CATALOG.length },
  { key: 'drogue', label: 'DROGUE HEAD', count: DROGUE_CATALOG.length },
  { key: 'wind', label: 'WIND REGIME', count: WIND_CATALOG.length },
 ],
 courseAxis: { key: 'course', label: 'COURSE', count: COURSE_CATALOG.length },
 totalRigs: AIRFRAME_CATALOG.length * WINCH_CATALOG.length * DROGUE_CATALOG.length * WIND_CATALOG.length,
 totalCourses: COURSE_CATALOG.length,
 totalSorties: AIRFRAME_CATALOG.length * WINCH_CATALOG.length * DROGUE_CATALOG.length * WIND_CATALOG.length * COURSE_CATALOG.length,
};
export const CATALOGS = { airframe: AIRFRAME_CATALOG, winch: WINCH_CATALOG, drogue: DROGUE_CATALOG, wind: WIND_CATALOG, course: COURSE_CATALOG };
export const createDefaultSelection = () => ({ airframe: 0, winch: 0, drogue: 0, wind: 0, course: 0 });
export function buildRigSpec(sel) {
 const ai = ((sel.airframe | 0) + AIRFRAME_CATALOG.length) % AIRFRAME_CATALOG.length;
 const wi = ((sel.winch | 0) + WINCH_CATALOG.length) % WINCH_CATALOG.length;
 const di = ((sel.drogue | 0) + DROGUE_CATALOG.length) % DROGUE_CATALOG.length;
 const wni = ((sel.wind | 0) + WIND_CATALOG.length) % WIND_CATALOG.length;
 const ci = ((sel.course | 0) + COURSE_CATALOG.length) % COURSE_CATALOG.length;
 const af = AIRFRAME_CATALOG[ai], wn = WINCH_CATALOG[wi], dr = DROGUE_CATALOG[di], wd = WIND_CATALOG[wni], cr = COURSE_CATALOG[ci];
 const totalMassKg = af.massKg + dr.massKg + wn.defaultLengthM * wn.cableLinearMassKgM;
 const massRatio = dr.massKg / af.massKg;
 const whipAuthority = clamp((massRatio * wn.reelSpeedMs * 1.35) / (0.65 + dr.dragCoeff * 0.45), 0.18, 1);
 const gyroPrecession = clamp((dr.gyroInertia * dr.spinGain * wn.reelSpeedMs) / 56, 0.16, 1);
 const snapCeiling = clamp(wn.snapLimitN / 28000, 0.2, 1);
 const weathervaneStability = clamp((dr.dragCoeff * dr.refAreaM2 * dr.gyroStability * 0.48) / (1 + wd.gustAmp * 0.05), 0.18, 1);
 const windSeverity = clamp((Math.hypot(wd.baseWindVec.x, wd.baseWindVec.z) + wd.gustAmp * 1.25) / 24, 0.12, 1);
 const rigIndex = (((ai * WINCH_CATALOG.length + wi) * DROGUE_CATALOG.length + di) * WIND_CATALOG.length + wni) + 1;
 return {
  rigIndex, rigCode: `RIG-${String(rigIndex).padStart(4, '0')}/${MATRIX_META.totalRigs}`,
  rigLabel: `${af.name} · ${wn.name} · ${dr.name} · ${wd.name}`, courseLabel: `${cr.name} (${cr.tag})`,
  parTimeSec: Math.max(58, cr.parTimeSec + wd.parDeltaSec),
  selection: { airframe: ai, winch: wi, drogue: di, wind: wni, course: ci },
  airframe: af, winch: wn, drogue: dr, wind: wd, course: cr,
  derived: { totalMassKg, massRatio, whipAuthority, gyroPrecession, snapCeiling, weathervaneStability, windSeverity },
  deltaBars: [
   { label: 'WHIP AUTHORITY', value: whipAuthority, unit: `${Math.round(whipAuthority * 100)}%`, color: '#ffae2b' },
   { label: 'GYRO PRECESSION', value: gyroPrecession, unit: `${dr.gyroInertia.toFixed(2)} I·ω`, color: '#b474ff' },
   { label: 'SNAP CEILING', value: snapCeiling, unit: `${(wn.snapLimitN / 1000).toFixed(1)} kN`, color: '#ff5268' },
   { label: 'VANE STABILITY', value: weathervaneStability, unit: `${Math.round(weathervaneStability * 100)}%`, color: '#38e8ff' },
   { label: 'WIND SHEAR LOAD', value: windSeverity, unit: `${Math.hypot(wd.baseWindVec.x, wd.baseWindVec.z).toFixed(1)} m/s`, color: '#5effa8' },
  ],
 };
}
