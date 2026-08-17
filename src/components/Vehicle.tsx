import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VehicleState } from '../hooks/useDriving';

interface VehicleProps {
  stateRef: React.MutableRefObject<VehicleState>;
}

/**
 * Low-poly arcade car built entirely from Three.js primitives.
 * Features:
 * - Smooth body with rounded edges
 * - Spinning wheels that respond to speed
 * - Chassis roll/tilt when steering at speed
 * - Headlights and tail lights with emissive glow
 * - Shadow-casting geometry
 */
export default function Vehicle({ stateRef }: VehicleProps) {
  const groupRef = useRef<THREE.Group>(null!);

  // Materials (memoized to prevent re-creation)
  const materials = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({
      color: 0xe63946,
      metalness: 0.6,
      roughness: 0.3,
    }),
    bodyAccent: new THREE.MeshStandardMaterial({
      color: 0xc1121f,
      metalness: 0.7,
      roughness: 0.25,
    }),
    roof: new THREE.MeshStandardMaterial({
      color: 0x1d3557,
      metalness: 0.4,
      roughness: 0.4,
    }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x457b9d,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.6,
    }),
    wheel: new THREE.MeshStandardMaterial({
      color: 0x2b2d42,
      metalness: 0.5,
      roughness: 0.6,
    }),
    tire: new THREE.MeshStandardMaterial({
      color: 0x1a1a2e,
      metalness: 0.1,
      roughness: 0.9,
    }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xfff3b0,
      emissive: 0xfff3b0,
      emissiveIntensity: 2,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 1.5,
    }),
    chrome: new THREE.MeshStandardMaterial({
      color: 0xcccccc,
      metalness: 0.95,
      roughness: 0.05,
    }),
  }), []);

  // Wheel refs for spinning
  const flWheelRef = useRef<THREE.Group>(null!);
  const frWheelRef = useRef<THREE.Group>(null!);
  const rlWheelRef = useRef<THREE.Group>(null!);
  const rrWheelRef = useRef<THREE.Group>(null!);

  // Update vehicle transform every frame
  useFrame(() => {
    const state = stateRef.current;
    if (!groupRef.current) return;

    // Position and heading
    groupRef.current.position.copy(state.position);
    groupRef.current.rotation.y = state.heading;

    // Chassis tilt (roll from steering)
    groupRef.current.rotation.z = state.chassisTilt;

    // Wheel spin (all wheels)
    const spin = state.wheelRotation;
    [flWheelRef, frWheelRef, rlWheelRef, rrWheelRef].forEach((ref) => {
      if (ref.current) {
        ref.current.rotation.x = spin;
      }
    });

    // Front wheel steering angle
    if (flWheelRef.current) flWheelRef.current.rotation.y = state.steeringAngle * 15;
    if (frWheelRef.current) frWheelRef.current.rotation.y = state.steeringAngle * 15;
  });

  const wheelGeometry = useMemo(() => new THREE.CylinderGeometry(0.3, 0.3, 0.2, 16), []);
  const tireGeometry = useMemo(() => new THREE.TorusGeometry(0.3, 0.08, 8, 16), []);

  function Wheel({ position, ref: wheelRef }: { position: [number, number, number]; ref: React.RefObject<THREE.Group> }) {
    return (
      <group ref={wheelRef as any} position={position}>
        {/* Hub */}
        <mesh geometry={wheelGeometry} material={materials.wheel} rotation={[0, 0, Math.PI / 2]} castShadow>
        </mesh>
        {/* Tire */}
        <mesh geometry={tireGeometry} material={materials.tire} rotation={[0, 0, Math.PI / 2]} castShadow>
        </mesh>
        {/* Hub cap */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.15, 0.15, 0.22, 8]} />
          <meshStandardMaterial color={0x888888} metalness={0.9} roughness={0.1} />
        </mesh>
      </group>
    );
  }

  return (
    <group ref={groupRef}>
      {/* Main body */}
      <mesh material={materials.body} castShadow position={[0, 0.55, 0]}>
        <boxGeometry args={[1.8, 0.5, 4.2]} />
      </mesh>

      {/* Body lower accent */}
      <mesh material={materials.bodyAccent} castShadow position={[0, 0.35, 0]}>
        <boxGeometry args={[1.9, 0.15, 4.4]} />
      </mesh>

      {/* Roof / cabin */}
      <mesh material={materials.roof} castShadow position={[0, 1.0, -0.2]}>
        <boxGeometry args={[1.6, 0.45, 2.2]} />
      </mesh>

      {/* Windshield (front glass) */}
      <mesh material={materials.glass} position={[0, 0.95, 0.95]} rotation={[-0.3, 0, 0]}>
        <planeGeometry args={[1.5, 0.6]} />
      </mesh>

      {/* Rear window */}
      <mesh material={materials.glass} position={[0, 0.95, -1.35]} rotation={[0.3, Math.PI, 0]}>
        <planeGeometry args={[1.5, 0.5]} />
      </mesh>

      {/* Side windows left */}
      <mesh material={materials.glass} position={[-0.81, 0.95, -0.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 0.4]} />
      </mesh>

      {/* Side windows right */}
      <mesh material={materials.glass} position={[0.81, 0.95, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 0.4]} />
      </mesh>

      {/* Hood slope */}
      <mesh material={materials.body} castShadow position={[0, 0.7, 1.5]} rotation={[-0.15, 0, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.2]} />
      </mesh>

      {/* Trunk slope */}
      <mesh material={materials.body} castShadow position={[0, 0.7, -1.6]} rotation={[0.1, 0, 0]}>
        <boxGeometry args={[1.7, 0.1, 0.8]} />
      </mesh>

      {/* Front bumper */}
      <mesh material={materials.chrome} castShadow position={[0, 0.38, 2.15]}>
        <boxGeometry args={[1.85, 0.2, 0.15]} />
      </mesh>

      {/* Rear bumper */}
      <mesh material={materials.chrome} castShadow position={[0, 0.38, -2.15]}>
        <boxGeometry args={[1.85, 0.2, 0.15]} />
      </mesh>

      {/* Headlights */}
      <mesh material={materials.headlight} position={[-0.65, 0.55, 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
      </mesh>
      <mesh material={materials.headlight} position={[0.65, 0.55, 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
      </mesh>

      {/* Headlight point lights */}
      <pointLight position={[0, 0.5, 3]} intensity={8} distance={30} color={0xfff3b0} />

      {/* Tail lights */}
      <mesh material={materials.taillight} position={[-0.7, 0.55, -2.12]}>
        <boxGeometry args={[0.25, 0.12, 0.05]} />
      </mesh>
      <mesh material={materials.taillight} position={[0.7, 0.55, -2.12]}>
        <boxGeometry args={[0.25, 0.12, 0.05]} />
      </mesh>

      {/* Tail light glow */}
      <pointLight position={[0, 0.55, -3]} intensity={3} distance={10} color={0xff0000} />

      {/* Wheels */}
      <Wheel position={[-0.9, 0.3, 1.3]} ref={flWheelRef} />
      <Wheel position={[0.9, 0.3, 1.3]} ref={frWheelRef} />
      <Wheel position={[-0.9, 0.3, -1.3]} ref={rlWheelRef} />
      <Wheel position={[0.9, 0.3, -1.3]} ref={rrWheelRef} />

      {/* Shadow catcher (dark disc under car) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow>
        <circleGeometry args={[2.5, 16]} />
        <meshStandardMaterial color={0x000000} transparent opacity={0.3} />
      </mesh>
    </group>
  );
}
