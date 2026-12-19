// Ember Valley terrain: 24 burn plots, Mirror Lake, 3 airfields, Cinder Ridge, lookout.
export function seededRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const VALLEY = { size: 6000, lake: { x: 1650, y: 3000, r: 620, name: 'MIRROR LAKE' } };
export const AIRFIELDS = [
  { id: 'ember', name: 'EMBER FIELD', x: 3050, y: 1250, heading: 18, elev: 420, closed: false },
  { id: 'pine', name: 'PINE FLAT', x: 1050, y: 1500, heading: 42, elev: 610, closed: false },
  { id: 'ash', name: 'ASH CREEK', x: 4850, y: 3350, heading: 310, elev: 380, closed: false },
];
export const LANDMARKS = [
  { name: 'CINDER RIDGE', x: 3000, y: 520 }, { name: 'MIRROR LAKE', x: 1650, y: 3000 },
  { name: 'LOOKOUT TOWER', x: 4650, y: 1850 }, { name: 'EMBER FIELD', x: 3050, y: 1250 },
  { name: 'PINE FLAT', x: 1050, y: 1500 }, { name: 'ASH CREEK', x: 4850, y: 3350 },
];
const PLOT_NAMES = ['North Scar','Ashen Row','Ember Pocket','Cinder Shelf','Pale Hollow','Charter Flat',
  'Smoke Garden','Bare Ridge','Soot Meadow','Kiln Corner','Grey Terrace','Burnt Orchard',
  'Coal Creek','Dry Basin','Fallow Strip','Scorch Lane','Tinder Bowl','Cracked Pan',
  'Sable Slope','Ruined Grove','Ember Yard','Ashen Steps','Black Fen','Last Scar'];
export function createBurnPlots() {
  const rng = seededRng(20261219);
  const plots = [];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 6; col++) {
    const i = row * 6 + col;
    plots.push({
      id: i + 1, name: PLOT_NAMES[i], x: 2050 + col * 390, y: 2350 + row * 420,
      w: 340, h: 360, coverage: Math.round(6 + rng() * 34), acres: 18 + Math.round(rng() * 30),
    });
  }
  return plots; // exactly 24 burn plots
}
export function createTreeField(count = 260) {
  const rng = seededRng(777);
  return Array.from({ length: count }, () => ({
    x: 200 + rng() * 5600, y: 900 + rng() * 4900, s: 0.6 + rng() * 1.1, pine: rng() > 0.35,
  }));
}
export function distanceTo(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
export function nearestAirfield(x, y) {
  return AIRFIELDS.map(a => ({ ...a, dist: distanceTo(x, y, a.x, a.y) }))
    .sort((a, b) => a.dist - b.dist)[0];
}
