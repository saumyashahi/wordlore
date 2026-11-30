/**
 * The reading glass's power screw, as plain math so it can be tested off the phone.
 * The knob turns with the finger's angle around its centre: clockwise on screen (y grows
 * downward) raises the power. Near the centre the angle is meaningless, so the finger is
 * ignored there and the turn re-anchors when it comes back out, instead of jumping.
 */
// power reads and clicks in tenths (2.0×, 2.1×, 2.2×…); one full turn adds 1.2×
export const SCREW = { min: 1.2, max: 3.5, step: 0.1, turnPower: 1.2, deadZone: 7 };

export type ScrewState = { power: number; angle: number; turned: number };

// Must come before the worklets that use it: the worklets plugin turns each worklet into a
// value captured when the module loads, so a helper declared below would be captured as
// undefined, and calling it on the UI thread crashes the app.
function angleOf(x: number, y: number, center: number): number {
  'worklet';
  const dx = x - center;
  const dy = y - center;
  return Math.hypot(dx, dy) < SCREW.deadZone ? NaN : Math.atan2(dy, dx);
}

export function startScrew(power: number, x: number, y: number, center: number): ScrewState {
  'worklet';
  return { power, angle: angleOf(x, y, center), turned: 0 };
}

export function turnScrew(s: ScrewState, x: number, y: number, center: number): ScrewState {
  'worklet';
  const a = angleOf(x, y, center);
  if (Number.isNaN(a) || Number.isNaN(s.angle)) return { ...s, angle: a }; // (re-)anchor, no turn
  let d = a - s.angle;
  if (d > Math.PI) d -= 2 * Math.PI; // always the shorter way round
  if (d < -Math.PI) d += 2 * Math.PI;
  const power = Math.min(SCREW.max, Math.max(SCREW.min, s.power + (d / (2 * Math.PI)) * SCREW.turnPower));
  // at either end of its travel the screw stops: the knob doesn't keep spinning
  return { power, angle: a, turned: power === s.power ? s.turned : s.turned + d };
}

/** The step a power settles on when the finger lifts. */
export function snapScrew(power: number): number {
  'worklet';
  return Math.round(Math.round(power / SCREW.step) * SCREW.step * 100) / 100; // no 2.3000000000000003
}
