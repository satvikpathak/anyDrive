import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { VehicleState } from '../hooks/useDriving';
import { cameraConfig } from '../utils/bridge';

interface CameraRigProps {
  stateRef: React.MutableRefObject<VehicleState>;
}

const MIN_CAMERA_HEIGHT_ABOVE_GROUND = 0.5;

const _targetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _rotatedOffset = new THREE.Vector3();
const _rotatedLook = new THREE.Vector3();

export default function CameraRig({ stateRef }: CameraRigProps) {
  const { camera, gl } = useThree();
  const initialized = useRef(false);

  // Mouse orbit state
  const isDragging = useRef(false);
  const previousMousePosition = useRef({ x: 0, y: 0 });
  const orbitYaw = useRef(0);
  const orbitPitch = useRef(0);
  const zoomDistMultiplier = useRef(1.0);

  useEffect(() => {
    const domElement = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.target === domElement) {
        isDragging.current = true;
        previousMousePosition.current = { x: e.clientX, y: e.clientY };
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging.current) return;
      const deltaX = e.clientX - previousMousePosition.current.x;
      const deltaY = e.clientY - previousMousePosition.current.y;

      const sign = cameraConfig.invertMouse ? -1 : 1;

      orbitYaw.current += sign * deltaX * 0.005;
      orbitPitch.current = Math.max(-0.5, Math.min(0.8, orbitPitch.current + sign * deltaY * 0.004));

      previousMousePosition.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = () => {
      isDragging.current = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomDistMultiplier.current = Math.max(0.4, Math.min(3.0, zoomDistMultiplier.current + e.deltaY * 0.001));
    };

    domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domElement.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domElement.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const state = stateRef.current;
    const { position, heading, speed } = state;
    const speedFactor = Math.min(Math.abs(speed) / 35, 1);

    // Gently recenter orbit yaw back behind vehicle when driving fast and not dragging
    if (!isDragging.current && Math.abs(speed) > 2) {
      orbitYaw.current *= 0.96;
      orbitPitch.current = THREE.MathUtils.lerp(orbitPitch.current, 0, 0.04);
    }

    let baseHeight = 1.8; // Exact street level eye-height
    let baseDistance = -2.8; // Street level close follow
    let baseLookHeight = 1.4;
    let baseLookAhead = 8.0;

    switch (cameraConfig.mode) {
      case 'street_view':
        baseHeight = 1.8;
        baseDistance = -2.8;
        baseLookHeight = 1.5;
        baseLookAhead = 8.0;
        break;
      case 'cockpit':
        baseHeight = 1.15;
        baseDistance = 0.2;
        baseLookHeight = 1.15;
        baseLookAhead = 15.0;
        break;
      case 'chase':
        baseHeight = 3.5;
        baseDistance = -7.5;
        baseLookHeight = 2.0;
        baseLookAhead = 8.0;
        break;
      case 'top_down':
        baseHeight = 25.0;
        baseDistance = -2.0;
        baseLookHeight = 0.0;
        baseLookAhead = 2.0;
        break;
    }

    if (cameraConfig.mode !== 'cockpit') {
      baseDistance -= speedFactor * 2.5;
      baseHeight += speedFactor * 0.8;
    }

    baseDistance *= zoomDistMultiplier.current;
    baseHeight *= zoomDistMultiplier.current;

    const effectiveHeading = heading + orbitYaw.current;
    const effectivePitch = orbitPitch.current;

    _rotatedOffset.set(0, baseHeight + Math.sin(effectivePitch) * Math.abs(baseDistance), baseDistance * Math.cos(effectivePitch));
    _rotatedOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), effectiveHeading);

    _targetPos.copy(position).add(_rotatedOffset);

    const minCameraY = position.y + MIN_CAMERA_HEIGHT_ABOVE_GROUND;
    if (_targetPos.y < minCameraY) {
      _targetPos.y = minCameraY;
    }

    _rotatedLook.set(0, baseLookHeight, baseLookAhead);
    _rotatedLook.applyAxisAngle(new THREE.Vector3(0, 1, 0), effectiveHeading);
    _lookTarget.copy(position).add(_rotatedLook);

    if (!initialized.current) {
      camera.position.copy(_targetPos);
      camera.lookAt(_lookTarget);
      initialized.current = true;
    } else {
      const lerpSpeed = cameraConfig.mode === 'cockpit' ? 0.25 : 0.08;
      camera.position.lerp(_targetPos, lerpSpeed);

      if (camera.position.y < minCameraY) {
        camera.position.y = minCameraY;
      }

      const targetQuat = new THREE.Quaternion();
      const lookMatrix = new THREE.Matrix4();
      lookMatrix.lookAt(camera.position, _lookTarget, new THREE.Vector3(0, 1, 0));
      targetQuat.setFromRotationMatrix(lookMatrix);
      camera.quaternion.slerp(targetQuat, 0.12);
    }
  });

  return null;
}
