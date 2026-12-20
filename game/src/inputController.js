// Unified keyboard + mouse steering + mouse wheel winch input controller.
import { clamp } from './vec3.js';
export function createInputController(canvas, cb) {
 const keys = new Set();
 const prevent = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);
 let wheelImpulse = 0, mouseSteer = false, mxNorm = 0, myNorm = 0, releaseQueued = false;
 function onKeyDown(e) {
  if (prevent.has(e.code)) e.preventDefault();
  cb.onUserGesture?.();
  if (!e.repeat) {
   if (e.code === 'Space') releaseQueued = true;
   else if (e.code === 'KeyC') cb.onCycleCamera?.();
   else if (e.code === 'KeyP' || e.code === 'Escape') cb.onTogglePause?.();
   else if (e.code === 'KeyH') cb.onToggleHelp?.();
   else if (e.code === 'KeyM') cb.onOpenHangar?.();
   else if (e.code === 'Backspace') cb.onRestart?.();
   else if (e.code === 'KeyV') cb.onToggleMute?.();
  }
  keys.add(e.code);
 }
 function onBlur() { keys.clear(); mouseSteer = false; mxNorm = myNorm = 0; }
 function updateMouse(e) {
  const r = canvas.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return;
  mxNorm = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
  myNorm = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
 }
 window.addEventListener('keydown', onKeyDown);
 window.addEventListener('keyup', (e) => keys.delete(e.code));
 window.addEventListener('blur', onBlur);
 canvas.addEventListener('mousedown', (e) => { cb.onUserGesture?.(); if (e.button === 0) { mouseSteer = true; updateMouse(e); } });
 window.addEventListener('mousemove', (e) => { if (mouseSteer) updateMouse(e); });
 window.addEventListener('mouseup', () => { mouseSteer = false; mxNorm = myNorm = 0; });
 canvas.addEventListener('wheel', (e) => {
  cb.onUserGesture?.();
  if (Math.abs(e.deltaY) > 0) {
   e.preventDefault();
   wheelImpulse = clamp(wheelImpulse + Math.sign(e.deltaY) * 0.55, -1.5, 1.5);
  }
 }, { passive: false });
 function sampleControls(dt) {
  let roll = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  let pitch = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0);
  if (mouseSteer) {
   roll = clamp(roll + (Math.abs(mxNorm) < 0.08 ? 0 : mxNorm) * 1.15, -1, 1);
   pitch = clamp(pitch + (Math.abs(myNorm) < 0.08 ? 0 : myNorm) * 1.05, -1, 1);
  }
  const throttleDelta = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1 : 0) - (keys.has('ControlLeft') || keys.has('ControlRight') ? 1 : 0);
  let reel = (keys.has('KeyE') || keys.has('KeyF') ? 1 : 0) - (keys.has('KeyQ') || keys.has('KeyR') ? 1 : 0);
  if (Math.abs(wheelImpulse) > 0.02) {
   reel = clamp(reel + Math.sign(wheelImpulse), -1, 1);
   wheelImpulse *= Math.exp(-dt * 9);
  } else wheelImpulse = 0;
  const releaseAnchor = releaseQueued;
  releaseQueued = false;
  return { roll, pitch, yaw: 0, throttleDelta, reel, releaseAnchor };
 }
 return { sampleControls, clear: onBlur };
}
