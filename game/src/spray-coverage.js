// Spray coverage: low passes release a wind-drifted seed plume over burn plots.
export function createSpraySystem() {
  return { particles: [], spraying: false, wasted: 0, seeded: 0, lastPlot: null, scoopCount: 0 };
}
export function sprayFootprint(flight, wind) {
  // Plume falls behind and drifts downwind before it lands.
  const rad = flight.heading * Math.PI / 180;
  const back = 90 + flight.alt * 0.22;
  return {
    x: flight.x - Math.sin(rad) * back + wind.x * 14,
    y: flight.y + Math.cos(rad) * back + wind.y * 14,
    radius: 150 + flight.alt * 0.16,
  };
}
export function applySpray(spray, flight, wind, plots, dt, wideBoom) {
  if (!spray.spraying || flight.tank <= 0) return null;
  flight.tank = Math.max(0, flight.tank - dt * 7.5);
  const foot = sprayFootprint(flight, wind);
  const radius = foot.radius * (wideBoom ? 1.25 : 1);
  let hit = null;
  for (const plot of plots) {
    if (Math.abs(plot.x - foot.x) < plot.w / 2 + radius * 0.4
      && Math.abs(plot.y - foot.y) < plot.h / 2 + radius * 0.4) {
      const before = plot.coverage;
      plot.coverage = Math.min(100, plot.coverage + dt * (flight.alt < 420 ? 9 : 4.5));
      if (Math.floor(plot.coverage) > Math.floor(before)) hit = plot;
      spray.seeded += dt;
    }
  }
  if (!hit && flight.alt > 600) spray.wasted += dt; // spraying too high wastes seed
  spray.lastPlot = hit || spray.lastPlot;
  return hit;
}
export function tryScoopRefill(spray, flight, lake, airframe) {
  const overLake = Math.hypot(flight.x - lake.x, flight.y - lake.y) < lake.r;
  if (overLake && flight.alt < 190 && flight.speed > 62 && flight.speed < 150) {
    const before = flight.tank;
    flight.tank = Math.min(airframe.tank, flight.tank + 46);
    if (flight.tank > before + 4) { spray.scoopCount++; return true; }
  }
  return false;
}
export function coverageColor(coverage) {
  if (coverage >= 75) return '#3f9e4d';
  if (coverage >= 50) return '#79b34a';
  if (coverage >= 28) return '#a8a04c';
  return '#6e4a33'; // burn scar brown turning green
}
