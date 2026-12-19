// Season save: credits, airframe, refits, feats and coverage persist in localStorage.
const KEY = 'seedline-season-v1';
export function loadSeason() {
  const fresh = { credits: 620, airframe: 'heron', owned: ['Wide Boom', 'Scoop Lip', 'PAPI Lens'],
    feats: ['First Spray', 'Lake Scoop', 'Plot at 50%', 'Greased Landing', 'Smart Divert', 'Night PAPI'],
    sortiesDone: 3, landings: 9, bestGrade: 'A — SMOOTH' };
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...fresh, ...JSON.parse(raw) } : fresh;
  } catch { return fresh; }
}
export function saveSeason(season) {
  try { localStorage.setItem(KEY, JSON.stringify(season)); } catch { /* private mode: play on */ }
}
export function awardFeat(season, feat, recorder) {
  if (!season.feats.includes(feat)) {
    season.feats.push(feat); recorder.log(`FEAT EARNED — ${feat} (${season.feats.length}/24)`);
    saveSeason(season); return true;
  }
  return false;
}
