// Mission board: 12 sorties with varied goals, pay and weather risk.
export const SORTIES_12 = [
  { id: 1, name: 'First Green', goal: 'Raise 3 plots past 40%', pay: 180, risk: 'Calm', target: 40 },
  { id: 2, name: 'Lake Runner', goal: 'Scoop refill twice, spray 2 plots', pay: 220, risk: 'Breeze', target: 45 },
  { id: 3, name: 'North Scar Push', goal: 'North Scar to 70% coverage', pay: 310, risk: 'Gusts', target: 70 },
  { id: 4, name: 'Smoke Corridor', goal: 'Seed 4 plots inside the smoke gap', pay: 360, risk: 'Smoke', target: 55 },
  { id: 5, name: 'Pine Flat Ferry', goal: 'Deliver seed, land at Pine Flat', pay: 240, risk: 'Crosswind', target: 50 },
  { id: 6, name: 'Dusk Sowing', goal: 'Finish 5 plots before dark', pay: 390, risk: 'Dusk', target: 60 },
  { id: 7, name: 'Ash Creek Relief', goal: 'Reopen Ash Creek, seed its strip', pay: 420, risk: 'Smoke', target: 65 },
  { id: 8, name: 'Heavy Tank', goal: 'One full tank, zero wasted seed', pay: 340, risk: 'Heavy', target: 75 },
  { id: 9, name: 'Ridge Survey', goal: 'Photograph lookout + 3 plots', pay: 260, risk: 'Turbulence', target: 45 },
  { id: 10, name: 'Night Nursery', goal: 'Night spray run, land by PAPI', pay: 480, risk: 'Night', target: 70 },
  { id: 11, name: 'Storm Edge', goal: 'Beat the front to Ember Field', pay: 520, risk: 'Storm', target: 80 },
  { id: 12, name: 'Whole Valley', goal: 'Valley average coverage 75%', pay: 900, risk: 'All', target: 75 },
];
export function sortieProgress(sortie, plots) {
  const avg = plots.reduce((s, p) => s + p.coverage, 0) / plots.length;
  return Math.min(100, Math.round(avg / sortie.target * 100));
}
export function valleyCoverage(plots) {
  return Math.round(plots.reduce((s, p) => s + p.coverage, 0) / plots.length);
}
