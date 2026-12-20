// Hangar Rig Matrix UI and Title Banner controller (16 active rigs / 1440 schema matrix).
import { CATALOGS, MATRIX_META } from './sortieMatrix.js';
export function createMenusController(el, cb) {
 el.btnTitleFly?.addEventListener('click', () => cb.onLaunchFlight());
 el.btnTitleHangar?.addEventListener('click', () => cb.onOpenHangar());
 el.btnHangarLaunch?.addEventListener('click', () => cb.onLaunchFlight());
 el.btnHangarHelp?.addEventListener('click', () => cb.onToggleHelp());
 function renderHangar(rigSpec) {
  if (el.hangarMatrixBadge) el.hangarMatrixBadge.textContent = `${MATRIX_META.activeCombos} RIGS FLYING - ${MATRIX_META.schemaCapacity} MATRIX`;
  if (el.hangarRigSummary) {
   el.hangarRigSummary.innerHTML =
    `<div class="rig-code">${rigSpec.rigCode}</div><div class="rig-name">${rigSpec.rigLabel}</div>` +
    `<div class="rig-mass">TOW MASS ${Math.round(rigSpec.derived.totalMassKg)} kg · RATIO ${(rigSpec.derived.massRatio * 100).toFixed(1)}% · SCHEMA 6×5×6×8 (${MATRIX_META.schemaCapacity})</div>`;
  }
  if (el.hangarAxesHost) {
   el.hangarAxesHost.innerHTML = '';
   for (const axis of MATRIX_META.axes) {
    const list = CATALOGS[axis.key], selectedIdx = rigSpec.selection[axis.key];
    const sec = document.createElement('div'); sec.className = 'axis-group';
    const hdr = document.createElement('div'); hdr.className = 'axis-header';
    hdr.innerHTML = `<span class="axis-title">${axis.label}</span><span class="axis-slots">${axis.active} FLYING / ${axis.planned} SCHEMA SLOTS</span>`;
    sec.appendChild(hdr);
    const row = document.createElement('div'); row.className = 'axis-cards';
    list.forEach((item, idx) => {
     const btn = document.createElement('button');
     btn.type = 'button';
     btn.className = `rig-card${idx === selectedIdx ? ' selected' : ''}`;
     btn.innerHTML = `<div class="rig-card-top"><span class="rig-card-name">${item.name}</span><span class="rig-card-tag">${item.tag}</span></div><div class="rig-card-desc">${item.summary}</div>`;
     btn.addEventListener('click', () => cb.onSelectAxis(axis.key, idx));
     row.appendChild(btn);
    });
    sec.appendChild(row);
    el.hangarAxesHost.appendChild(sec);
   }
  }
  if (el.hangarDeltaHost) {
   el.hangarDeltaHost.innerHTML = '';
   for (const bar of rigSpec.deltaBars) {
    const item = document.createElement('div'); item.className = 'delta-row';
    item.innerHTML = `<div class="delta-meta"><span>${bar.label}</span><span style="color:${bar.color}">${bar.unit}</span></div><div class="delta-track"><div class="delta-fill" style="width:${Math.round(bar.value * 100)}%;background:${bar.color}"></div></div>`;
    el.hangarDeltaHost.appendChild(item);
   }
   const ode = document.createElement('div'); ode.className = 'ode-readout';
   ode.innerHTML =
    `<div><span>AIRFRAME</span><strong>${rigSpec.airframe.massKg}kg · CLα ${rigSpec.airframe.liftSlope} · HITCH ${rigSpec.airframe.hitchOffsetM}m</strong></div>` +
    `<div><span>WINCH</span><strong>${rigSpec.winch.reelSpeedMs}m/s · K ${(rigSpec.winch.cableStiffnessN / 1000).toFixed(1)}kN · SNAP ${(rigSpec.winch.snapLimitN / 1000).toFixed(1)}kN</strong></div>` +
    `<div><span>DROGUE</span><strong>${rigSpec.drogue.massKg}kg · Cd ${rigSpec.drogue.dragCoeff} · GYRO ${rigSpec.drogue.gyroStability}</strong></div>` +
    `<div><span>WIND</span><strong>GUST ±${rigSpec.wind.gustAmp}m/s · SHEAR ${rigSpec.wind.shearGradient} · PAR ${rigSpec.wind.parTimeSec}s</strong></div>`;
   el.hangarDeltaHost.appendChild(ode);
  }
 }
 function setVisibility({ showTitleBanner = false, showHangar = false, coverMode = false }) {
  if (el.titleBanner) {
   el.titleBanner.classList.toggle('hidden', !showTitleBanner);
   el.titleBanner.classList.toggle('cover-compact', coverMode);
  }
  el.hangarOverlay?.classList.toggle('hidden', !showHangar);
 }
 return { renderHangar, setVisibility };
}
