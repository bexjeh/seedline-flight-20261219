// HUD instruments: altitude, speed, heading, fuel, tank and wind — readable at 320px.
export function drawHudInstruments(ctx, flight, wind, extra = {}) {
  const items = [
    ['ALT', `${Math.round(flight.alt)} FT`], ['SPD', `${Math.round(flight.speed)} KT`],
    ['HDG', `${String(Math.round(flight.heading)).padStart(3, '0')}°`],
    ['FUEL', `${Math.round(flight.fuel)}%`], ['TANK', `${Math.round(flight.tank)}%`],
    ['WIND', wind.label],
  ];
  ctx.save();
  ctx.fillStyle = 'rgba(10,18,24,0.78)';
  ctx.beginPath(); ctx.roundRect(14, 12, 872, 64, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
  items.forEach(([label, value], i) => {
    const x = 32 + i * 143;
    ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(label, x, 36);
    ctx.fillStyle = '#ffffff'; ctx.font = `bold ${value.length > 7 ? 21 : 27}px system-ui`;
    ctx.fillText(value, x, 66);
    if (i) { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.moveTo(x - 14, 22); ctx.lineTo(x - 14, 66); ctx.stroke(); }
  });
  // wind arrow, top right
  ctx.fillStyle = 'rgba(10,18,24,0.78)';
  ctx.beginPath(); ctx.roundRect(902, 12, 364, 64, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px system-ui';
  ctx.fillText(extra.banner || 'SEEDLINE · 24 PLOTS · 12 SORTIES', 920, 38, 288);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 17px system-ui';
  ctx.fillText(extra.sub || 'VALLEY 38% GREEN · 4 AIRFRAMES', 920, 64, 288);
  const ax = 1232, ay = 44, a = wind.dir + Math.PI;
  ctx.strokeStyle = '#64d2ff'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(ax - Math.cos(a) * 18, ay - Math.sin(a) * 18);
  ctx.lineTo(ax + Math.cos(a) * 18, ay + Math.sin(a) * 18); ctx.stroke();
  ctx.fillStyle = '#64d2ff';
  ctx.beginPath(); ctx.arc(ax + Math.cos(a) * 20, ay + Math.sin(a) * 20, 5, 0, 7); ctx.fill();
  // throttle + tank bars, left edge
  for (const [i, label, frac, color] of [[0, 'THR', flight.throttle, '#ffb340'], [1, 'SEED', flight.tank / 150, '#57d977']]) {
    const x = 22 + i * 44;
    ctx.fillStyle = 'rgba(10,18,24,0.72)'; ctx.beginPath(); ctx.roundRect(x, 300, 34, 220, 8); ctx.fill();
    ctx.fillStyle = color;
    const h = Math.max(0, Math.min(1, frac)) * 196;
    ctx.beginPath(); ctx.roundRect(x + 6, 312 + 196 - h, 22, h, 5); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 17, 542);
  }
  ctx.restore();
}
export function drawTargetRing(ctx, x, y, r, label, color = '#ffd60a') {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r + 9, 0, 7); ctx.stroke();
  ctx.fillStyle = color; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(label, x, y - r - 18);
  ctx.restore();
}
export function drawLandmarkLabel(ctx, x, y, text) {
  ctx.save();
  ctx.font = 'bold 17px system-ui'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(10,18,24,0.72)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 15, w, 30, 8); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(text, x, y + 6);
  ctx.restore();
}
