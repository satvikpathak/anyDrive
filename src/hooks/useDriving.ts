import { useRef, useCallback } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { KeyboardState } from './useKeyboard';
import { ElevationFilter, raycastGround } from '../utils/elevation';
import { speedRef } from '../utils/bridge';

export interface VehicleState {
  position: THREE.Vector3;
  heading: number;
  speed: number;
  steeringAngle: number;
  wheelRotation: number;
  chassisTilt: number;
}

// Physics constants
const MAX_SPEED = 35; // m/s (~126 km/h)
const MAX_REVERSE_SPEED = -12; // m/s
const ACCELERATION = 12; // m/s²
const BRAKE_DECEL = 18; // m/s²
const FRICTION_DECAY = 0.985; // per-frame multiplier
const MAX_STEER_ANGLE = 0.045; // radians per frame at full lock
const STEER_RETURN_SPEED = 6; // how fast steering centers
const TILT_FACTOR = 0.12; // chassis roll from steering
const TILT_RETURN = 4; // tilt centering speed
const FALLBACK_GROUND_Y = -0.2; // invisible floor below start level
const WHEEL_RADIUS = 0.3; // for visual spin calculation

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Custom hook that encapsulates full arcade driving physics.
 * Manages position, heading, speed, steering, wheel spin, and chassis tilt.
 * Integrates ElevationFilter for anti-jitter ground tracking.
 */
export function useDriving(
  keysRef: React.MutableRefObject<KeyboardState>,
  tilesGroupRef: React.MutableRefObject<THREE.Object3D | null>,
  startY: number = 0,
) {
  const stateRef = useRef<VehicleState>({
    position: new THREE.Vector3(0, startY, 0),
    heading: 0,
    speed: 0,
    steeringAngle: 0,
    wheelRotation: 0,
    chassisTilt: 0,
  });

  const elevationFilter = useRef(new ElevationFilter(1.5, 0.12));
  const fallbackY = useRef(FALLBACK_GROUND_Y);

  const resetPosition = useCallback((y: number) => {
    const s = stateRef.current;
    s.position.set(0, y, 0);
    s.heading = 0;
    s.speed = 0;
    s.steeringAngle = 0;
    s.wheelRotation = 0;
    s.chassisTilt = 0;
    elevationFilter.current.invalidate();
    fallbackY.current = y + FALLBACK_GROUND_Y;
  }, []);

  useFrame((_, delta) => {
    // Clamp delta to prevent physics explosions on tab-switch
    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;
    const state = stateRef.current;

    // ── Acceleration & Braking ──
    if (keys.forward) {
      state.speed += ACCELERATION * dt;
    }
    if (keys.backward) {
      if (state.speed > 0.5) {
        // Braking
        state.speed -= BRAKE_DECEL * dt;
      } else {
        // Reversing
        state.speed -= ACCELERATION * 0.5 * dt;
      }
    }
    if (keys.brake) {
      state.speed *= 0.92; // Strong brake
    }

    // Friction decay
    state.speed *= FRICTION_DECAY;

    // Dead zone: stop micro-drifting
    if (Math.abs(state.speed) < 0.05) state.speed = 0;

    // Clamp speed
    state.speed = clamp(state.speed, MAX_REVERSE_SPEED, MAX_SPEED);

    // ── Steering ──
    const speedFactor = clamp(Math.abs(state.speed) / MAX_SPEED, 0, 1);
    // Steering is less effective at high speed (arcade feel)
    const steerAmount = MAX_STEER_ANGLE * (1 - speedFactor * 0.5);

    let targetSteer = 0;
    if (keys.left) targetSteer = steerAmount;
    if (keys.right) targetSteer = -steerAmount;

    state.steeringAngle = lerp(
      state.steeringAngle,
      targetSteer,
      STEER_RETURN_SPEED * dt,
    );

    // ── Heading Update ──
    // Only steer when moving (prevents spinning in place)
    if (Math.abs(state.speed) > 0.1) {
      const steerSign = state.speed > 0 ? 1 : -1;
      state.heading += state.steeringAngle * state.speed * dt * 0.8 * steerSign;
    }

    // ── Position Update ──
    const dx = Math.sin(state.heading) * state.speed * dt;
    const dz = Math.cos(state.heading) * state.speed * dt;
    state.position.x += dx;
    state.position.z += dz;

    // ── Ground Elevation (Raycast + Filter) ──
    if (tilesGroupRef.current) {
      const rawY = raycastGround(
        tilesGroupRef.current,
        state.position.x,
        state.position.z,
        state.position.y,
      );

      if (rawY !== null) {
        const filteredY = elevationFilter.current.update(rawY);
        state.position.y = filteredY;
        // Update fallback plane to track valid ground
        fallbackY.current = lerp(fallbackY.current, filteredY + FALLBACK_GROUND_Y, 0.01);
      } else {
        // No tile hit → use fallback ground plane
        const fallbackFiltered = elevationFilter.current.update(fallbackY.current);
        state.position.y = fallbackFiltered;
      }
    }

    // ── Visual Wheel Rotation ──
    state.wheelRotation += (state.speed * dt) / WHEEL_RADIUS;

    // ── Chassis Tilt (Roll) ──
    const targetTilt = -state.steeringAngle * speedFactor * TILT_FACTOR * 30;
    state.chassisTilt = lerp(state.chassisTilt, targetTilt, TILT_RETURN * dt);

    // ── Bridge speed to DOM layer ──
    speedRef.current = state.speed;
  });

  return { stateRef, resetPosition };
}
