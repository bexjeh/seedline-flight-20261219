// Smoke fronts and wind: fronts drift in, close an airfield, force divert-or-push.
export function createSmokeFront() {
  return { x: 150, y: 350, radius: 880, speed: 26, closedField: null, warned: false, choice: null };
}
export function createWind() {
  return { dir: 0.7, speed: 14, x: 6.5, y: 3.2, label: 'SW 14 KT', gust: 0 };
}
export function stepSmokeFront(front, dt, airfields, recorder) {
  front.x += front.speed * dt * 0.62;
  front.y += front.speed * dt * 0.38;
  if (front.x > 6800) { front.x = 500; front.y = 700; front.closedField = null; front.choice = null; }
  for (const field of airfields) {
    const inside = Math.hypot(field.x - front.x, field.y - front.y) < front.radius;
    if (inside && !field.closed) {
      field.closed = true; front.closedField = field.name;
      recorder.log(`SMOKE FRONT CLOSED ${field.name} — DIVERT OR PUSH?`);
    }
    if (!inside && field.closed && front.closedField === field.name) {
      field.closed = false; recorder.log(`${field.name} REOPENED — smoke moved on`);
    }
  }
  return front;
}
export function windArrowDegrees(wind) { return Math.round(wind.dir * 57.3 + 180) % 360; }
