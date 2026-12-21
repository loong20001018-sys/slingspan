// Post-sortie and crash results overlay controller with detailed score breakdown.
export function createResultsController(el, cb) {
 el.btnResultsReplay?.addEventListener('click', () => cb.onRestart());
 el.btnResultsHangar?.addEventListener('click', () => cb.onOpenHangar());
 function show(sim) {
  const crashed = sim.status === 'crashed';
  if (el.resultsBadge) {
   el.resultsBadge.textContent = crashed ? 'SORTIE ABORTED' : 'SLINGSHOT CHAIN COMPLETE';
   el.resultsBadge.className = `results-badge ${crashed ? 'danger' : 'success'}`;
  }
  if (el.resultsTitle) el.resultsTitle.textContent = crashed ? sim.crashReason || 'AIRFRAME IMPACT' : 'RUNWAY TOUCHDOWN';
  if (el.resultsRigLine) el.resultsRigLine.textContent = `${sim.rigSpec.rigCode} · ${sim.rigSpec.course.name} · ${sim.rigSpec.airframe.name}`;
  const mins = Math.floor(sim.timeSec / 60), secs = (sim.timeSec % 60).toFixed(1).padStart(4, '0');
  const cleared = sim.pylons.pylons.filter((p) => p.cleared).length;
  const rows = [
   ['SORTIE TIME', `${mins}:${secs} (PAR ${sim.rigSpec.parTimeSec}s)`, `+${sim.score.timeBonus}`],
   ['PYLON CHAIN', `${cleared}/${sim.pylons.pylons.length} (${sim.pylons.pivotsCompleted} PIVOTS)`, `+${sim.score.pylonScore}`],
   ['WHIP & PRECESSION', `PEAK ${(sim.tether.peakTensionN / 1000).toFixed(1)}kN · ${Math.round(sim.tether.gyro.spinRpm)}RPM`, `+${sim.score.whipBonus}`],
   ['SNAP CONTROL', `${sim.tether.snapCount} HARD SNAPS`, `+${sim.score.snapControl}`],
   ['RUNWAY TOUCHDOWN', crashed ? 'NO TOUCHDOWN' : `${sim.score.landingGrade} (${sim.score.smoothTouchdownMs.toFixed(1)} m/s)`, crashed ? '+0' : `+${sim.score.landingBonus}`],
  ];
  if (el.resultsGrid) {
   el.resultsGrid.innerHTML = rows.map(([l, v, p]) => `<div class="res-row"><div class="res-label">${l}</div><div class="res-val">${v}</div><div class="res-pts">${p}</div></div>`).join('');
  }
  if (el.resultsTotal) el.resultsTotal.textContent = String(sim.score.total);
  el.resultsOverlay?.classList.remove('hidden');
 }
 function hide() { el.resultsOverlay?.classList.add('hidden'); }
 return { show, hide };
}
