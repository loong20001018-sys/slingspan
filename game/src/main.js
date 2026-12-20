// SLINGSPAN entry point: coupled flight + tether sim, 3D renderer, gauges, HUD, WebAudio, and ?shot= presets.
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
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const pauseOverlay = $('pauseOverlay');
const helpOverlay = $('helpOverlay');
const topControlsBar = $('topControlsBar');
const btnQuickCam = $('btnQuickCam');
const btnQuickMute = $('btnQuickMute');
const shotParam = new URLSearchParams(window.location.search).get('shot');
const activeShot = new Set(['cover', 'course', 'menu', 'results']).has(shotParam) ? shotParam : null;
let selection = createDefaultSelection();
let rigSpec = buildRigSpec(selection);
let sim = createSimulation(rigSpec);
let cam = createCameraState();
let appState = 'title';
let helpOpen = false;
let shotFrozen = false;
const audio = createAudioSynth();
const menus = createMenusController(
 {
  titleBanner: $('titleBanner'), hangarOverlay: $('hangarOverlay'),
  hangarAxesHost: $('hangarAxesHost'), hangarDeltaHost: $('hangarDeltaHost'),
  hangarMatrixBadge: $('hangarMatrixBadge'), hangarRigSummary: $('hangarRigSummary'),
  btnTitleFly: $('btnTitleFly'), btnTitleHangar: $('btnTitleHangar'),
  btnHangarLaunch: $('btnHangarLaunch'), btnHangarHelp: $('btnHangarHelp'),
 },
 {
  onLaunchFlight: () => startSortie(),
  onOpenHangar: () => openHangar(),
  onToggleHelp: () => toggleHelp(),
  onSelectAxis: (axisKey, idx) => {
   audio.unlock();
   selection = { ...selection, [axisKey]: idx };
   rigSpec = buildRigSpec(selection);
   sim = createSimulation(rigSpec);
   configureDemoPreviewPose(sim, cam);
   menus.renderHangar(rigSpec);
  },
 }
);
const results = createResultsController(
 {
  resultsOverlay: $('resultsOverlay'), resultsBadge: $('resultsBadge'),
  resultsTitle: $('resultsTitle'), resultsRigLine: $('resultsRigLine'),
  resultsGrid: $('resultsGrid'), resultsTotal: $('resultsTotal'),
  btnResultsReplay: $('btnResultsReplay'), btnResultsHangar: $('btnResultsHangar'),
 },
 { onRestart: () => startSortie(), onOpenHangar: () => openHangar() }
);
const input = createInputController(canvas, {
 onUserGesture: () => audio.unlock(),
 onCycleCamera: () => cycleCamera(),
 onTogglePause: () => togglePause(),
 onToggleHelp: () => toggleHelp(),
 onOpenHangar: () => openHangar(),
 onRestart: () => { if (appState === 'flying' || appState === 'paused' || appState === 'results') startSortie(); },
 onToggleMute: () => toggleMute(),
});
$('btnQuickPause')?.addEventListener('click', () => togglePause());
$('btnQuickCam')?.addEventListener('click', () => cycleCamera());
$('btnQuickHelp')?.addEventListener('click', () => toggleHelp());
$('btnQuickMute')?.addEventListener('click', () => toggleMute());
$('btnQuickHangar')?.addEventListener('click', () => openHangar());
$('btnPauseResume')?.addEventListener('click', () => togglePause());
$('btnPauseRestart')?.addEventListener('click', () => startSortie());
$('btnPauseHangar')?.addEventListener('click', () => openHangar());
$('btnPauseHelp')?.addEventListener('click', () => toggleHelp());
$('btnHelpClose')?.addEventListener('click', () => toggleHelp(false));
function configureDemoPreviewPose(targetSim, targetCam) {
 const preset = buildDeterministicShot('cover', CANVAS_WIDTH, CANVAS_HEIGHT);
 Object.assign(targetSim.plane, {
  pos: { ...preset.sim.plane.pos }, vel: { ...preset.sim.plane.vel },
  yaw: preset.sim.plane.yaw, pitch: preset.sim.plane.pitch, roll: preset.sim.plane.roll,
  basis: preset.sim.plane.basis, hitchWorldPos: preset.sim.plane.hitchWorldPos,
 });
 Object.assign(targetSim.tether, {
  nodes: preset.sim.tether.nodes.map((n) => ({ ...n })),
  droguePos: { ...preset.sim.tether.droguePos },
  trail: preset.sim.tether.trail.map((t) => ({ ...t })),
  tensionN: preset.sim.tether.tensionN,
  tensionRatio: preset.sim.tether.tensionRatio,
  hitchPullDir: { ...preset.sim.tether.hitchPullDir },
 });
 Object.assign(targetCam, preset.cam);
}
function resizeCanvas() {
 const dpr = Math.min(window.devicePixelRatio || 1, 2);
 canvas.width = Math.round(CANVAS_WIDTH * dpr);
 canvas.height = Math.round(CANVAS_HEIGHT * dpr);
 ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function syncOverlays() {
 const isFlightUi = appState === 'flying' || appState === 'paused';
 menus.setVisibility({ showTitleBanner: appState === 'title', showHangar: appState === 'hangar', coverMode: activeShot === 'cover' });
 pauseOverlay?.classList.toggle('hidden', appState !== 'paused');
 helpOverlay?.classList.toggle('hidden', !helpOpen);
 topControlsBar?.classList.toggle('hidden', !isFlightUi || Boolean(activeShot));
 if (appState !== 'results') results.hide();
}
function startSortie() {
 audio.unlock();
 helpOpen = false;
 shotFrozen = false;
 rigSpec = buildRigSpec(selection);
 sim = createSimulation(rigSpec);
 cam = createCameraState();
 updateAutoFramingCamera(cam, sim, SIM_FIXED_DT, CANVAS_WIDTH, CANVAS_HEIGHT, true);
 appState = 'flying';
 syncOverlays();
}
function openHangar() {
 audio.unlock();
 helpOpen = false;
 shotFrozen = false;
 appState = 'hangar';
 rigSpec = buildRigSpec(selection);
 sim = createSimulation(rigSpec);
 configureDemoPreviewPose(sim, cam);
 menus.renderHangar(rigSpec);
 syncOverlays();
}
function togglePause() {
 if (appState === 'flying') { appState = 'paused'; input.clear(); syncOverlays(); }
 else if (appState === 'paused') { appState = 'flying'; syncOverlays(); }
}
function toggleHelp(forceState = null) {
 helpOpen = forceState !== null ? Boolean(forceState) : !helpOpen;
 syncOverlays();
}
function cycleCamera() {
 cam.modeIndex = (cam.modeIndex + 1) % CAMERA_MODES.length;
 if (btnQuickCam) btnQuickCam.textContent = `CAM: ${CAMERA_MODES[cam.modeIndex]}`;
}
function toggleMute() {
 const muted = audio.setMuted(!audio.isMuted());
 if (btnQuickMute) btnQuickMute.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
}
function renderFrame() {
 ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
 renderWorldScene(ctx, cam, sim);
 if (appState === 'flying' || appState === 'paused' || appState === 'title' || appState === 'results') {
  renderHudTelemetry(ctx, cam, sim, {
   suppressBanner: activeShot === 'cover' || appState === 'results',
   hideHints: Boolean(activeShot) || appState === 'title' || appState === 'results',
  });
  renderMinimap(ctx, CANVAS_WIDTH, sim);
  renderCockpitDashboard(ctx, CANVAS_WIDTH, CANVAS_HEIGHT, sim);
 }
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);
if (activeShot) {
 shotFrozen = true;
 const built = buildDeterministicShot(activeShot, CANVAS_WIDTH, CANVAS_HEIGHT);
 sim = built.sim;
 cam = built.cam;
 rigSpec = sim.rigSpec;
 selection = { ...rigSpec.selection };
 if (activeShot === 'cover') {
  appState = 'title';
  syncOverlays();
  menus.setVisibility({ showTitleBanner: true, showHangar: false, coverMode: true });
 } else if (activeShot === 'course') {
  appState = 'flying';
  syncOverlays();
 } else if (activeShot === 'menu') {
  appState = 'hangar';
  menus.renderHangar(rigSpec);
  syncOverlays();
 } else {
  appState = 'results';
  syncOverlays();
  results.show(sim);
 }
 renderFrame();
} else {
 menus.renderHangar(rigSpec);
 configureDemoPreviewPose(sim, cam);
 appState = 'title';
 syncOverlays();
 renderFrame();
}
let lastTs = performance.now();
let accum = 0;
function tick(now) {
 const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
 lastTs = now;
 if (!shotFrozen) {
  if (appState === 'flying' && !helpOpen) {
   accum += rawDt;
   while (accum >= SIM_FIXED_DT) {
    stepSimulation(sim, input.sampleControls(SIM_FIXED_DT), SIM_FIXED_DT);
    accum -= SIM_FIXED_DT;
    if (sim.status !== 'flying') { appState = 'results'; syncOverlays(); results.show(sim); break; }
   }
   updateAutoFramingCamera(cam, sim, rawDt, CANVAS_WIDTH, CANVAS_HEIGHT, false);
   audio.update(sim, true, rawDt);
  } else {
   if (appState === 'title' || appState === 'hangar') {
    sim.timeSec += rawDt * 0.55;
    sim.plane.propAngle = (sim.plane.propAngle + rawDt * 38) % (Math.PI * 2);
    sim.tether.drogueSpinRad += rawDt * 12;
   }
   audio.update(sim, false, rawDt);
  }
  renderFrame();
 }
 requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
