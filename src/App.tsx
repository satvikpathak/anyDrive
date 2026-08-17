import { useState, useEffect, useRef, useCallback } from 'react';
import { loadGoogleMapsScript } from './utils/googleMaps';
import { calculateRoute, PRESET_ROUTES } from './utils/routeEngine';
import type { RouteResult, RoutePoint } from './utils/routeEngine';
import { PanoramaBufferEngine } from './utils/panoramaEngine';
import StreetViewContainer from './components/StreetViewContainer';
import CarDashboardOverlay from './components/CarDashboardOverlay';
import HyperlapseHUD from './components/HyperlapseHUD';

export default function App() {
  const [isApiLoaded, setIsApiLoaded] = useState(false);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);

  // Driving state for React rendering
  const [currentPointIndex, setCurrentPointIndex] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [steeringAngle, setSteeringAngle] = useState(0);
  const [userHeadingOffset, setUserHeadingOffset] = useState(0);
  const [userPitch] = useState(0);

  // Stable physics refs for uninterrupted 60fps game loop
  const physicsRef = useRef({
    speed: 0,
    pointIndex: 0,
    accumulatedDist: 0,
    userHeadingOffset: 0,
    steeringAngle: 0,
  });

  const keysRef = useRef({ forward: false, backward: false, left: false, right: false });
  const bufferEngineRef = useRef<PanoramaBufferEngine>(new PanoramaBufferEngine());
  const routeResultRef = useRef<RouteResult | null>(null);

  // 1. Load Google Maps API
  useEffect(() => {
    loadGoogleMapsScript()
      .then(() => setIsApiLoaded(true))
      .catch((err) => console.error(err));
  }, []);

  // 2. Load Driving Route
  const handleLoadRoute = useCallback(async (origin: string, destination: string) => {
    setIsLoadingRoute(true);
    try {
      const result = await calculateRoute(origin, destination, 8); // High density 8m resolution
      setRouteResult(result);
      routeResultRef.current = result;

      // Reset physics state
      physicsRef.current.speed = 0;
      physicsRef.current.pointIndex = 0;
      physicsRef.current.accumulatedDist = 0;
      physicsRef.current.userHeadingOffset = 0;
      physicsRef.current.steeringAngle = 0;

      setCurrentPointIndex(0);
      setSpeed(0);
      setUserHeadingOffset(0);

      bufferEngineRef.current.init(result.points);
      bufferEngineRef.current.prebuffer(0, 20);
    } catch (err) {
      console.error('Failed to load route:', err);
    } finally {
      setIsLoadingRoute(false);
    }
  }, []);

  useEffect(() => {
    if (isApiLoaded) {
      handleLoadRoute(PRESET_ROUTES[0].origin, PRESET_ROUTES[0].destination);
    }
  }, [isApiLoaded, handleLoadRoute]);

  // 3. Keyboard Input Handlers
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = true;
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          keysRef.current.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          keysRef.current.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          keysRef.current.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          keysRef.current.right = false;
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // 4. Continuous Uninterrupted 60FPS Game & Physics Loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const keys = keysRef.current;
      const phys = physicsRef.current;
      const currentRoute = routeResultRef.current;

      // Speed physics: rapid hyperlapse acceleration up to 120 km/h
      const MAX_SPEED = 120;
      const ACCEL = 85;
      const DECEL = 110;

      if (keys.forward) {
        phys.speed = Math.min(MAX_SPEED, phys.speed + ACCEL * dt);
      } else if (keys.backward) {
        phys.speed = Math.max(-40, phys.speed - DECEL * dt);
      } else {
        phys.speed *= 0.92;
        if (Math.abs(phys.speed) < 0.5) phys.speed = 0;
      }

      // Steering physics
      let targetSteer = 0;
      if (keys.left) targetSteer = -1;
      if (keys.right) targetSteer = 1;
      phys.steeringAngle += (targetSteer - phys.steeringAngle) * 0.25;

      if (keys.left) phys.userHeadingOffset = (phys.userHeadingOffset - 60 * dt) % 360;
      if (keys.right) phys.userHeadingOffset = (phys.userHeadingOffset + 60 * dt) % 360;

      // Advance route waypoints smoothly
      if (currentRoute && currentRoute.points.length > 0 && Math.abs(phys.speed) > 0.1) {
        const speedMs = phys.speed / 3.6; // convert km/h to m/s
        phys.accumulatedDist += speedMs * dt;

        const stepDist = 8; // 8 meters per waypoint step
        const stepsToMove = Math.trunc(phys.accumulatedDist / stepDist);

        if (stepsToMove !== 0) {
          const nextIndex = Math.max(0, Math.min(currentRoute.points.length - 1, phys.pointIndex + stepsToMove));
          if (nextIndex !== phys.pointIndex) {
            phys.pointIndex = nextIndex;
            setCurrentPointIndex(nextIndex);
            bufferEngineRef.current.prebuffer(nextIndex, 20);
          }
          phys.accumulatedDist -= stepsToMove * stepDist;
        }
      }

      // Sync React state for HUD rendering
      setSpeed(phys.speed);
      setSteeringAngle(phys.steeringAngle);
      setUserHeadingOffset(phys.userHeadingOffset);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  const currentRoutePoint: RoutePoint | null =
    routeResult && routeResult.points[currentPointIndex]
      ? routeResult.points[currentPointIndex]
      : null;

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#080812', overflow: 'hidden', position: 'relative' }}>
      {isApiLoaded && (
        <StreetViewContainer
          routePoint={currentRoutePoint}
          userHeadingOffset={userHeadingOffset}
          userPitch={userPitch}
          onUserHeadingChange={(delta) => {
            physicsRef.current.userHeadingOffset = (physicsRef.current.userHeadingOffset + delta) % 360;
            setUserHeadingOffset(physicsRef.current.userHeadingOffset);
          }}
        />
      )}

      <CarDashboardOverlay steeringAngle={steeringAngle} speed={speed} />

      <HyperlapseHUD
        speed={speed}
        routeResult={routeResult}
        currentPointIndex={currentPointIndex}
        isLoadingRoute={isLoadingRoute}
        onSearchRoute={handleLoadRoute}
      />
    </div>
  );
}
