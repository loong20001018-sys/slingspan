// Sortie content matrix: Airframe x Winch x Drogue x Wind -> live ODE RigSpec.
// V1 active: 2x2x2x2 = 16 flying rigs. Schema capacity: 6x5x6x8 = 1440 rigs.
import { AIRFRAME_CATALOG, AIRFRAME_SCHEMA_SLOTS } from './airframeCatalog.js';
import { DROGUE_CATALOG, DROGUE_SCHEMA_SLOTS } from './drogueCatalog.js';
import { clamp } from './vec3.js';
import { WINCH_CATALOG, WINCH_SCHEMA_SLOTS } from './winchCatalog.js';
import { WIND_CATALOG, WIND_SCHEMA_SLOTS } from './windCatalog.js';
export const MATRIX_META = {
 axes: [
  { key: 'airframe', label: 'AIRFRAME', active: AIRFRAME_CATALOG.length, planned: AIRFRAME_SCHEMA_SLOTS },
  { key: 'winch', label: 'WINCH RIG', active: WINCH_CATALOG.length, planned: WINCH_SCHEMA_SLOTS },
  { key: 'drogue', label: 'DROGUE HEAD', active: DROGUE_CATALOG.length, planned: DROGUE_SCHEMA_SLOTS },
  { key: 'wind', label: 'WIND REGIME', active: WIND_CATALOG.length, planned: WIND_SCHEMA_SLOTS },
 ],
 activeCombos: AIRFRAME_CATALOG.length * WINCH_CATALOG.length * DROGUE_CATALOG.length * WIND_CATALOG.length,
 schemaCapacity: AIRFRAME_SCHEMA_SLOTS * WINCH_SCHEMA_SLOTS * DROGUE_SCHEMA_SLOTS * WIND_SCHEMA_SLOTS,
};
export const CATALOGS = { airframe: AIRFRAME_CATALOG, winch: WINCH_CATALOG, drogue: DROGUE_CATALOG, wind: WIND_CATALOG };
export const createDefaultSelection = () => ({ airframe: 0, winch: 0, drogue: 0, wind: 0 });
export function buildRigSpec(selection) {
 const airframe = AIRFRAME_CATALOG[selection.airframe % AIRFRAME_CATALOG.length];
 const winch = WINCH_CATALOG[selection.winch % WINCH_CATALOG.length];
 const drogue = DROGUE_CATALOG[selection.drogue % DROGUE_CATALOG.length];
 const wind = WIND_CATALOG[selection.wind % WIND_CATALOG.length];
 const totalMassKg = airframe.massKg + drogue.massKg + winch.defaultLengthM * winch.cableLinearMassKgM;
 const massRatio = drogue.massKg / airframe.massKg;
 const whipAuthority = clamp((massRatio * winch.reelSpeedMs * 1.45) / (0.65 + drogue.dragCoeff * 0.45), 0.25, 1.0);
 const snapCeiling = clamp(winch.snapLimitN / 24000, 0.2, 1.0);
 const weathervaneStability = clamp((drogue.dragCoeff * drogue.refAreaM2 * drogue.gyroStability * 0.48) / (1 + wind.gustAmp * 0.05), 0.2, 1.0);
 const cgShiftSpan = clamp((massRatio * airframe.hitchOffsetM * 0.55) / 1.35, 0.2, 1.0);
 const windSeverity = clamp((Math.hypot(wind.baseWindVec.x, wind.baseWindVec.z) + wind.gustAmp * 1.35) / 22, 0.15, 1.0);
 const rigIndex = (((selection.airframe * WINCH_CATALOG.length + selection.winch) * DROGUE_CATALOG.length + selection.drogue) * WIND_CATALOG.length + selection.wind) + 1;
 return {
  rigCode: `RIG-${String(rigIndex).padStart(2, '0')}/${MATRIX_META.activeCombos}`,
  rigLabel: `${airframe.name} · ${winch.name} · ${drogue.name} · ${wind.name}`,
  selection: { ...selection },
  airframe, winch, drogue, wind,
  derived: { totalMassKg, massRatio, whipAuthority, snapCeiling, weathervaneStability, cgShiftSpan, windSeverity },
  deltaBars: [
   { label: 'WHIP AUTHORITY', value: whipAuthority, unit: `${Math.round(whipAuthority * 100)}%`, color: '#ffae2b' },
   { label: 'SNAP CEILING', value: snapCeiling, unit: `${(winch.snapLimitN / 1000).toFixed(1)} kN`, color: '#ff5268' },
   { label: 'VANE STABILITY', value: weathervaneStability, unit: `${Math.round(weathervaneStability * 100)}%`, color: '#38e8ff' },
   { label: 'CG SHIFT SPAN', value: cgShiftSpan, unit: `${(cgShiftSpan * 24).toFixed(1)}% MAC`, color: '#a9ff68' },
   { label: 'WIND SHEAR LOAD', value: windSeverity, unit: `${Math.hypot(wind.baseWindVec.x, wind.baseWindVec.z).toFixed(1)} m/s`, color: '#c88cff' },
  ],
 };
}
