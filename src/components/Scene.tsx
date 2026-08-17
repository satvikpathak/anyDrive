import { useRef, useCallback } from 'react';
import * as THREE from 'three';
import GoogleTiles, { TilesHandle } from './GoogleTiles';
import Vehicle from './Vehicle';
import CameraRig from './CameraRig';
import { useKeyboard } from '../hooks/useKeyboard';
import { useDriving } from '../hooks/useDriving';
import type { Location } from '../utils/locations';

interface SceneProps {
  location: Location;
}

export default function Scene({ location }: SceneProps) {
  const keysRef = useKeyboard();
  const tilesHandleRef = useRef<TilesHandle>(null!);
  const tilesGroupRef = useRef<THREE.Object3D | null>(null);

  const { stateRef, resetPosition } = useDriving(
    keysRef,
    tilesGroupRef,
    0
  );

  const handleTilesReady = useCallback(() => {
    if (tilesHandleRef.current?.group) {
      tilesGroupRef.current = tilesHandleRef.current.group;
    }
    resetPosition(0);
  }, [resetPosition]);

  return (
    <>
      {/* Sky / Atmosphere Background */}
      <color attach="background" args={['#7ab4e1']} />

      {/* Lighting */}
      <ambientLight intensity={1.2} color={0xffffff} />
      <directionalLight
        position={[100, 150, 50]}
        intensity={2.2}
        color={0xfffaed}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-80, 60, -80]} intensity={0.6} color={0x90c0e8} />
      <hemisphereLight args={[0x9bd0ff, 0x483a2c, 0.6]} />

      {/* Depth Fog */}
      <fog attach="fog" args={['#7ab4e1', 200, 3000]} />

      {/* Google 3D Tiles */}
      <GoogleTiles ref={tilesHandleRef} location={location} onReady={handleTilesReady} />

      {/* Fallback Ground Plane */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.5, 0]}
        visible={false}
      >
        <planeGeometry args={[10000, 10000]} />
        <meshBasicMaterial color={0x333333} />
      </mesh>

      {/* Vehicle & Camera */}
      <Vehicle stateRef={stateRef} />
      <CameraRig stateRef={stateRef} />
    </>
  );
}
