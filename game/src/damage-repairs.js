// Per-part damage: 6 systems wear, break, and get repaired on turnaround.
export const DAMAGE_PARTS_6 = ['ENGINE', 'FLAP', 'GEAR', 'TANK', 'WING', 'RADIO'];
export function createDamageState() {
  return { ENGINE: 92, FLAP: 88, GEAR: 95, TANK: 90, WING: 94, RADIO: 86 };
}
export function damagePart(damage, part, amount, recorder, cause) {
  damage[part] = Math.max(0, Math.round(damage[part] - amount));
  recorder.log(`${part} DAMAGE ${damage[part]}% — ${cause}`);
  return damage[part];
}
export function repairCost(damage, part, crewChief) {
  const base = Math.round((100 - damage[part]) * 2.4);
  return crewChief ? Math.ceil(base / 2) : base;
}
export function worstPart(damage) {
  return DAMAGE_PARTS_6.map(p => [p, damage[p]]).sort((a, b) => a[1] - b[1])[0];
}
export const FEATS_24 = [
  'First Spray', 'Lake Scoop', 'Plot at 50%', 'Plot at 90%', 'Greased Landing',
  'Crosswind Crab', 'Smoke Push', 'Smart Divert', 'Night PAPI', 'Stall Recovery',
  'Full Tank Run', 'Zero Waste', 'Ridge Survey', 'Dusk Sowing', 'Storm Edge',
  'Three Fields', 'Heavy Landing Saved', 'Fuel on Fumes', 'Valley 50%', 'Valley 75%',
  'All 4 Airframes', '18 Refits Fitted', '12 Sorties Done', 'Season Keeper',
];
