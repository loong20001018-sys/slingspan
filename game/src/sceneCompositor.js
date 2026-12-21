// Master 3D Canvas scene compositor: golden-hour sky, terrain mesh, runway, sky-pylons, aircraft, cable/drogue.
import { renderAircraft } from './aircraftRenderer.js';
import { renderCableAndDrogue } from './cableRenderer.js';
import { projectPoint } from './cameraMath.js';
import { renderPylons } from './pylonRenderer.js';
import { renderRunway } from './runwayRenderer.js';
import { renderSkyAndClouds } from './skyRenderer.js';
import { renderTerrainMesh } from './terrainMesh.js';
export function renderWorldScene(ctx, cam, sim) {
 const { course, wind } = sim.rigSpec;
 renderSkyAndClouds(ctx, cam, course.palette, wind, sim.timeSec);
 renderTerrainMesh(ctx, cam, course, sim.timeSec);
 renderRunway(ctx, cam, sim.timeSec, sim.pylons.allCleared);
 renderPylons(ctx, cam, sim.pylons, sim.tether, sim.timeSec);
 const planePr = projectPoint(cam, sim.plane.pos);
 const droguePr = projectPoint(cam, sim.tether.droguePos);
 const drogueCloser = droguePr.visible && planePr.visible ? droguePr.cz < planePr.cz : true;
 if (drogueCloser) {
  renderAircraft(ctx, cam, sim);
  renderCableAndDrogue(ctx, cam, sim, sim.timeSec);
 } else {
  renderCableAndDrogue(ctx, cam, sim, sim.timeSec);
  renderAircraft(ctx, cam, sim);
 }
}
