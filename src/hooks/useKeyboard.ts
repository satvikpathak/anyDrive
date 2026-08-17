import { useCallback, useEffect, useRef } from 'react';

export interface KeyboardState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
}

/**
 * Custom hook for keyboard input via native event listeners.
 * Supports both WASD and Arrow keys simultaneously.
 * Returns a stable ref to the current keyboard state (no re-renders).
 */
export function useKeyboard(): React.MutableRefObject<KeyboardState> {
  const keys = useRef<KeyboardState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    brake: false,
  });

  const handleKey = useCallback((e: KeyboardEvent, pressed: boolean) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.current.forward = pressed;
        break;
      case 'KeyS':
      case 'ArrowDown':
        keys.current.backward = pressed;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.current.left = pressed;
        break;
      case 'KeyD':
      case 'ArrowRight':
        keys.current.right = pressed;
        break;
      case 'Space':
        keys.current.brake = pressed;
        break;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => handleKey(e, true);
    const onKeyUp = (e: KeyboardEvent) => handleKey(e, false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Reset all keys on blur to prevent stuck keys
    const onBlur = () => {
      keys.current.forward = false;
      keys.current.backward = false;
      keys.current.left = false;
      keys.current.right = false;
      keys.current.brake = false;
    };
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleKey]);

  return keys;
}
