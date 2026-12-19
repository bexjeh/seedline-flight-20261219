// Aircraft render: a built-looking seed-bomber — booms, tank, prop blur, markings.
export function drawSeedBomberAircraft(ctx, x, y, scale, roll, opts = {}) {
  const { spraying = false, gear = false, night = false, name = 'HERON' } = opts;
  ctx.save(); ctx.translate(x, y); ctx.rotate(roll * 0.42); ctx.scale(scale, scale);
  // spray plume behind the booms
  if (spraying) {
    // Wide green plume fanning from both booms, drifting left on the wind.
    for (let i = 0; i < 64; i++) {
      const t = i / 64, side = i % 2 ? 1 : -1;
      const px = side * (40 + t * 250) - t * 90 + Math.sin(i * 12.9898) * 26;
      const py = 66 + t * 168;
      ctx.fillStyle = `rgba(${60 + i},${230 - i},90,${0.58 - t * 0.34})`;
      ctx.beginPath(); ctx.ellipse(px, py, 20 + t * 82, 11 + t * 36, side * 0.35, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(140,255,150,0.55)';
    for (let i = 0; i < 40; i++) {
      const t = (i % 20) / 20, side = i < 20 ? -1 : 1;
      ctx.beginPath(); ctx.arc(side * (60 + t * 230) - t * 80, 78 + t * 150 + Math.sin(i * 7.3) * 14, 4.5, 0, 7); ctx.fill();
    }
  }
  // main wing (high wing, tapered, green tips)
  const wing = ctx.createLinearGradient(-290, 0, 290, 0);
  wing.addColorStop(0, '#2e7d46'); wing.addColorStop(0.18, '#e8e3d3');
  wing.addColorStop(0.82, '#e8e3d3'); wing.addColorStop(1, '#2e7d46');
  ctx.fillStyle = wing;
  ctx.beginPath(); ctx.moveTo(-292, 26); ctx.lineTo(-58, -16); ctx.lineTo(58, -16);
  ctx.lineTo(292, 26); ctx.lineTo(272, 52); ctx.lineTo(-272, 52); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#274b34'; ctx.lineWidth = 3; ctx.stroke();
  // aileron lines + roundels
  ctx.strokeStyle = '#9aa48e'; ctx.lineWidth = 2;
  for (const sx of [-210, -130, 130, 210]) { ctx.beginPath(); ctx.moveTo(sx, 2); ctx.lineTo(sx, 46); ctx.stroke(); }
  for (const sx of [-238, 238]) {
    ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.arc(sx, 30, 17, 0, 7); ctx.fill();
    ctx.fillStyle = '#2e7d46'; ctx.beginPath(); ctx.arc(sx, 30, 9, 0, 7); ctx.fill();
  }
  // spray booms under the wing with nozzle ticks
  ctx.strokeStyle = '#3c4a3a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-252, 62); ctx.lineTo(252, 62); ctx.stroke();
  ctx.lineWidth = 3;
  for (let i = -8; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * 30, 62); ctx.lineTo(i * 30, 76); ctx.stroke(); }
  // fuselage
  const body = ctx.createLinearGradient(0, -120, 0, 130);
  body.addColorStop(0, '#f4efe0'); body.addColorStop(0.55, '#ddd5bd'); body.addColorStop(1, '#b9ac8a');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, 6, 52, 128, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#6b6248'; ctx.lineWidth = 3; ctx.stroke();
  // green cheatline + seed tank belly
  ctx.fillStyle = '#2e7d46'; ctx.fillRect(-50, 22, 100, 16);
  ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.ellipse(0, 74, 38, 46, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#8a6414'; ctx.stroke();
  ctx.fillStyle = '#274b34'; ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('SEED', 0, 80);
  // cockpit canopy with pilot silhouette
  const glass = ctx.createLinearGradient(0, -112, 0, -30);
  glass.addColorStop(0, night ? '#9fd8ff' : '#cfeeff'); glass.addColorStop(1, '#3d6e8f');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -66, 34, 48, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#274b34'; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#20303c'; ctx.beginPath(); ctx.arc(0, -62, 13, 0, 7); ctx.fill();
  ctx.fillRect(-14, -52, 28, 22);
  ctx.strokeStyle = '#e8e3d3'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -112); ctx.lineTo(0, -22); ctx.stroke();
  // nose + prop blur disc
  ctx.fillStyle = '#c33d2e'; ctx.beginPath(); ctx.ellipse(0, -122, 20, 18, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(30,36,40,0.20)'; ctx.beginPath(); ctx.ellipse(0, -128, 86, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(30,36,40,0.45)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -128, 86, 15, 0, 0, 7); ctx.stroke();
  // tailplane + fin with registration
  ctx.fillStyle = '#e8e3d3';
  ctx.beginPath(); ctx.moveTo(-104, 116); ctx.lineTo(104, 116); ctx.lineTo(88, 140); ctx.lineTo(-88, 140); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2e7d46';
  ctx.beginPath(); ctx.moveTo(-9, 84); ctx.lineTo(9, 84); ctx.lineTo(13, 142); ctx.lineTo(-13, 142); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.fillText('S-24', 0, 122);
  ctx.fillStyle = '#274b34'; ctx.font = 'bold 15px system-ui'; ctx.fillText(name, 0, 6);
  // landing gear + nav lights
  if (gear) {
    ctx.strokeStyle = '#333'; ctx.lineWidth = 6;
    for (const sx of [-42, 42]) { ctx.beginPath(); ctx.moveTo(sx, 96); ctx.lineTo(sx * 1.35, 138); ctx.stroke();
      ctx.fillStyle = '#1c1c1c'; ctx.beginPath(); ctx.ellipse(sx * 1.35, 146, 13, 17, 0, 0, 7); ctx.fill(); }
  }
  ctx.fillStyle = '#ff3b30'; ctx.beginPath(); ctx.arc(-290, 34, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#34c759'; ctx.beginPath(); ctx.arc(290, 34, 6, 0, 7); ctx.fill();
  if (night) { ctx.fillStyle = 'rgba(255,240,180,0.85)'; ctx.beginPath(); ctx.arc(0, -118, 7, 0, 7); ctx.fill(); }
  ctx.restore();
}
