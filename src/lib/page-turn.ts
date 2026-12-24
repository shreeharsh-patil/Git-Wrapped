/**
 * Geometry and timing for turning a sheet of paper about a book's spine.
 *
 * Angles are fractions of a half turn: 0 lies flat on the right-hand stack, 1 lies flat
 * on the left. Lengths are pixels; x points right from the spine, z points at the reader.
 */

const TAU = Math.PI * 2;

export interface Motion {
  from: number;
  to: number;
  /** Velocity at the start, in units per normalised duration. */
  velocity: number;
  /** Acceleration at the start, in units per normalised duration squared. */
  push: number;
  durationMs: number;
}

/**
 * Minimum-jerk path (how a hand moves an object between two rests). Accepts a starting
 * velocity, so a turn can be reversed or redirected halfway without a visible hitch.
 */
export function sampleMotion(motion: Motion, elapsedMs: number): { value: number; velocity: number } {
  const t = Math.min(1, Math.max(0, elapsedMs / motion.durationMs));
  if (t >= 1) return { value: motion.to, velocity: 0 };
  const d = motion.to - motion.from;
  const v = motion.velocity;
  const a = motion.push;
  const c3 = 10 * d - 6 * v - 1.5 * a;
  const c4 = -15 * d + 8 * v + 1.5 * a;
  const c5 = 6 * d - 3 * v - 0.5 * a;
  return {
    value: motion.from + t * (v + t * (a / 2 + t * (c3 + t * (c4 + t * c5)))),
    velocity: v + t * (a + t * (3 * c3 + t * (4 * c4 + t * 5 * c5))),
  };
}

export interface Pose {
  /** Angle where the sheet leaves the spine. */
  root: number;
  /** Angle at the free edge. */
  tip: number;
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smoothstep = (n: number) => {
  const t = clamp01(n);
  return t * t * (3 - 2 * t);
};

/** How far the free edge runs ahead of the turn while lifting, and trails while landing. */
const EDGE_LEAD = 0.9;
/** Fraction of the turn during which the spine end stays pressed flat. */
const ROOT_HOLD = 0.12;
/** Air resistance on the free edge. */
const EDGE_DRAG = 0.045;

/**
 * The free edge is lifted first and set down last. The shape depends on position, so the
 * same function serves both directions; only air drag depends on speed.
 */
export function paperPose(progress: number, velocity: number): Pose {
  const p = clamp01(progress);
  return {
    root: smoothstep((p - ROOT_HOLD) / (1 - 2 * ROOT_HOLD)),
    tip: clamp01(p + (EDGE_LEAD / TAU) * Math.sin(TAU * p) - EDGE_DRAG * velocity * Math.sin(Math.PI * p)),
  };
}

export function boardPose(progress: number): Pose {
  const p = clamp01(progress);
  return { root: p, tip: p };
}

/**
 * Leaves share a spine, so leaf n can never be further left than leaf n - 1. A leaf that
 * catches up with its neighbour rests against it instead of passing through.
 */
export function keepLeavesInOrder(poses: Pose[], targets: number[]): Pose[] {
  const out = poses.map((pose) => ({ ...pose }));
  for (let i = out.length - 2; i >= 0; i--) {
    if (targets[i]! >= 0.5) continue;
    out[i]!.root = Math.max(out[i]!.root, out[i + 1]!.root);
    out[i]!.tip = Math.max(out[i]!.tip, out[i + 1]!.tip);
  }
  for (let i = 1; i < out.length; i++) {
    out[i]!.root = Math.min(out[i]!.root, out[i - 1]!.root);
    out[i]!.tip = Math.min(out[i]!.tip, out[i - 1]!.tip);
  }
  return out;
}

export interface SheetShape {
  /** Start of each strip, plus the free edge as the final entry. */
  x: number[];
  z: number[];
  /** Angle of each strip, in radians. */
  angle: number[];
  /** Angle at each joint, in radians, for smooth shading across strips. */
  joint: number[];
}

/** Bends a sheet of the given width into straight strips. Paper does not stretch, so arc length is kept. */
export function sheetShape(pose: Pose, width: number, strips: number): SheetShape {
  const angleAt = (u: number) => Math.PI * (pose.root + (pose.tip - pose.root) * Math.pow(u, 1.3));
  const w = width / strips;
  const shape: SheetShape = { x: [0], z: [0], angle: [], joint: [angleAt(0)] };
  for (let i = 0; i < strips; i++) {
    const angle = angleAt((i + 0.5) / strips);
    shape.angle.push(angle);
    shape.joint.push(angleAt((i + 1) / strips));
    shape.x.push(shape.x[i]! + w * Math.cos(angle));
    shape.z.push(shape.z[i]! + w * Math.sin(angle));
  }
  return shape;
}

/** How far through its turn a leaf must be for its free edge to sit at `x` px from the spine. */
export function progressForEdge(x: number, width: number, pose: (p: number) => Pose): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) / 2;
    if (sheetShape(pose(mid), width, 8).x[8]! > x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Window light: mostly overhead, slightly from the left. */
const LIGHT_X = -0.25;
const LIGHT_Z = 0.968;
const SHADE_STRENGTH = 0.55;

/** Darkening (0..1) of one side of the paper relative to a page lying flat. */
export function shade(angle: number, side: "front" | "back"): number {
  const facing = side === "front" ? 1 : -1;
  const lit = facing * (-Math.sin(angle) * LIGHT_X + Math.cos(angle) * LIGHT_Z);
  return SHADE_STRENGTH * clamp01(1 - lit / LIGHT_Z);
}

export interface CastShadow {
  /** Reach of the shadow from the spine across each page, in pixels. */
  left: number;
  right: number;
  opacity: number;
}

/** Shadow a raised sheet throws on the pages below: wider and fainter the higher it is held. */
export function castShadow(shape: Pick<SheetShape, "x" | "z">, width: number): CastShadow {
  let left = 0;
  let right = 0;
  let height = 0;
  for (let i = 0; i < shape.x.length; i++) {
    const x = shape.x[i]!;
    const z = shape.z[i]!;
    right = Math.max(right, x + z * 0.5);
    left = Math.max(left, -x + z * 0.5);
    height = Math.max(height, z);
  }
  return { left, right, opacity: clamp01(height / 24) * (0.5 - 0.2 * clamp01(height / width)) };
}
