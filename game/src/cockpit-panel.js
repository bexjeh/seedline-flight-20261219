// Cockpit panel: seven lit gauges, warning lamps and a yoke that moves with input.
export function drawCockpitPanelSevenGauges(ctx, flight, damage, night = false) {
  const W = 1280, H = 720;
  // windshield pillars
  ctx.fillStyle = night ? '#141a20' : '#26313a';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(150, 0); ctx.lineTo(330, 470); ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(1130, 0); ctx.lineTo(950, 470); ctx.lineTo(W, 560); ctx.closePath(); ctx.fill();
  ctx.fillRect(622, 0, 36, 96);
  // glareshield + panel
  const panel = ctx.createLinearGradient(0, 455, 0, H);
  panel.addColorStop(0, night ? '#1d262e' : '#33424e'); panel.addColorStop(1, '#141b21');
  ctx.fillStyle = panel;
  ctx.beginPath(); ctx.moveTo(120, H); ctx.lineTo(250, 468); ctx.quadraticCurveTo(640, 420, 1030, 468);
  ctx.lineTo(1160, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0b0f13'; ctx.lineWidth = 4; ctx.stroke();
  const gauges = [
    ['AIRSPEED', flight.speed, 200, 'KT'], ['ALTITUDE', flight.alt, 3000, 'FT'],
    ['HEADING', flight.heading, 360, 'DEG'], ['VERT SPEED', flight.vspeed + 1000, 2000, 'FPM'],
    ['FUEL', flight.fuel, 100, '%'], ['SEED TANK', flight.tank, 150, '%'],
    ['ENGINE', damage.ENGINE, 100, '%'],
  ];
  gauges.forEach(([label, value, max, unit], i) => {
    const cx = 288 + i * 87, cy = 565, r = 42;
    ctx.fillStyle = '#0d141a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = night ? '#ffd98a' : '#c8d4dc'; ctx.lineWidth = 3; ctx.stroke();
    for (let t = 0; t <= 10; t++) {
      const a = Math.PI * 0.75 + t / 10 * Math.PI * 1.5;
      ctx.strokeStyle = '#e8f2f8'; ctx.lineWidth = t % 5 ? 1.5 : 3;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); ctx.stroke();
    }
    const frac = Math.max(0, Math.min(1, value / max));
    const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ffb340'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12)); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
    ctx.fillStyle = night ? '#ffd98a' : '#dfeaf2'; ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 30);
    ctx.font = 'bold 15px system-ui';
    ctx.fillText(`${Math.round(label === 'VERT SPEED' ? flight.vspeed : value)} ${unit}`, cx, cy + 62);
  });
  // warning lamps: stall / smoke / gear / spray
  const lamps = [['STALL', flight.stalled, '#ff3b30'], ['SMOKE', false, '#ff9500'],
    ['GEAR', flight.gear, '#34c759'], ['SPRAY', flight.tank > 0, '#64d2ff']];
  lamps.forEach(([label, on, color], i) => {
    const x = 404 + i * 92;
    ctx.fillStyle = on ? color : '#2a343c';
    ctx.beginPath(); ctx.roundRect(x, 470, 80, 26, 6); ctx.fill();
    ctx.fillStyle = on ? '#101418' : '#8fa3b0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(label, x + 40, 488);
  });
  // yoke, turned by roll
  ctx.save(); ctx.translate(640, 688); ctx.rotate(flight.roll * 0.5);
  ctx.strokeStyle = '#0d1114'; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(-86, 0); ctx.quadraticCurveTo(0, -34, 86, 0); ctx.stroke();
  ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.arc(0, -12, 13, 0, 7); ctx.fill();
  ctx.restore();
}
