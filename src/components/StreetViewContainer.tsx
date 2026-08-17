import { useEffect, useRef, useCallback } from 'react';
import type { RoutePoint } from '../utils/routeEngine';

interface StreetViewContainerProps {
  routePoint: RoutePoint | null;
  userHeadingOffset: number;
  userPitch: number;
  onUserHeadingChange?: (offset: number) => void;
}

export default function StreetViewContainer({
  routePoint,
  userHeadingOffset,
  userPitch,
  onUserHeadingChange,
}: StreetViewContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const panoRef = useRef<google.maps.StreetViewPanorama | null>(null);
  const lastPositionRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastPovRef = useRef<{ heading: number; pitch: number } | null>(null);
  const isDraggingRef = useRef(false);
  const startMouseRef = useRef({ x: 0, y: 0 });

  // Initialize Street View Panorama instance once
  useEffect(() => {
    if (!containerRef.current || !window.google || !window.google.maps) return;

    if (!panoRef.current) {
      const panorama = new window.google.maps.StreetViewPanorama(containerRef.current, {
        position: routePoint ? { lat: routePoint.lat, lng: routePoint.lng } : { lat: 35.6595, lng: 139.7005 },
        pov: { heading: routePoint ? routePoint.heading : 0, pitch: 0 },
        fov: 85,
        addressControl: false,
        fullscreenControl: false,
        motionTrackingControl: false,
        linksControl: false,
        panControl: false,
        zoomControl: false,
        enableCloseButton: false,
        showRoadNames: false,
        clickToGo: false,
        visible: true,
      });

      panoRef.current = panorama;
    }
  }, []);

  // Update position smoothly when waypoint point changes
  useEffect(() => {
    const panorama = panoRef.current;
    if (!panorama || !routePoint) return;

    // Check if position actually shifted significantly (> 2m) before calling setPosition to prevent API call spam
    const lastPos = lastPositionRef.current;
    const distMoved = lastPos
      ? Math.hypot(routePoint.lat - lastPos.lat, routePoint.lng - lastPos.lng)
      : 1;

    if (distMoved > 0.00005 || !lastPos) {
      panorama.setPosition({ lat: routePoint.lat, lng: routePoint.lng });
      lastPositionRef.current = { lat: routePoint.lat, lng: routePoint.lng };
    }

    // Update POV heading (forward route heading + user drag/A-D offset)
    const effectiveHeading = (routePoint.heading + userHeadingOffset + 360) % 360;
    const lastPov = lastPovRef.current;

    if (!lastPov || Math.abs(lastPov.heading - effectiveHeading) > 0.5 || Math.abs(lastPov.pitch - userPitch) > 0.5) {
      panorama.setPov({
        heading: effectiveHeading,
        pitch: userPitch,
      });
      lastPovRef.current = { heading: effectiveHeading, pitch: userPitch };
    }
  }, [routePoint, userHeadingOffset, userPitch]);

  // Mouse Drag 360° POV Control
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    isDraggingRef.current = true;
    startMouseRef.current = { x: e.clientX, y: e.clientY };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;

    const deltaX = e.clientX - startMouseRef.current.x;
    startMouseRef.current = { x: e.clientX, y: e.clientY };

    if (onUserHeadingChange) {
      onUserHeadingChange(deltaX * 0.4);
    }
  }, [onUserHeadingChange]);

  const handlePointerUp = useCallback(() => {
    isDraggingRef.current = false;
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{
        width: '100vw',
        height: '100vh',
        position: 'absolute',
        top: 0,
        left: 0,
        zIndex: 1,
        cursor: 'grab',
      }}
    />
  );
}
