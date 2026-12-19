// Flight model: throttle, pitch, roll, stall, overspeed, fuel and tank weight.
export function createFlightModel() {
  return {
    x: 3000, y: 2050, alt: 850, heading: 18, speed: 118, throttle: 0.72,
    pitch: 0, roll: 0, pitchTarget: 0, rollTarget: 0, vspeed: 0,
    fuel: 78, tank: 64, gear: false, flaps: 1, stalled: false, overspeed: false,
    inputBuffer: [], shake: 0, groundSpeed: 118,
  };
}
export function queueBufferedInput(flight, action) {
  flight.inputBuffer.push(action);
  if (flight.inputBuffer.length > 8) flight.inputBuffer.shift();
}
export function stepFlightModel(flight, input, dt, wind, airframe) {
  // Buffered inputs are consumed one per tick so taps are never lost.
  const buffered = flight.inputBuffer.shift();
  if (buffered) input[buffered] = true;
  if (input.throttleUp) flight.throttle = Math.min(1, flight.throttle + dt * 0.55);
  if (input.throttleDown) flight.throttle = Math.max(0, flight.throttle - dt * 0.55);
  // Mouse / keys set targets; the airframe eases toward them (smooth motion).
  const heavy = 1 - flight.tank / 420; // a full seed tank makes her sluggish
  flight.roll += (flight.rollTarget - flight.roll) * Math.min(1, dt * 3.2 * heavy);
  flight.pitch += (flight.pitchTarget - flight.pitch) * Math.min(1, dt * 2.6);
  const turnRate = flight.roll * 0.55 * (flight.speed / 110) * airframe.agility;
  flight.heading = (flight.heading + turnRate * dt * 57.3 + 360) % 360;
  const targetSpeed = 42 + flight.throttle * 128 - flight.pitch * 46
    - (flight.gear ? 9 : 0) - flight.flaps * 5 - flight.tank * 0.06;
  const accel = (targetSpeed - flight.speed) * dt * 0.55 * airframe.power; // gradual accel/decel
  flight.speed = Math.max(28, flight.speed + accel);
  flight.stalled = flight.speed < 58;
  flight.overspeed = flight.speed > 168;
  flight.vspeed = flight.pitch * flight.speed * 4.2 - (flight.stalled ? 620 : 0)
    + (flight.throttle - 0.45) * 180;
  flight.alt += flight.vspeed * dt / 60;
  const rad = flight.heading * Math.PI / 180;
  const metresPerSec = flight.speed * 0.514;
  flight.x += (Math.sin(rad) * metresPerSec + wind.x) * dt;
  flight.y += (-Math.cos(rad) * metresPerSec + wind.y) * dt;
  flight.x = Math.max(120, Math.min(5880, flight.x));
  flight.y = Math.max(120, Math.min(5880, flight.y));
  flight.fuel = Math.max(0, flight.fuel - dt * (0.10 + flight.throttle * 0.30) / airframe.economy);
  if (flight.fuel <= 0) flight.throttle = Math.max(0, flight.throttle - dt * 0.2);
  flight.shake = flight.stalled ? 5 : flight.overspeed ? 4 : Math.max(0, flight.shake - dt * 14);
  flight.groundSpeed = Math.round(flight.speed + wind.speed * Math.cos(rad - wind.dir));
  return flight;
}
export function headingLabel(heading) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(heading / 45) % 8];
}
