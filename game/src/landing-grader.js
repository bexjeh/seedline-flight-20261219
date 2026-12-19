// Landing grader: sink rate, centreline and touchdown speed become a grade.
export function gradeLanding({ sinkFpm, centrelineM, speedKt, gearDown, fieldClosed }) {
  let score = 100;
  score -= Math.max(0, (Math.abs(sinkFpm) - 180) / 9);
  score -= Math.abs(centrelineM) * 0.55;
  score -= Math.max(0, speedKt - 92) * 0.8;
  if (!gearDown) score -= 45;
  if (fieldClosed) score -= 18;
  score = Math.max(0, Math.min(100, Math.round(score)));
  const grade = score >= 92 ? 'S — GREASED' : score >= 80 ? 'A — SMOOTH'
    : score >= 64 ? 'B — FIRM' : score >= 45 ? 'C — HARD' : 'D — ARRIVAL';
  return { score, grade, sinkFpm: Math.round(sinkFpm), centrelineM: Math.round(centrelineM), speedKt: Math.round(speedKt) };
}
export function papiState(altFt, distanceM) {
  const glide = altFt / Math.max(60, distanceM);
  if (glide > 0.34) return ['W', 'W', 'W', 'W']; // too high: four whites
  if (glide > 0.24) return ['W', 'W', 'R', 'R']; // on glide: two and two
  if (glide > 0.15) return ['W', 'R', 'R', 'R'];
  return ['R', 'R', 'R', 'R']; // too low: four reds
}
