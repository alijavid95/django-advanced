/**
 * The cup's shape, defined once as maths instead of a downloaded .glb file.
 *
 * A "lathe" takes a 2D outline and spins it around the Y axis, the way a potter
 * turns clay. So the whole cup is described by the outline below — no external
 * model, no loading spinner, a few kilobytes instead of a few megabytes.
 */
import * as THREE from 'three'

export const CUP = {
  height: 2.35,
  rBottom: 0.56,
  rTop: 0.86,
  wall: 0.038,
  /** Liquid never touches the very bottom or the rim. */
  fillFrom: 0.09,
  fillTo: 2.02,
}

const clamp01 = (v) => Math.min(1, Math.max(0, v))

/** Outer radius of the cup at height `y`. Slightly curved, not a plain cone. */
export function radiusAtY(y) {
  const t = clamp01(y / CUP.height)
  return CUP.rBottom + (CUP.rTop - CUP.rBottom) * Math.pow(t, 0.82)
}

/** Inner radius — where the liquid actually reaches. */
export function innerRadiusAtY(y) {
  return radiusAtY(y) - CUP.wall - 0.012
}

/**
 * The cup outline, walked as a closed loop: across the base, up the outside,
 * over the rim, back down the inside. Lathing this gives a cup with real
 * thickness, which is what makes the glass read as glass.
 */
export function cupProfile(steps = 26) {
  const points = []
  const floor = 0.055

  points.push(new THREE.Vector2(0, 0))
  points.push(new THREE.Vector2(CUP.rBottom, 0))

  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * CUP.height
    points.push(new THREE.Vector2(radiusAtY(y), y))
  }

  points.push(new THREE.Vector2(CUP.rTop - CUP.wall, CUP.height))

  for (let i = steps; i >= 0; i--) {
    const y = floor + (i / steps) * (CUP.height - floor)
    points.push(new THREE.Vector2(Math.max(0.02, radiusAtY(y) - CUP.wall), y))
  }

  points.push(new THREE.Vector2(0, floor))
  return points
}

/**
 * The column of liquid: the same taper as the inside of the cup, built full
 * height once. Individual layers are carved out of copies of this with clipping
 * planes, which costs nothing per frame — no geometry is ever rebuilt.
 */
export function liquidGeometry(steps = 24) {
  const points = []
  for (let i = 0; i <= steps; i++) {
    const y = CUP.fillFrom + (i / steps) * (CUP.fillTo - CUP.fillFrom)
    points.push(new THREE.Vector2(innerRadiusAtY(y), y))
  }
  return new THREE.LatheGeometry(points, 64)
}

/** Map a layer's 0..1 share of the drink to a real height inside the cup. */
export function fillHeight(t) {
  return CUP.fillFrom + clamp01(t) * (CUP.fillTo - CUP.fillFrom)
}
