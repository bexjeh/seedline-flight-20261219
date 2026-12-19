// SEEDLINE main: valley renderer, game loop, input, overlays and shot staging.
import { createFlightModel, stepFlightModel, queueBufferedInput, headingLabel } from './flight-model.js';
import { VALLEY, AIRFIELDS, LANDMARKS, createBurnPlots, createTreeField, seededRng, nearestAirfield } from './terrain-valley.js';
import { drawSeedBomberAircraft } from './aircraft-render.js';
import { drawCockpitPanelSevenGauges } from './cockpit-panel.js';
import { drawHudInstruments, drawTargetRing, drawLandmarkLabel } from './hud-instruments.js';
import { SORTIES_12, sortieProgress, valleyCoverage } from './missions-sorties.js';
import { createSmokeFront, createWind, stepSmokeFront } from './smoke-fronts-weather.js';
import { createSpraySystem, applySpray, tryScoopRefill, coverageColor } from './spray-coverage.js';
import { AIRFRAMES_4, REFITS_18 } from './hangar-refits.js';
import { DAMAGE_PARTS_6, FEATS_24, createDamageState, damagePart, repairCost } from './damage-repairs.js';
import { gradeLanding, papiState } from './landing-grader.js';
import { createFlightRecorder } from './flight-recorder.js';
import { createAudioEngine } from './audio-engine.js';
import { loadSeason, saveSeason, awardFeat } from './save-season.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;
const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // cover | cockpit | spray | landing (deterministic staging)

const PALETTES = {
  golden: { sky: ['#31598c', '#e88f4e', '#ffd9a0'], ground: ['#7d9b4e', '#4c6b35'], ridge: '#5a4a63', sun: '#ffdf8a', horizon: 332 },
  day: { sky: ['#3d8fd1', '#8ec9ee', '#dff3ff'], ground: ['#86b45c', '#55793c'], ridge: '#5f7f96', sun: '#fff6c9', horizon: 318 },
  dusk: { sky: ['#2c2a5e', '#b44a6e', '#ff9e5e'], ground: ['#5f7a44', '#3c5230'], ridge: '#3d3358', sun: '#ffb37a', horizon: 336 },
  night: { sky: ['#060d24', '#12264d', '#27406e'], ground: ['#24382c', '#16241c'], ridge: '#101c30', sun: '#e8f2ff', horizon: 326 },
};

const season = loadSeason();
const recorder = createFlightRecorder();
const audio = createAudioEngine();
const state = {
  flight: createFlightModel(), plots: createBurnPlots(), trees: createTreeField(),
  wind: createWind(), front: createSmokeFront(), spray: createSpraySystem(),
  damage: createDamageState(), palette: 'golden', view: 'chase', mode: 'title',
  overlay: null, sortie: SORTIES_12[2], sel: 0, toast: '', toastT: 0, time: 0,
  grade: null, crash: '', prompt: false, camRoll: 0, camPitch: 0, clickRegions: [],
  airframe: AIRFRAMES_4.find(a => a.id === season.airframe) || AIRFRAMES_4[1],
};
recorder.seedDemo();
window.__seedline = state; // playtest hook

function toast(text) { state.toast = text; state.toastT = 4; recorder.log(text); }
function resetFlight(alt = 850) {
  const keep = state.flight;
  Object.assign(keep, createFlightModel(), { alt });
  state.mode = 'fly'; state.grade = null; state.crash = '';
}

// ---------- deterministic screenshot staging ----------
function stageShot(name) {
  const f = state.flight;
  state.mode = 'fly';
  const coverages = [82, 64, 47, 31, 18, 55, 74, 88, 59, 26, 12, 40, 66, 91, 52, 35, 21, 48, 79, 57, 44, 16, 63, 38];
  state.plots.forEach((p, i) => { p.coverage = coverages[i]; });
  if (name === 'cover') {
    state.palette = 'golden'; state.view = 'chase';
    Object.assign(f, { x: 2620, y: 3720, alt: 980, heading: 24, speed: 118, throttle: 0.74, fuel: 78, tank: 64, roll: -0.14, pitch: 0.04, gear: false });
    state.front.x = 1500; state.front.y = 1350;
  } else if (name === 'cockpit') {
    state.palette = 'day'; state.view = 'cockpit'; state.overlay = 'board';
    Object.assign(f, { x: 2720, y: 3450, alt: 740, heading: 16, speed: 124, throttle: 0.7, fuel: 82, tank: 71, roll: 0.08, pitch: 0.02, vspeed: 240 });
  } else if (name === 'spray') {
    state.palette = 'dusk'; state.view = 'chase'; state.overlay = 'hangarStrip'; state.spray.spraying = true;
    Object.assign(f, { x: 2830, y: 3220, alt: 330, heading: 8, speed: 96, throttle: 0.58, fuel: 63, tank: 48, roll: 0.16, pitch: -0.03 });
    state.wind.label = 'SW 18 KT';
    state.spray.lastPlot = state.plots[13]; // Soot Meadow, 91% and climbing
    state.plots[13].coverage = 59;
  } else if (name === 'landing') {
    state.palette = 'night'; state.view = 'chase'; state.overlay = 'grade';
    Object.assign(f, { x: 2834, y: 1916, alt: 215, heading: 18, speed: 88, throttle: 0.34, fuel: 41, tank: 22, roll: -0.05, pitch: -0.08, gear: true, flaps: 2, vspeed: -210 });
    state.grade = gradeLanding({ sinkFpm: -210, centrelineM: 14, speedKt: 88, gearDown: true, fieldClosed: false });
    AIRFIELDS[1].closed = true; state.front.closedField = 'PINE FLAT';
    state.wind.label = 'S 22 KT GUST';
  }
}
if (shot) stageShot(shot);

