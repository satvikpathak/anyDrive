export const speedRef = { current: 0 };

export type CameraMode = 'street_view' | 'chase' | 'cockpit' | 'top_down';

export const cameraConfig = {
  mode: 'street_view' as CameraMode,
  invertMouse: true, // Inverted mouse drag perspective by default
  yawOffset: 0,
  pitchOffset: 0,
  zoomFactor: 1,
};
