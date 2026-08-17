import * as THREE from 'three';

/**
 * ElevationFilter implements an Exponential Moving Average (EMA) Low-Pass Filter
 * paired with Delta-Y Jump Rejection.
 *
 * Smooths out photogrammetry scanning noise, sidewalk bumps, and tree canopy hits.
 */
export class ElevationFilter {
  private currentY: number = 0;
  private initialized: boolean = false;
  private trendVelocity: number = 0;
  private jumpThreshold: number;
  private smoothingFactor: number;

  constructor(jumpThreshold = 2.0, smoothingFactor = 0.15) {
    this.jumpThreshold = jumpThreshold;
    this.smoothingFactor = smoothingFactor;
  }

  update(rawY: number): number {
    if (!this.initialized) {
      this.currentY = rawY;
      this.trendVelocity = 0;
      this.initialized = true;
      return rawY;
    }

    const deltaY = rawY - this.currentY;
    const absDelta = Math.abs(deltaY);

    // Delta-Y Jump Rejection: ignore sudden spike (> 2.0m) from tree canopy or pop-in
    if (absDelta > this.jumpThreshold) {
      this.trendVelocity *= 0.85;
      this.currentY += this.trendVelocity;
      return this.currentY;
    }

    // Exponential Moving Average
    const prevY = this.currentY;
    this.currentY = this.currentY + (rawY - this.currentY) * this.smoothingFactor;
    this.trendVelocity = (this.currentY - prevY) * 0.5 + this.trendVelocity * 0.5;

    return this.currentY;
  }

  reset(y: number): void {
    this.currentY = y;
    this.trendVelocity = 0;
    this.initialized = true;
  }

  invalidate(): void {
    this.initialized = false;
    this.trendVelocity = 0;
  }
}

const _raycaster = new THREE.Raycaster();
const _rayOrigin = new THREE.Vector3();
const _rayDirection = new THREE.Vector3(0, -1, 0);

/**
 * Raycast downward from high altitude (+400m) to find exact road level elevation.
 */
export function raycastGround(
  tilesGroup: THREE.Object3D,
  worldX: number,
  worldZ: number,
  currentY: number,
  castHeight = 400
): number | null {
  _rayOrigin.set(worldX, castHeight, worldZ);
  _raycaster.set(_rayOrigin, _rayDirection);
  _raycaster.far = castHeight + 200;
  _raycaster.firstHitOnly = false;

  const intersections = _raycaster.intersectObject(tilesGroup, true);
  if (intersections.length === 0) return null;

  // Filter hits to find the ground hit closest to the expected ground level
  let bestHitY: number | null = null;
  let minDistance = Infinity;

  for (const hit of intersections) {
    // Ignore hits on top of high buildings (e.g. > 60m above current car height)
    if (hit.point.y > currentY + 60 && currentY !== 0) continue;

    const dist = Math.abs(hit.point.y - currentY);
    if (dist < minDistance || currentY === 0) {
      minDistance = dist;
      bestHitY = hit.point.y;
    }
  }

  return bestHitY !== null ? bestHitY : intersections[0].point.y;
}