// ---------- projection ----------
function project(wx, wy, wz = 0) {
  const f = state.flight, rad = f.heading * Math.PI / 180;
  const dx = wx - f.x, dy = wy - f.y;
  const fwd = dx * Math.sin(rad) - dy * Math.cos(rad);
  const side = dx * Math.cos(rad) + dy * Math.sin(rad);
  if (fwd < 24) return null;
  const horizon = PALETTES[state.palette].horizon - state.camPitch * 90;
  return {
    x: W / 2 + side / fwd * 470 - state.camRoll * 60,
    y: horizon + (f.alt - wz) / fwd * 190,
    fwd, scale: 640 / fwd, side,
  };
}
function poly(points, fill, stroke) {
  if (points.some(p => !p)) return false;
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  return true;
}

// ---------- world rendering ----------
function drawSky(pal) {
  const g = ctx.createLinearGradient(0, 0, 0, pal.horizon + 60);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.62, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, pal.horizon + 2);
  const night = state.palette === 'night';
  if (night) {
    const rng = seededRng(42);
    ctx.fillStyle = '#dfeaff';
    for (let i = 0; i < 130; i++) ctx.fillRect(rng() * W, rng() * 270, 2, 2);
  }
  // sun / moon, drifting with heading
  const sx = 980 - (state.flight.heading - 12) * 4, sy = state.palette === 'day' ? 92 : 208;
  ctx.fillStyle = pal.sun; ctx.beginPath(); ctx.arc(sx, sy, night ? 30 : 44, 0, 7); ctx.fill();
  ctx.fillStyle = night ? 'rgba(200,220,255,0.25)' : 'rgba(255,205,120,0.35)';
  ctx.beginPath(); ctx.arc(sx, sy, night ? 52 : 78, 0, 7); ctx.fill();
  // clouds (seeded, parallax by heading)
  const rng = seededRng(99);
  for (let i = 0; i < 16; i++) {
    const cx = ((rng() * 1600 - state.flight.heading * (3 + i % 4)) % 1500 + 1500) % 1500 - 110;
    const cy = 46 + rng() * 190, s = 0.7 + rng() * 1.3;
    ctx.fillStyle = night ? 'rgba(40,58,92,0.8)' : state.palette === 'day' ? 'rgba(255,255,255,0.88)' : 'rgba(255,214,190,0.75)';
    for (const [ox, oy, r] of [[0, 0, 42], [44, 8, 32], [-46, 10, 30], [8, -16, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox * s, cy + oy * s, r * s, r * 0.42 * s, 0, 0, 7); ctx.fill();
    }
  }
  // Cinder Ridge silhouette
  ctx.fillStyle = pal.ridge; ctx.beginPath(); ctx.moveTo(0, pal.horizon);
  const rr = seededRng(7);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, pal.horizon - 42 - rr() * 104 - Math.sin(x / 190) * 26);
  ctx.lineTo(W, pal.horizon); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.moveTo(430, pal.horizon - 128); ctx.lineTo(478, pal.horizon - 92); ctx.lineTo(386, pal.horizon - 94); ctx.closePath(); ctx.fill();
}
function drawGround(pal) {
  const g = ctx.createLinearGradient(0, pal.horizon, 0, H);
  g.addColorStop(0, pal.ground[0]); g.addColorStop(1, pal.ground[1]);
  ctx.fillStyle = g; ctx.fillRect(0, pal.horizon, W, H - pal.horizon);
  // valley field patches for texture
  const rng = seededRng(31);
  for (let i = 0; i < 26; i++) {
    const cx = 500 + rng() * 5000, cy = 900 + rng() * 4800, s = 260 + rng() * 420;
    poly([project(cx - s, cy - s), project(cx + s, cy - s), project(cx + s, cy + s), project(cx - s, cy + s)],
      i % 3 ? 'rgba(255,240,190,0.10)' : 'rgba(30,70,35,0.16)');
  }
  // Mirror Lake
  const lakePts = [];
  for (let i = 0; i < 22; i++) {
    const a = i / 22 * Math.PI * 2;
    lakePts.push(project(VALLEY.lake.x + Math.cos(a) * VALLEY.lake.r, VALLEY.lake.y + Math.sin(a) * VALLEY.lake.r * 0.72));
  }
  const lakeVisible = lakePts.filter(Boolean);
  if (lakeVisible.length >= 5) {
    // Partially behind the camera: draw the visible arc so the lake still reads.
    poly(lakeVisible, state.palette === 'night' ? '#16324e' : '#2e86c9', '#bfe6ff');
    const c = project(VALLEY.lake.x + 420, VALLEY.lake.y);
    if (c && c.fwd < 3400 && c.x > 60 && c.x < 1220) {
      drawLandmarkLabel(ctx, Math.max(130, c.x), Math.min(650, c.y), 'MIRROR LAKE · SCOOP');
    }
  }
  // 24 burn plots, far to near
  const sorted = state.plots.map(p => ({ p, c: project(p.x, p.y) })).filter(o => o.c)
    .sort((a, b) => b.c.fwd - a.c.fwd);
  for (const { p, c } of sorted) {
    const hw = p.w / 2, hh = p.h / 2;
    const ok = poly([project(p.x - hw, p.y - hh), project(p.x + hw, p.y - hh),
      project(p.x + hw, p.y + hh), project(p.x - hw, p.y + hh)],
      coverageColor(p.coverage), 'rgba(20,30,18,0.65)');
    if (ok && c.fwd < 2100 && c.y > pal.horizon && c.y < 700 && c.x > 90 && c.x < 1190) {
      ctx.fillStyle = '#fff'; ctx.font = `bold ${Math.max(13, Math.min(24, c.scale * 26))}px system-ui`;
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round(p.coverage)}%`, c.x, c.y);
      if (c.fwd < 1150) { ctx.font = 'bold 13px system-ui'; ctx.fillText(p.name.toUpperCase(), c.x, c.y + 20); }
    }
  }
  // airfield runways
  for (const field of AIRFIELDS) drawRunway(field);
  // trees
  const trees = state.trees.map(t => ({ t, c: project(t.x, t.y) })).filter(o => o.c && o.c.fwd < 2600)
    .sort((a, b) => b.c.fwd - a.c.fwd);
  for (const { t, c } of trees) {
    const s = Math.min(46, c.scale * 15 * t.s);
    if (s < 3 || c.y < pal.horizon) continue;
    ctx.fillStyle = state.palette === 'night' ? '#12291a' : t.pine ? '#245c33' : '#4d8a3d';
    ctx.beginPath(); ctx.moveTo(c.x, c.y - s); ctx.lineTo(c.x - s * 0.42, c.y); ctx.lineTo(c.x + s * 0.42, c.y); ctx.closePath(); ctx.fill();
  }
  // lookout tower
  const tower = project(4650, 1850);
  if (tower && tower.fwd < 3200) {
    const h = Math.min(120, tower.scale * 70);
    ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(tower.x - 14, tower.y); ctx.lineTo(tower.x, tower.y - h);
    ctx.lineTo(tower.x + 14, tower.y); ctx.stroke();
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(tower.x - 20, tower.y - h - 18, 40, 20);
    drawLandmarkLabel(ctx, tower.x, tower.y - h - 38, 'LOOKOUT TOWER');
  }
  // smoke front wall
  const smoke = project(state.front.x, state.front.y, 500);
  if (smoke && smoke.fwd < 5200) {
    const rng = seededRng(5);
    for (let i = 0; i < 22; i++) {
      const ox = (rng() - 0.5) * smoke.scale * 900, oy = (rng() - 0.5) * 130;
      ctx.fillStyle = `rgba(70,66,72,${0.20 + rng() * 0.22})`;
      ctx.beginPath(); ctx.ellipse(smoke.x + ox, Math.min(430, smoke.y + oy), 90 + rng() * 150, 42 + rng() * 55, 0, 0, 7); ctx.fill();
    }
    if (smoke.x > -160 && smoke.x < 1440) {
      drawLandmarkLabel(ctx, Math.max(150, Math.min(1130, smoke.x)), 150,
        state.front.closedField ? `SMOKE FRONT · ${state.front.closedField} CLOSED` : 'SMOKE FRONT');
    }
  }
  // landmark labels
  for (const lm of LANDMARKS) {
    const c = project(lm.x, lm.y);
    if (c && c.fwd > 500 && c.fwd < 3000 && c.y > pal.horizon + 16 && c.y < 660
      && c.x > 200 && c.x < 1080
      && lm.name !== 'MIRROR LAKE' && lm.name !== 'LOOKOUT TOWER' && lm.name !== 'CINDER RIDGE') {
      drawLandmarkLabel(ctx, c.x, c.y - 26, lm.name);
    }
  }
}
function drawRunway(field) {
  const rad = field.heading * Math.PI / 180;
  const fx = Math.sin(rad), fy = -Math.cos(rad), rx = Math.cos(rad), ry = Math.sin(rad);
  const L = 560, Wd = 60;
  const corner = (a, b) => project(field.x + fx * a + rx * b, field.y + fy * a + ry * b);
  const night = state.palette === 'night';
  poly([corner(-L, -Wd), corner(L, -Wd), corner(L, Wd), corner(-L, Wd)],
    field.closed ? '#5a4a4a' : night ? '#2b3540' : '#4c565e', '#e8f2f8');
  // centreline dashes + threshold bars
  ctx.fillStyle = '#fff';
  for (let a = -L + 60; a < L; a += 110) {
    const p1 = corner(a, -5), p2 = corner(a + 55, 5);
    if (p1 && p2) poly([corner(a, -5), corner(a, 5), p2, corner(a + 55, -5)], '#ffffff');
  }
  for (let b = -36; b <= 36; b += 18) poly([corner(-L + 8, b - 5), corner(-L + 8, b + 5), corner(-L + 64, b + 5), corner(-L + 64, b - 5)], '#ffffff');
  // edge lights (always at night, faint by day) + PAPI
  for (let a = -L; a <= L; a += 96) for (const b of [-Wd - 8, Wd + 8]) {
    const p = corner(a, b);
    if (p && p.fwd < 3000) {
      ctx.fillStyle = night ? '#ffd98a' : 'rgba(255,240,190,0.8)';
      ctx.beginPath(); ctx.arc(p.x, p.y, night ? 5 : 3, 0, 7); ctx.fill();
    }
  }
  const papiBase = corner(-L + 130, -Wd - 42);
  const near = nearestAirfield(state.flight.x, state.flight.y);
  if (papiBase && papiBase.fwd < 2600) {
    const lights = papiState(state.flight.alt, Math.max(120, near.dist));
    lights.forEach((c, i) => {
      ctx.fillStyle = c === 'W' ? '#ffffff' : '#ff3b30';
      ctx.beginPath(); ctx.arc(papiBase.x + i * 17, papiBase.y, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = '#101418'; ctx.lineWidth = 2; ctx.stroke();
    });
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('PAPI', papiBase.x, papiBase.y - 14);
  }
  if (field.closed) {
    const c = project(field.x, field.y);
    if (c) { ctx.fillStyle = '#ff5a4e'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center'; ctx.fillText('✕ CLOSED', c.x, c.y - 18); }
  }
}
function drawTarget() {
  // ring over the least-green plot ahead, or the approach gate on landing
  const f = state.flight;
  let tx, ty, tz, label;
  if (state.overlay === 'grade' || (f.gear && f.alt < 420)) {
    const field = AIRFIELDS[0];
    tx = field.x; ty = field.y; tz = 150;
    label = 'EMBER FIELD FINAL 18';
  } else {
    // Ring the neediest plot that is actually ahead and near the nose.
    const ahead = state.plots
      .map(p => ({ p, c: project(p.x, p.y) }))
      .filter(o => o.c && o.c.fwd > 520 && o.c.fwd < 2100 && Math.abs(o.c.side) < o.c.fwd * 0.55)
      .sort((a, b) => (a.p.coverage + Math.abs(a.c.side) / 22 + (Math.abs(a.c.side) < 190 ? 26 : 0))
        - (b.p.coverage + Math.abs(b.c.side) / 22 + (Math.abs(b.c.side) < 190 ? 26 : 0)))[0]?.p
      || state.plots[7];
    tx = ahead.x; ty = ahead.y; tz = Math.max(180, f.alt - 140);
    label = `${ahead.name.toUpperCase()} ${Math.round(ahead.coverage)}%`;
  }
  const c = project(tx, ty, tz);
  if (c) drawTargetRing(ctx, Math.max(120, Math.min(1160, c.x)), Math.max(140, Math.min(560, c.y)),
    Math.max(34, Math.min(86, c.scale * 62)), label);
}

// ---------- overlays ----------
function panel(x, y, w, h, title) {
  ctx.fillStyle = 'rgba(9,16,22,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(title, x + 18, y + 34);
}
function drawBoard(x = 884, y = 92, w = 380, h = 512) {
  panel(x, y, w, h, 'MISSION BOARD — 12 SORTIES');
  ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 14px system-ui';
  ctx.fillText(`VALLEY ${valleyCoverage(state.plots)}% GREEN · CREDITS ${season.credits} · DONE ${season.sortiesDone}/12`, x + 18, y + 58);
  SORTIES_12.forEach((s, i) => {
    const ry = y + 72 + i * 36;
    if (state.sel === i && state.overlay === 'board') { ctx.fillStyle = 'rgba(255,214,10,0.20)'; ctx.beginPath(); ctx.roundRect(x + 10, ry - 4, w - 20, 34, 7); ctx.fill(); }
    ctx.fillStyle = s.id === state.sortie.id ? '#57d977' : '#fff';
    ctx.font = 'bold 16px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`${s.id}. ${s.name}`, x + 18, ry + 15);
    ctx.fillStyle = '#c8d4dc'; ctx.font = '13px system-ui';
    ctx.fillText(`${s.goal} · ${s.risk}`, x + 18, ry + 30);
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'right';
    ctx.fillText(`${s.pay}c ${sortieProgress(s, state.plots)}%`, x + w - 16, ry + 15);
    ctx.textAlign = 'left';
  });
}
function drawHangarStrip() {
  const x = 118, y = 528, w = 1044, h = 178;
  panel(x, y, w, h, 'HANGAR — 18 REFITS · 4 AIRFRAMES: MOTH · HERON · ALBATROSS · KESTREL');
  REFITS_18.forEach((r, i) => {
    const cx = x + 16 + (i % 9) * 114, cy = y + 52 + Math.floor(i / 9) * 58;
    const owned = season.owned.includes(r.name);
    ctx.fillStyle = owned ? 'rgba(46,125,70,0.85)' : 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.roundRect(cx, cy, 106, 50, 8); ctx.fill();
    ctx.strokeStyle = owned ? '#57d977' : 'rgba(255,255,255,0.3)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`${owned ? '✓ ' : ''}${r.name}`, cx + 7, cy + 19, 94);
    ctx.fillStyle = '#ffd98a'; ctx.font = '11px system-ui';
    ctx.fillText(`${r.cost}c`, cx + 7, cy + 36);
    ctx.fillStyle = '#dfeaf2';
    ctx.fillText(r.effect, cx + 42, cy + 36, 60);
    state.clickRegions.push({ x: cx, y: cy, w: 106, h: 50, action: () => buyRefit(r) });
  });
}
function drawHangarFull() {
  drawHangarStrip();
  panel(118, 92, 520, 410, `AIRFRAME — ${state.airframe.name} · ${season.credits} CREDITS`);
  AIRFRAMES_4.forEach((a, i) => {
    const ry = 150 + i * 52;
    ctx.fillStyle = a.id === state.airframe.id ? '#57d977' : '#fff';
    ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}. ${a.name} — ${a.role}`, 140, ry);
    ctx.fillStyle = '#c8d4dc'; ctx.font = '14px system-ui';
    ctx.fillText(`tank ${a.tank} · power ${a.power} · agility ${a.agility} · ${a.price ? a.price + 'c' : 'owned'}`, 140, ry + 22);
    state.clickRegions.push({ x: 132, y: ry - 24, w: 490, h: 48, action: () => selectAirframe(a) });
  });
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('DAMAGE — CLICK TO REPAIR ON TURNAROUND', 140, 382);
  DAMAGE_PARTS_6.forEach((part, i) => {
    const cx = 140 + (i % 3) * 164, cy = 396 + Math.floor(i / 3) * 46;
    const hp = state.damage[part];
    ctx.fillStyle = hp > 70 ? 'rgba(46,125,70,0.8)' : hp > 40 ? 'rgba(200,140,30,0.85)' : 'rgba(190,50,40,0.9)';
    ctx.beginPath(); ctx.roundRect(cx, cy, 154, 38, 8); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui';
    ctx.fillText(`${part} ${hp}% · ${repairCost(state.damage, part, season.owned.includes('Crew Chief'))}c`, cx + 9, cy + 24);
    state.clickRegions.push({ x: cx, y: cy, w: 154, h: 38, action: () => repairPart(part) });
  });
}
function drawGradePanel() {
  const x = 800, y = 92, w = 464, h = 614;
  panel(x, y, w, h, 'LANDING GRADE + FLIGHT RECORDER');
  const g = state.grade || gradeLanding({ sinkFpm: state.flight.vspeed, centrelineM: 14, speedKt: state.flight.speed, gearDown: state.flight.gear, fieldClosed: false });
  ctx.fillStyle = '#57d977'; ctx.font = 'bold 54px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(g.grade, x + 20, y + 102);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px system-ui';
  ctx.fillText(`SCORE ${g.score}/100 · SINK ${g.sinkFpm} FPM`, x + 20, y + 138);
  ctx.fillText(`CENTRELINE ${g.centrelineM} M · TOUCHDOWN ${g.speedKt} KT`, x + 20, y + 166);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px system-ui';
  ctx.fillText(`24 FEATS — ${season.feats.length}/24 EARNED · 24 BURN PLOTS`, x + 20, y + 202);
  FEATS_24.forEach((feat, i) => {
    const cx = x + 20 + (i % 3) * 150, cy = y + 226 + Math.floor(i / 3) * 24;
    ctx.fillStyle = season.feats.includes(feat) ? '#57d977' : '#8fa3b0';
    ctx.font = '12.5px system-ui';
    ctx.fillText(`${season.feats.includes(feat) ? '✓' : '·'} ${feat}`, cx, cy);
  });
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 17px system-ui';
  ctx.fillText('FLIGHT RECORDER — LAST CALLS', x + 20, y + 442);
  recorder.recent(7).forEach((e, i) => {
    ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 13px ui-monospace,monospace';
    ctx.fillText(e.t, x + 20, y + 468 + i * 21);
    ctx.fillStyle = '#fff'; ctx.font = '13px system-ui';
    ctx.fillText(e.text, x + 86, y + 468 + i * 21);
  });
}
function drawMap() {
  const x = 300, y = 92, w = 680, h = 540;
  panel(x, y, w, h, `VALLEY MAP — 24 BURN PLOTS · ${valleyCoverage(state.plots)}% GREEN`);
  const mx = wx => x + 40 + wx / 6000 * (w - 80), my = wy => y + 66 + wy / 6000 * (h - 110);
  ctx.fillStyle = '#2e86c9'; ctx.beginPath();
  ctx.ellipse(mx(VALLEY.lake.x), my(VALLEY.lake.y), 62, 44, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('MIRROR LAKE', mx(VALLEY.lake.x), my(VALLEY.lake.y) + 4);
  state.plots.forEach(p => {
    ctx.fillStyle = coverageColor(p.coverage);
    ctx.beginPath(); ctx.roundRect(mx(p.x) - 26, my(p.y) - 20, 52, 40, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui';
    ctx.fillText(`${p.id}·${Math.round(p.coverage)}%`, mx(p.x), my(p.y) + 5);
  });
  AIRFIELDS.forEach(a => {
    ctx.fillStyle = a.closed ? '#ff5a4e' : '#ffd60a';
    ctx.beginPath(); ctx.arc(mx(a.x), my(a.y), 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui';
    ctx.fillText(a.closed ? `${a.name} ✕` : a.name, mx(a.x), my(a.y) - 14);
  });
  const f = state.flight;
  ctx.save(); ctx.translate(mx(f.x), my(f.y)); ctx.rotate(f.heading * Math.PI / 180);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawLogbook() { drawGradePanel(); drawBoard(16, 92, 412, 512); }
function drawHelp() {
  panel(330, 110, 620, 500, 'SEEDLINE — HOW TO FLY');
  const lines = [
    'W / S or Shift / Ctrl — throttle      Arrows / mouse — pitch & roll',
    'SPACE — spray seed (low!)            C — cockpit / chase view',
    'G — gear    F — flaps    P — pause    R — restart    M — mute',
    '1 — mission board (12 sorties)       2 — hangar (4 airframes, 18 refits)',
    '3 — valley map (24 burn plots)       4 — logbook (24 feats + recorder)',
    '', 'Scoop: skim Mirror Lake low and fast to refill the seed tank.',
    'Spray low over brown plots; wind drifts the plume — aim upwind.',
    'Smoke fronts close airfields: press 1 to push, 2 to divert.',
    'Land gently on a runway: sink, centreline and speed set your grade.',
    'Damage is per-part (engine/flap/gear/tank/wing/radio) — repair in hangar.',
  ];
  ctx.fillStyle = '#fff'; ctx.font = '17px system-ui'; ctx.textAlign = 'left';
  lines.forEach((l, i) => ctx.fillText(l, 362, 176 + i * 34));
}
function drawTitle() {
  ctx.fillStyle = 'rgba(8,14,20,0.45)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 92px system-ui';
  ctx.fillText('SEEDLINE', W / 2, 210);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 27px system-ui';
  ctx.fillText('Seed-bomber reforestation under smoke fronts', W / 2, 258);
  ctx.font = '21px system-ui';
  ctx.fillText('12 sorties · 24 burn plots · 4 airframes · 18 refits · 24 feats', W / 2, 302);
  ctx.fillText('Scoop the lake. Spray the scar green. Land before the smoke.', W / 2, 340);
  ctx.fillStyle = '#57d977'; ctx.font = 'bold 30px system-ui';
  ctx.fillText('PRESS ENTER TO FLY', W / 2, 430);
  ctx.fillStyle = '#dfeaf2'; ctx.font = '17px system-ui';
  ctx.fillText('W/S throttle · arrows/mouse steer · SPACE spray · C cockpit · H help', W / 2, 478);
}

// ---------- actions ----------
function buyRefit(r) {
  if (season.owned.includes(r.name)) return toast(`${r.name} already fitted`);
  if (season.credits < r.cost) return toast(`Need ${r.cost}c for ${r.name} — fly a sortie`);
  season.credits -= r.cost; season.owned.push(r.name); saveSeason(season);
  toast(`REFIT FITTED — ${r.name} (${season.owned.length}/18)`); audio.good();
}
function selectAirframe(a) {
  if (a.price && season.credits < a.price && a.id !== state.airframe.id) return toast(`${a.name} needs ${a.price}c`);
  if (a.price && a.id !== state.airframe.id) season.credits -= a.price;
  state.airframe = a; season.airframe = a.id; saveSeason(season);
  toast(`AIRFRAME — ${a.name} · ${a.role}`); audio.good();
}
function repairPart(part) {
  const cost = repairCost(state.damage, part, season.owned.includes('Crew Chief'));
  if (season.credits < cost) return toast(`Repair ${part} needs ${cost}c`);
  season.credits -= cost; state.damage[part] = 100; saveSeason(season);
  toast(`${part} REPAIRED TO 100% — turnaround ${cost}c`); audio.good();
}
function landOrCrash() {
  const f = state.flight, near = nearestAirfield(f.x, f.y);
  const onField = near.dist < 560;
  if (f.vspeed < -980 || f.speed > 158 || (!onField && f.vspeed < -520)) {
    state.mode = 'crash';
    state.crash = !onField ? `Came down in the scar at ${Math.round(f.speed)} kt, sink ${Math.round(f.vspeed)} fpm.`
      : `Hit ${near.name} at ${Math.round(f.speed)} kt, sink ${Math.round(f.vspeed)} fpm — gear folded.`;
    damagePart(state.damage, 'GEAR', 46, recorder, 'crash'); damagePart(state.damage, 'WING', 34, recorder, 'crash');
    recorder.log(`CRASH — ${state.crash}`); audio.warn(); return;
  }
  const centre = Math.max(0, near.dist - 300) / 6;
  state.grade = gradeLanding({ sinkFpm: f.vspeed, centrelineM: onField ? centre : 88, speedKt: f.speed, gearDown: f.gear, fieldClosed: near.closed });
  state.mode = 'landed'; state.overlay = 'grade';
  season.landings++; season.credits += 60 + state.grade.score;
  if (state.grade.score >= 80) awardFeat(season, 'Greased Landing', recorder);
  if (!f.gear) damagePart(state.damage, 'GEAR', 30, recorder, 'belly landing');
  if (f.vspeed < -520) damagePart(state.damage, 'GEAR', 18, recorder, 'hard landing');
  recorder.log(`TOUCHDOWN ${near.name} — ${state.grade.grade} ${state.grade.score}/100`);
  toast(`LANDED ${near.name} — ${state.grade.grade} · +${60 + state.grade.score}c · ENTER to fly again`);
  saveSeason(season); audio.good();
}

// ---------- input ----------
const keys = {};
let mouseSteer = null;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  audio.start();
  if (state.mode === 'title' && k === 'enter') { state.mode = 'fly'; toast('TAKEOFF EMBER FIELD — spray the scar green'); return; }
  if ((state.mode === 'crash' || state.mode === 'landed') && (k === 'enter' || k === 'r')) { resetFlight(); state.overlay = null; return; }
  if (state.prompt && (k === '1' || k === '2')) {
    state.prompt = false; state.front.choice = k === '1' ? 'push' : 'divert';
    if (k === '1') { damagePart(state.damage, 'ENGINE', 9, recorder, 'smoke ingestion'); toast('PUSHING THROUGH SMOKE — engine coughing'); awardFeat(season, 'Smoke Push', recorder); }
    else { toast('DIVERTING — smoke owns that field today'); awardFeat(season, 'Smart Divert', recorder); }
    return;
  }
  if (k === 'p') state.mode = state.mode === 'pause' ? 'fly' : 'pause';
  if (k === 'r') { resetFlight(); state.overlay = null; }
  if (k === 'c') state.view = state.view === 'chase' ? 'cockpit' : 'chase';
  if (k === 'h') state.overlay = state.overlay === 'help' ? null : 'help';
  if (k === 'm') toast(audio.toggleMute() ? 'AUDIO MUTED' : 'AUDIO ON');
  if (k === 'g') { state.flight.gear = !state.flight.gear; toast(state.flight.gear ? 'GEAR DOWN — three greens' : 'GEAR UP'); queueBufferedInput(state.flight, 'gear'); }
  if (k === 'f') { state.flight.flaps = (state.flight.flaps + 1) % 3; toast(`FLAPS ${state.flight.flaps}`); }
  const overlays = { 1: 'board', 2: 'hangar', 3: 'map', 4: 'log' };
  if (overlays[k]) state.overlay = state.overlay === overlays[k] ? null : overlays[k];
  if (state.overlay === 'board') {
    if (k === 'arrowdown') state.sel = Math.min(11, state.sel + 1);
    if (k === 'arrowup') state.sel = Math.max(0, state.sel - 1);
    if (k === 'enter') { state.sortie = SORTIES_12[state.sel]; toast(`SORTIE ${state.sortie.id} — ${state.sortie.name}: ${state.sortie.goal}`); state.overlay = null; }
  }
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('mousemove', e => {
  const r = canvas.getBoundingClientRect();
  mouseSteer = { x: (e.clientX - r.left) / r.width * 2 - 1, y: (e.clientY - r.top) / r.height * 2 - 1 };
});
canvas.addEventListener('click', e => {
  audio.start();
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) / r.width * W, my = (e.clientY - r.top) / r.height * H;
  const hit = state.clickRegions.find(c => mx >= c.x && mx <= c.x + c.w && my >= c.y && my <= c.y + c.h);
  if (hit) hit.action();
});

// ---------- simulation ----------
let lastPlotToast = 0;
function simulate(dt) {
  const f = state.flight;
  state.time += dt; recorder.tick(dt);
  if (state.toastT > 0) state.toastT -= dt;
  const input = {
    throttleUp: keys.w || keys.shift, throttleDown: keys.s || keys.control,
  };
  if (!state.overlay) {
    f.rollTarget = (keys.arrowleft ? -0.72 : 0) + (keys.arrowright ? 0.72 : 0)
      + (mouseSteer && keys[' '] !== true ? mouseSteer.x * 0.35 : 0);
    f.pitchTarget = (keys.arrowup ? 0.34 : 0) + (keys.arrowdown ? -0.34 : 0)
      + (mouseSteer ? -mouseSteer.y * 0.10 : 0);
  }
  stepFlightModel(f, input, dt, state.wind, state.airframe);
  state.camRoll += (f.roll - state.camRoll) * Math.min(1, dt * 4); // smooth-follow camera
  state.camPitch += (f.pitch - state.camPitch) * Math.min(1, dt * 4);
  state.spray.spraying = !!keys[' '] && f.tank > 0;
  if (state.spray.spraying) {
    const hit = applySpray(state.spray, f, state.wind, state.plots, dt, season.owned.includes('Wide Boom'));
    audio.spray();
    if (hit && state.time - lastPlotToast > 2.5) {
      lastPlotToast = state.time;
      toast(`${hit.name.toUpperCase()} ${Math.round(hit.coverage)}% GREEN · VALLEY ${valleyCoverage(state.plots)}%`);
      if (hit.coverage >= 50) awardFeat(season, 'Plot at 50%', recorder);
      if (hit.coverage >= 90) awardFeat(season, 'Plot at 90%', recorder);
    }
  }
  if (tryScoopRefill(state.spray, f, VALLEY.lake, state.airframe)) {
    toast(`SCOOP MIRROR LAKE — tank ${Math.round(f.tank)}%`); awardFeat(season, 'Lake Scoop', recorder); audio.scoop();
  }
  const closedBefore = state.front.closedField;
  stepSmokeFront(state.front, dt, AIRFIELDS, recorder);
  if (state.front.closedField && state.front.closedField !== closedBefore && !state.front.choice) {
    state.prompt = true; audio.warn();
  }
  if (f.stalled) audio.warn();
  audio.setThrottle(f.throttle);
  if (f.alt <= 12 && state.mode === 'fly') { f.alt = 0; landOrCrash(); }
  // day cycle drifts slowly through palettes in free flight
  if (!shot && Math.floor(state.time / 150) !== Math.floor((state.time - dt) / 150)) {
    const order = ['golden', 'day', 'dusk', 'night'];
    state.palette = order[(order.indexOf(state.palette) + 1) % 4];
    toast(`LIGHT CHANGING — ${state.palette.toUpperCase()}`);
  }
}

// ---------- render ----------
function render() {
  const pal = PALETTES[state.palette], f = state.flight;
  state.clickRegions = [];
  drawSky(pal); drawGround(pal); drawTarget();
  const shake = f.shake ? Math.sin(state.time * 47) * f.shake : 0;
  if (state.view === 'cockpit') {
    drawCockpitPanelSevenGauges(ctx, f, state.damage, state.palette === 'night');
  } else {
    const scale = state.overlay === 'grade' ? 0.78 : state.spray.spraying ? 0.92 : 1.02;
    const ax = state.overlay === 'grade' ? 400 : 640;
    const ay = (state.overlay === 'hangarStrip' ? 366 : 478) + shake;
    // soft shadow on the scar below
    ctx.fillStyle = 'rgba(20,30,20,0.35)';
    ctx.beginPath(); ctx.ellipse(ax + 70, Math.min(690, ay + 190), 210 * scale, 30 * scale, 0, 0, 7); ctx.fill();
    drawSeedBomberAircraft(ctx, ax, ay, scale, f.roll,
      { spraying: state.spray.spraying, gear: f.gear, night: state.palette === 'night', name: state.airframe.name });
  }
  const near = nearestAirfield(f.x, f.y);
  drawHudInstruments(ctx, f, state.wind, {
    banner: state.front.closedField ? `SMOKE · ${state.front.closedField} CLOSED` : `SEEDLINE · SORTIE ${state.sortie.id} ${state.sortie.name.toUpperCase()}`,
    sub: `${near.name} ${Math.round(near.dist / 100) / 10} KM ${headingLabel(f.heading)} · VALLEY ${valleyCoverage(state.plots)}%`,
  });
  if (f.stalled) { ctx.fillStyle = '#ff3b30'; ctx.font = 'bold 34px system-ui'; ctx.textAlign = 'center'; ctx.fillText('STALL — NOSE DOWN, POWER UP', 640, 128); }
  if (f.overspeed) { ctx.fillStyle = '#ff9500'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'center'; ctx.fillText('OVERSPEED — THROTTLE BACK', 640, 128); }
  if (state.spray.spraying) {
    const plot = state.spray.lastPlot;
    ctx.fillStyle = 'rgba(9,30,16,0.82)'; ctx.beginPath(); ctx.roundRect(430, 92, 420, 44, 10); ctx.fill();
    ctx.fillStyle = '#8dff9a'; ctx.font = 'bold 21px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(plot ? `SPRAYING ${plot.name.toUpperCase()} — ${Math.round(plot.coverage)}% ↑` : 'SPRAYING — AIM UPWIND OF A PLOT', 640, 121);
  }
  if (state.overlay === 'board') drawBoard();
  if (state.overlay === 'hangarStrip') drawHangarStrip();
  if (state.overlay === 'hangar') drawHangarFull();
  if (state.overlay === 'grade') drawGradePanel();
  if (state.overlay === 'map') drawMap();
  if (state.overlay === 'log') drawLogbook();
  if (state.overlay === 'help') drawHelp();
  if (state.prompt) {
    panel(340, 250, 600, 170, 'SMOKE FRONT — DIVERT OR PUSH?');
    ctx.fillStyle = '#fff'; ctx.font = '19px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(`${state.front.closedField} is closed by smoke.`, 368, 310);
    ctx.fillText('1 — PUSH through (engine damage risk)', 368, 348);
    ctx.fillText('2 — DIVERT to an open field (safe)', 368, 382);
  }
  if (state.toast && state.toastT > 0 && !shot) {
    ctx.font = 'bold 19px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.toast).width + 44;
    ctx.fillStyle = 'rgba(9,16,22,0.85)'; ctx.beginPath(); ctx.roundRect(640 - w / 2, 656, w, 42, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillText(state.toast, 640, 684);
  }
  // controls footer (not on cover)
  if (shot !== 'cover' && state.mode !== 'title') {
    ctx.fillStyle = 'rgba(9,16,22,0.66)'; ctx.beginPath(); ctx.roundRect(14, 684, 560, 28, 8); ctx.fill();
    ctx.fillStyle = '#dfeaf2'; ctx.font = '14px system-ui'; ctx.textAlign = 'left';
    ctx.fillText('W/S throttle · arrows steer · SPACE spray · C cockpit · G gear · 1 board 2 hangar 3 map 4 log · H help', 26, 703);
  }
  if (state.mode === 'title') drawTitle();
  if (state.mode === 'pause') {
    ctx.fillStyle = 'rgba(8,14,20,0.55)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 54px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P TO RESUME', 640, 370);
  }
  if (state.mode === 'crash') {
    panel(300, 220, 680, 280, 'CRASH REPORT — FLIGHT RECORDER');
    ctx.fillStyle = '#fff'; ctx.font = '20px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(state.crash, 330, 300);
    recorder.recent(4).forEach((e, i) => ctx.fillText(`${e.t}  ${e.text}`, 330, 348 + i * 30));
    ctx.fillStyle = '#57d977'; ctx.font = 'bold 24px system-ui';
    ctx.fillText('ENTER — FLY AGAIN (damage stays until repaired)', 330, 478);
  }
}
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  if (!shot && state.mode === 'fly') simulate(dt);
  if (shot) { state.time = 12; state.toastT = 0; }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
