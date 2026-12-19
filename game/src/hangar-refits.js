// Hangar: 4 selectable airframes and 18 refits that change how she flies.
export const AIRFRAMES_4 = [
  { id: 'moth', name: 'MOTH', role: 'Trainer seeder', power: 0.92, agility: 1.15, economy: 1.2, tank: 70, price: 0 },
  { id: 'heron', name: 'HERON', role: 'Balanced sprayer', power: 1.0, agility: 1.0, economy: 1.0, tank: 100, price: 450 },
  { id: 'albatross', name: 'ALBATROSS', role: 'Heavy scoop ship', power: 1.12, agility: 0.82, economy: 0.9, tank: 150, price: 950 },
  { id: 'kestrel', name: 'KESTREL', role: 'Fast ridge runner', power: 1.22, agility: 1.28, economy: 0.82, tank: 80, price: 1400 },
];
export const REFITS_18 = [
  ['Wide Boom', 120, '+25% spray width'], ['Fine Nozzles', 90, 'Less seed waste'],
  ['Scoop Lip', 140, 'Faster lake refill'], ['Extra Tank', 210, '+30 seed capacity'],
  ['Turbo Pump', 180, 'Denser plume'], ['Slat Kit', 160, 'Stall 6 kt slower'],
  ['Trim Tabs', 80, 'Steadier turns'], ['Crosswind Rudder', 130, 'Better crab'],
  ['Smoke Filters', 150, 'Engine safe in smoke'], ['Radio Relay', 110, 'Earlier front calls'],
  ['PAPI Lens', 100, 'Brighter glide lights'], ['Gear Struts', 170, 'Harder landings ok'],
  ['Wing Fences', 145, 'Less wing drop'], ['Fuel Saver', 190, '-15% fuel burn'],
  ['Night Lamps', 95, 'Runway lights farther'], ['Recorder Pro', 85, 'Full flight trace'],
  ['Seed Mix B', 125, '+10% coverage'], ['Crew Chief', 230, 'Repairs half price'],
].map(([name, cost, effect], i) => ({ id: i + 1, name, cost, effect }));
export function refitBonus(owned, name) { return owned.includes(name); }
