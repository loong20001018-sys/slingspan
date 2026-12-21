// SLINGSPAN entry point: coupled flight + tether + gyro precession sim, 3D renderer, gauges, HUD, WebAudio, ?shot= presets.
import { createSimulation, stepSimulation } from './coupledSim.js';
import { buildRigSpec, createDefaultSelection } from './sortieMatrix.js';
import { CAMERA_MODES, createCameraState, updateAutoFramingCamera } from './cameraMath.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, SIM_FIXED_DT } from './physicsConstants.js';
import { renderWorldScene } from './sceneCompositor.js';
import { renderHudTelemetry } from './hudTelemetry.js';
import { renderCockpitDashboard } from './cockpitGauges.js';
import { renderMinimap } from './minimap.js';
import { createAudioSynth } from './audioSynth.js';
import { createInputController } from './inputController.js';
import { createMenusController } from './menus.js';
import { createResultsController } from './results.js';
import { buildDeterministicShot } from './shotPresets.js';
const $ = (id) => document.getElementById(id);
const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
const pauseOverlay = $('pauseOverlay'), helpOverlay = $('helpOverlay'), topControlsBar = $('topControlsBar');
const btnQuickCam = $('btnQuickCam'), btnQuickMute = $('btnQuickMute');
const shotParam = new URLSearchParams(window.location.search).get('shot');
const activeShot = new Set(['cover', 'course', 'menu', 'results']).has(shotParam) ? shotParam : null;
let selection = createDefaultSelection(), rigSpec = buildRigSpec(selection), sim = createSimulation(rigSpec), cam = createCameraState();
let appState = 'title', helpOpen = false, shotFrozen = false;
const audio = createAudioSynth();
const menus = createMenusController(
 { titleBanner: $('titleBanner'), hangarOverlay: $('hangarOverlay'), hangarAxesHost: $('hangarAxesHost'), hangarDeltaHost: $('hangarDeltaHost'), hangarMatrixBadge: $('hangarMatrixBadge'), hangarRigSummary: $('hangarRigSummary'), btnTitleFly: $('btnTitleFly'), btnTitleHangar: $('btnTitleHangar'), btnHangarLaunch: $('btnHangarLaunch'), btnHangarHelp: $('btnHangarHelp') },
 { onLaunchFlight: () => startSortie(), onOpenHangar: () => openHangar(), onToggleHelp: () => toggleHelp(), onSelectAxis: (k, idx) => { audio.unlock(); selection = { ...selection, [k]: idx }; rigSpec = buildRigSpec(selection); sim = createSimulation(rigSpec); applyPresetPose(sim, cam, 'menu'); menus.renderHangar(rigSpec); } }
);
const results = createResultsController(
 { resultsOverlay: $('resultsOverlay'), resultsBadge: $('resultsBadge'), resultsTitle: $('resultsTitle'), resultsRigLine: $('resultsRigLine'), resultsGrid: $('resultsGrid'), resultsTotal: $('resultsTotal'), btnResultsReplay: $('btnResultsReplay'), btnResultsHangar: $('btnResultsHangar') },
 { onRestart: () => startSortie(), onOpenHangar: () => openHangar() }
);
const input = createInputController(canvas, {
 onUserGesture: () => audio.unlock(), onCycleCamera: () => cycleCamera(), onTogglePause: () => togglePause(),
 onToggleHelp: () => toggleHelp(), onOpenHangar: () => openHangar(),
 onRestart: () => { if (appState === 'flying' || appState === 'paused' || appState === 'results') startSortie(); },
 onToggleMute: () => toggleMute(),
});
for (const [id, fn] of [['btnQuickPause', togglePause], ['btnQuickCam', cycleCamera], ['btnQuickHelp', toggleHelp], ['btnQuickMute', toggleMute], ['btnQuickHangar', openHangar], ['btnPauseResume', togglePause], ['btnPauseRestart', startSortie], ['btnPauseHangar', openHangar], ['btnPauseHelp', toggleHelp], ['btnHelpClose', () => toggleHelp(false)]]) {
 $(id)?.addEventListener('click', fn);
}
function applyPresetPose(tSim, tCam, name) {
 const p = buildDeterministicShot(name, CANVAS_WIDTH, CANVAS_HEIGHT);
 Object.assign(tSim.plane, { pos: { ...p.sim.plane.pos }, vel: { ...p.sim.plane.vel }, yaw: p.sim.plane.yaw, pitch: p.sim.plane.pitch, roll: p.sim.plane.roll, basis: p.sim.plane.basis, hitchWorldPos: p.sim.plane.hitchWorldPos });
 Object.assign(tSim.tether, { nodes: p.sim.tether.nodes.map((n) => ({ ...n })), droguePos: { ...p.sim.tether.droguePos }, trail: p.sim.tether.trail.map((t) => ({ ...t })), tensionN: p.sim.tether.tensionN, tensionRatio: p.sim.tether.tensionRatio, hitchPullDir: { ...p.sim.tether.hitchPullDir }, gyro: { ...p.sim.tether.gyro } });
 Object.assign(tCam, p.cam);
}
function resizeCanvas() {
 const dpr = Math.min(window.devicePixelRatio || 1, 2);
 canvas.width = Math.round(CANVAS_WIDTH * dpr); canvas.height = Math.round(CANVAS_HEIGHT * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function syncOverlays() {
 const inFlight = appState === 'flying' || appState === 'paused';
 menus.setVisibility({ showTitleBanner: appState === 'title', showHangar: appState === 'hangar', coverMode: activeShot === 'cover' });
 pauseOverlay?.classList.toggle('hidden', appState !== 'paused');
 helpOverlay?.classList.toggle('hidden', !helpOpen);
 topControlsBar?.classList.toggle('hidden', !inFlight || Boolean(activeShot));
 if (appState !== 'results') results.hide();
}
function startSortie() {
 audio.unlock(); helpOpen = shotFrozen = false; rigSpec = buildRigSpec(selection); sim = createSimulation(rigSpec); cam = createCameraState();
 updateAutoFramingCamera(cam, sim, SIM_FIXED_DT, CANVAS_WIDTH, CANVAS_HEIGHT, true); appState = 'flying'; syncOverlays();
}
function openHangar() {
 audio.unlock(); helpOpen = shotFrozen = false; appState = 'hangar'; rigSpec = buildRigSpec(selection); sim = createSimulation(rigSpec);
 applyPresetPose(sim, cam, 'menu'); menus.renderHangar(rigSpec); syncOverlays();
}
function togglePause() {
 if (appState === 'flying') { appState = 'paused'; input.clear(); syncOverlays(); } else if (appState === 'paused') { appState = 'flying'; syncOverlays(); }
}
function toggleHelp(force = null) { helpOpen = force !== null ? Boolean(force) : !helpOpen; syncOverlays(); }
function cycleCamera() { cam.modeIndex = (cam.modeIndex + 1) % CAMERA_MODES.length; if (btnQuickCam) btnQuickCam.textContent = `CAM: ${CAMERA_MODES[cam.modeIndex]}`; }
function toggleMute() { const m = audio.setMuted(!audio.isMuted()); if (btnQuickMute) btnQuickMute.textContent = m ? 'AUDIO: OFF' : 'AUDIO: ON'; }
function renderFrame() {
 ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
 renderWorldScene(ctx, cam, sim);
 if (appState !== 'hangar') {
  renderHudTelemetry(ctx, cam, sim, { suppressBanner: activeShot === 'cover' || appState === 'results', hideHints: Boolean(activeShot) || appState === 'title' || appState === 'results' });
  renderMinimap(ctx, CANVAS_WIDTH, sim);
  renderCockpitDashboard(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, sim);
 }
}
resizeCanvas(); window.addEventListener('resize', resizeCanvas);
if (activeShot) {
 shotFrozen = true;
 const b = buildDeterministicShot(activeShot, CANVAS_WIDTH, CANVAS_HEIGHT);
 sim = b.sim; cam = b.cam; rigSpec = sim.rigSpec; selection = { ...rigSpec.selection };
 if (activeShot === 'cover') { appState = 'title'; syncOverlays(); menus.setVisibility({ showTitleBanner: true, showHangar: false, coverMode: true }); }
 else if (activeShot === 'course') { appState = 'flying'; syncOverlays(); }
 else if (activeShot === 'menu') { appState = 'hangar'; menus.renderHangar(rigSpec); syncOverlays(); }
 else { appState = 'results'; syncOverlays(); results.show(sim); }
 renderFrame();
} else {
 menus.renderHangar(rigSpec); applyPresetPose(sim, cam, 'cover'); appState = 'title'; syncOverlays(); renderFrame();
}
let lastTs = performance.now(), accum = 0;
function tick(now) {
 const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000)); lastTs = now;
 if (!shotFrozen) {
  if (appState === 'flying' && !helpOpen) {
   accum += rawDt;
   while (accum >= SIM_FIXED_DT) {
    stepSimulation(sim, input.sampleControls(SIM_FIXED_DT), SIM_FIXED_DT); accum -= SIM_FIXED_DT;
    if (sim.status !== 'flying') { appState = 'results'; syncOverlays(); results.show(sim); break; }
   }
   updateAutoFramingCamera(cam, sim, rawDt, CANVAS_WIDTH, CANVAS_HEIGHT, false); audio.update(sim, true, rawDt);
  } else {
   if (appState === 'title' || appState === 'hangar') { sim.timeSec += rawDt * 0.55; sim.plane.propAngle = (sim.plane.propAngle + rawDt * 38) % (Math.PI * 2); sim.tether.drogueSpinRad += rawDt * 12; }
   audio.update(sim, false, rawDt);
  }
  renderFrame();
 }
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
