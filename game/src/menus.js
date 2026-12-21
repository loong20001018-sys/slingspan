// Hangar Rig Matrix UI and compact Title Banner controller: 1440 Rigs x 8 Courses.
import { CATALOGS, MATRIX_META } from './sortieMatrix.js';
export function createMenusController(el, cb) {
 el.btnTitleFly?.addEventListener('click', () => cb.onLaunchFlight());
 el.btnTitleHangar?.addEventListener('click', () => cb.onOpenHangar());
 el.btnHangarLaunch?.addEventListener('click', () => cb.onLaunchFlight());
 el.btnHangarHelp?.addEventListener('click', () => cb.onToggleHelp());
 function renderHangar(rigSpec) {
  if (el.hangarMatrixBadge) el.hangarMatrixBadge.textContent = `${MATRIX_META.totalRigs} RIGS · ${MATRIX_META.totalCourses} COURSES`;
  if (el.hangarRigSummary) el.hangarRigSummary.innerHTML = `<div class="rig-code">${rigSpec.rigCode}</div><div class="rig-name">${rigSpec.rigLabel}</div><div class="rig-mass">${rigSpec.courseLabel} · TOW ${Math.round(rigSpec.derived.totalMassKg)}kg · PAR ${rigSpec.parTimeSec}s</div>`;
  if (el.hangarAxesHost) {
   el.hangarAxesHost.innerHTML = '';
   for (const axis of [...MATRIX_META.rigAxes, MATRIX_META.courseAxis]) {
    const list = CATALOGS[axis.key], sel = rigSpec.selection[axis.key], sec = document.createElement('div');
    sec.className = 'axis-group';
    sec.innerHTML = `<div class="axis-header"><span class="axis-title">${axis.label} (${axis.count})</span><span class="axis-slots">${list[sel].name} · ${list[sel].tag}</span></div>`;
    const row = document.createElement('div');
    row.className = `axis-chips cols-${list.length >= 8 ? 4 : list.length >= 5 ? 3 : 2}`;
    list.forEach((it, idx) => {
     const b = document.createElement('button'); b.type = 'button'; b.title = it.summary;
     b.className = `rig-chip${idx === sel ? ' selected' : ''}`;
     b.innerHTML = `<span class="chip-name">${it.name}</span><span class="chip-tag">${it.tag}</span>`;
     b.addEventListener('click', () => cb.onSelectAxis(axis.key, idx));
     row.appendChild(b);
    });
    sec.appendChild(row); el.hangarAxesHost.appendChild(sec);
   }
  }
  if (el.hangarDeltaHost) {
   const bars = rigSpec.deltaBars.map((b) => `<div class="delta-row"><div class="delta-meta"><span>${b.label}</span><span style="color:${b.color}">${b.unit}</span></div><div class="delta-track"><div class="delta-fill" style="width:${Math.round(b.value * 100)}%;background:${b.color}"></div></div></div>`).join('');
   el.hangarDeltaHost.innerHTML = bars + `<div class="ode-readout">` +
    `<div><span>AIR</span><strong>${rigSpec.airframe.massKg}kg · CLα ${rigSpec.airframe.liftSlope} · ${rigSpec.airframe.tailType.toUpperCase()}</strong></div>` +
    `<div><span>WINCH</span><strong>${rigSpec.winch.reelSpeedMs}m/s · K ${(rigSpec.winch.cableStiffnessN / 1000).toFixed(1)}kN · SNAP ${(rigSpec.winch.snapLimitN / 1000).toFixed(1)}kN</strong></div>` +
    `<div><span>GYRO</span><strong>${rigSpec.drogue.massKg}kg · I ${rigSpec.drogue.gyroInertia} · SPIN×${rigSpec.drogue.spinGain}</strong></div>` +
    `<div><span>WIND</span><strong>GUST ±${rigSpec.wind.gustAmp}m/s · SHEAR ${rigSpec.wind.shearGradient}</strong></div></div>`;
  }
 }
 function setVisibility({ showTitleBanner = false, showHangar = false, coverMode = false }) {
  if (el.titleBanner) { el.titleBanner.classList.toggle('hidden', !showTitleBanner); el.titleBanner.classList.toggle('cover-compact', coverMode); }
  el.hangarOverlay?.classList.toggle('hidden', !showHangar);
 }
 return { renderHangar, setVisibility };
}
