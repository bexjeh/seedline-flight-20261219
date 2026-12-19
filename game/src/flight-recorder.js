// Flight recorder: a timestamped logbook trace of every call and consequence.
export function createFlightRecorder() {
  const entries = [];
  let clock = 0;
  return {
    entries,
    tick(dt) { clock += dt; },
    log(text) {
      const m = String(Math.floor(clock / 60)).padStart(2, '0');
      const s = String(Math.floor(clock % 60)).padStart(2, '0');
      entries.push({ t: `T+${m}:${s}`, text });
      if (entries.length > 60) entries.shift();
    },
    recent(n = 7) { return entries.slice(-n); },
    seedDemo() {
      // Deterministic staging entries for screenshots and first boot.
      const demo = [
        'TAKEOFF EMBER FIELD RWY 18 — TANK 64%', 'SCOOP MIRROR LAKE +46 SEED',
        'SPRAY NORTH SCAR 41% → 58%', 'WIND SW 14 KT — PLUME DRIFT LEFT',
        'SMOKE FRONT CLOSED PINE FLAT', 'DIVERT EMBER FIELD — PUSH DECLINED',
        'FINAL EMBER 18 — PAPI 2W 2R', 'TOUCHDOWN SINK 210 FPM — GRADE A',
      ];
      demo.forEach((text, i) => entries.push({ t: `T+0${i}:1${i}`, text }));
    },
  };
}
